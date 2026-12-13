import { CATEGORIES, QUESTIONS } from './data.js';
import { shuffle } from '../storage.js';
import { t, tv } from '../i18n.js';
import { el, toast, confetti } from '../ui.js';
import { sfx } from '../audio.js';
import { settings } from '../settings.js';
import { getQuizBest, setQuizBest, recordQuiz, markPerfectQuiz, checkBadges } from '../profile.js';

const LETTERS = ['A', 'B', 'C', 'D'];

export function buildQuizWorld(root) {
  root.innerHTML = '';
  const view = el('div', 'view');
  const h = el('h2', 'view-title', '🧠 ' + t('quiz.title'));
  const sub = el('p', 'view-sub', t('quiz.sub'));
  view.append(h, sub);

  const stats = el('div', 'card score-bar');
  stats.style.marginBottom = '18px';
  const totalQ = el('span', '', `📚 ${QUESTIONS.length} ${t('quiz.questions')}`);
  const totalC = el('span', '', `🗂️ ${CATEGORIES.length} ${t('prof.cat').toLowerCase()}s`);
  stats.append(totalQ, totalC);
  view.appendChild(stats);

  const choose = el('h3', 'section-title', t('quiz.chooseCat'));
  view.appendChild(choose);

  const grid = el('div', 'quiz-grid');
  CATEGORIES.forEach(c => {
    const n = QUESTIONS.filter(q => q.cat === c.id).length;
    const best = getQuizBest(c.id);
    const card = el('button', 'card quiz-cat');
    card.style.textAlign = 'left';
    card.innerHTML = `<span class="ico">${c.icon}</span><h3>${tv(c.name)}</h3>
      <div class="cnt">${n} ${t('quiz.questions')} ${best ? `· 🏆 ${best.pct}%` : ''}</div>`;
    card.addEventListener('click', () => {
      sfx.click();
      openSetup(root, c);
    });
    grid.appendChild(card);
  });
  view.appendChild(grid);
  root.appendChild(view);
}

function openSetup(root, cat) {
  root.innerHTML = '';
  const view = el('div', 'view quiz-setup');
  const back = el('button', 'btn ghost small', t('quiz.back'));
  back.addEventListener('click', () => { sfx.click(); buildQuizWorld(root); });
  const h = el('h2', 'view-title', `${cat.icon} ${tv(cat.name)}`);

  const card = el('div', 'card set-card');
  const dLbl = el('h3', '', '⚙️ ' + t('quiz.diff'));
  card.appendChild(dLbl);
  const seg = el('div', 'seg');
  let diff = 'all';
  [['easy', t('quiz.easy')], ['medium', t('quiz.medium')], ['hard', t('quiz.hard')], ['all', t('quiz.all')]].forEach(([v, l]) => {
    const b = el('button', '', l);
    if (v === 'all') b.classList.add('active');
    b.addEventListener('click', () => {
      diff = v; sfx.click();
      seg.querySelectorAll('button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
    seg.appendChild(b);
  });
  card.appendChild(seg);

  const chRow = el('div', 'set-row');
  chRow.style.marginTop = '12px';
  chRow.innerHTML = `<label>${t('quiz.challenge')}</label>`;
  const sw = el('label', 'switch');
  sw.innerHTML = '<input type="checkbox"><span class="slider"></span>';
  let challenge = false;
  sw.querySelector('input').addEventListener('change', e => { challenge = e.target.checked; sfx.click(); });
  chRow.appendChild(sw);
  card.appendChild(chRow);

  const start = el('button', 'btn', t('quiz.start'));
  start.style.cssText = 'margin-top:18px;width:100%;padding:14px;font-size:1rem;';
  start.addEventListener('click', () => {
    sfx.good();
    runQuiz(root, cat, diff, challenge);
  });

  view.append(back, h, card, start);
  root.appendChild(view);
}

function runQuiz(root, cat, diff, challenge) {
  root.innerHTML = '';
  const timePerQ = Math.max(5, Math.round(settings.quizTime * (challenge ? 0.5 : 1)));
  let pool = diff === 'all' ? QUESTIONS.filter(q => q.cat === cat.id) : QUESTIONS.filter(q => q.cat === cat.id && q.d === ({ easy: 1, medium: 2, hard: 3 })[diff]);
  if (pool.length < 5) pool = QUESTIONS.filter(q => q.cat === cat.id);
  const qs = shuffle(pool).slice(0, Math.min(10, pool.length));
  let idx = 0, correct = 0, timerId = null, timeLeft = timePerQ, answered = false;
  let fiftyUsed = false, skipUsed = false;
  const history = [];

  const view = el('div', 'view quiz-play');
  const head = el('div', 'quiz-head');
  const prog = el('div', 'quiz-prog', '');
  const scoreLbl = el('span', '', '');
  const timerLbl = el('span', 'quiz-timer', '');
  const bar = el('div', 'timerbar');
  const barFill = el('div', '');
  bar.appendChild(barFill);
  const help = el('div', 'quiz-help');
  const fiftyBtn = el('button', 'btn ghost small', '50/50');
  const skipBtn = el('button', 'btn ghost small', '⏭️ ' + t('quiz.skip'));
  fiftyBtn.addEventListener('click', () => {
    if (fiftyUsed || answered) return;
    fiftyUsed = true;
    fiftyBtn.disabled = true;
    const q = qs[idx];
    const wrong = q.o.map((_, i) => i).filter(i => i !== q.a);
    shuffle(wrong).slice(0, 2).forEach(i => {
      const b = qbox.querySelectorAll('.quiz-opt')[i];
      b.disabled = true;
      b.classList.add('removed');
    });
    sfx.click();
  });
  skipBtn.addEventListener('click', () => {
    if (skipUsed || answered) return;
    skipUsed = true;
    skipBtn.disabled = true;
    clearInterval(timerId);
    answered = true;
    history.push({ q: qs[idx], picked: -2, ok: false, skipped: true });
    sfx.click();
    idx++;
    if (idx < qs.length) showQuestion();
    else finish();
  });
  help.append(fiftyBtn, skipBtn);
  head.append(prog, scoreLbl, timerLbl);
  const qbox = el('div', 'card quiz-qbox');
  view.append(head, bar, help, qbox);
  root.appendChild(view);

  function updateHead() {
    prog.textContent = `${t('quiz.q')} ${idx + 1} ${t('quiz.of')} ${qs.length}`;
    scoreLbl.textContent = `${t('quiz.score')}: ${correct}`;
    timerLbl.textContent = '⏱️ ' + timeLeft + t('quiz.time');
    barFill.style.width = (timeLeft / timePerQ * 100) + '%';
  }

  function startTimer() {
    clearInterval(timerId);
    timeLeft = timePerQ;
    timerId = setInterval(() => {
      if (timeLeft > 0) timeLeft--;
      updateHead();
      timerLbl.classList.toggle('low', timeLeft <= 5);
      if (timeLeft <= 0) {
        clearInterval(timerId);
        if (!answered) {
          answered = true;
          sfx.bad();
          reveal(-1, true);
        }
      }
    }, 1000);
  }

  function showQuestion() {
    answered = false;
    fiftyBtn.disabled = fiftyUsed;
    skipBtn.disabled = skipUsed;
    const q = qs[idx];
    qbox.innerHTML = '';
    qbox.appendChild(el('div', 'quiz-q', tv(q.q)));
    const opts = el('div', 'quiz-opts');
    q.o.forEach((pair, i) => {
      const b = el('button', 'quiz-opt', `<span class="key">${LETTERS[i]}</span><span>${tv(pair)}</span>`);
      b.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        clearInterval(timerId);
        reveal(i, false);
      });
      opts.appendChild(b);
    });
    qbox.appendChild(opts);
    const exp = el('div', 'quiz-exp', '');
    qbox.appendChild(exp);
    updateHead();
    timerLbl.classList.remove('low');
    startTimer();
  }

  function reveal(picked, timedOut) {
    const q = qs[idx];
    history.push({ q, picked: timedOut ? -1 : picked, ok: picked === q.a, skipped: false });
    const buttons = qbox.querySelectorAll('.quiz-opt');
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (i === q.a) b.classList.add('correct');
      if (i === picked && picked !== q.a) b.classList.add('wrong');
    });
    const ok = picked === q.a;
    if (ok) { correct++; sfx.good(); } else { sfx.bad(); }
    if (timedOut) toast(t('quiz.timesUp'));
    const exp = qbox.querySelector('.quiz-exp');
    exp.innerHTML = `<b>${ok ? t('quiz.correct') : t('quiz.wrong')}</b><br><b>${t('quiz.explain')} :</b> ${tv(q.e)}`;
    exp.classList.add('show');
    const nextBtn = el('button', 'btn', idx + 1 < qs.length ? t('quiz.next') : t('quiz.seeResults'));
    nextBtn.style.marginTop = '16px';
    nextBtn.addEventListener('click', () => {
      sfx.click();
      idx++;
      if (idx < qs.length) showQuestion();
      else finish();
    });
    qbox.appendChild(nextBtn);
    updateHead();
  }

  function finish() {
    clearInterval(timerId);
    const total = history.length || qs.length;
    const pct = Math.round(correct / total * 100);
    const isRec = setQuizBest(cat.id, correct, total, pct);
    if (pct === 100) markPerfectQuiz();
    recordQuiz(cat.id, tv(cat.name), correct, total, pct, challenge);
    checkBadges();

    root.innerHTML = '';
    const res = el('div', 'view quiz-play');
    res.appendChild(el('h2', 'view-title', t('quiz.finished')));
    const card = el('div', 'card quiz-qbox');
    card.style.textAlign = 'center';
    const ring = el('div', 'result-ring');
    ring.style.setProperty('--p', pct + '%');
    ring.innerHTML = `<div class="inner"><span class="pct">${pct}%</span><span style="font-size:.75rem;color:var(--muted)">${t('quiz.pct')}</span></div>`;
    const summary = el('p', '', `${t('quiz.good')}: <b style="color:var(--good)">${correct}/${total}</b>
      ${challenge ? `<span class="pill gold">⚡ ${challenge ? t('quiz.challenge').split(' ')[0] : ''}</span>` : ''}
      ${isRec ? `<div class="new-record" style="margin-top:8px">${t('quiz.newRecord')}</div>` : ''}`);
    const row = el('div', 'overlay row');
    row.style.justifyContent = 'center';
    const replay = el('button', 'btn', t('quiz.replay'));
    replay.addEventListener('click', () => { sfx.click(); runQuiz(root, cat, diff, challenge); });
    const backBtn = el('button', 'btn ghost', t('quiz.back'));
    backBtn.addEventListener('click', () => { sfx.click(); buildQuizWorld(root); });
    row.append(replay, backBtn);
    card.append(ring, summary, row);
    if (history.length) {
      const revTitle = el('h3', 'section-title', '📋 ' + t('quiz.review'));
      const rev = el('div', 'quiz-review');
      history.forEach((h, i) => {
        const item = el('div', 'card rev-item' + (h.skipped ? ' skipped' : h.ok ? ' ok' : ' ko'));
        const yourA = h.skipped ? '⏭️ ' + t('quiz.skipped') : h.picked === -1 ? '⏱️ ' + t('quiz.timesUp') : LETTERS[h.picked] + '. ' + tv(h.q.o[h.picked]);
        item.innerHTML = `<div class="rev-q"><b>${i + 1}.</b> ${tv(h.q.q)}</div>
          <div class="rev-a"><span>${h.ok ? '✅' : '❌'} ${yourA}</span></div>
          <div class="rev-a good"><span>✅ ${LETTERS[h.q.a]}. ${tv(h.q.o[h.q.a])}</span></div>
          <div class="rev-exp">${tv(h.q.e)}</div>`;
        rev.appendChild(item);
      });
      res.append(revTitle, rev);
    }
    res.appendChild(card);
    root.appendChild(res);
    sfx.win();
    if (pct >= 80) confetti.burst(0.5, 0.35, 120);
  }

  showQuestion();
}
