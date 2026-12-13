import { sfx } from '../audio.js';
import { el } from '../ui.js';
import { t, tv } from '../i18n.js';

/* ============ REACTION TEST ============ */
const reactionGame = {
  id: 'reaction', icon: '⚡', cat: 'reflex',
  name: { fr: 'Reaction Test', en: 'Reaction Test', ar: 'اختبار رد الفعل' },
  desc: { fr: 'Cliquez dès que le pad devient vert. 5 essais, moyenne calculée.', en: 'Click as soon as the pad turns green. 5 tries, average computed.', ar: 'انقر بمجرد أن يصبح الوساد أخضر. 5 محاولات ومتوسط محسوب.' },
  help: { fr: 'Attendez le VERT puis cliquez — un clic trop tôt annule l’essai', en: 'Wait for GREEN then click — clicking too early voids the try', ar: 'انتظر الأخضر ثم انقر — النقر المبكر يُلغي المحاولة' },
  create(shell) {
    const TOTAL = 5;
    let times, state, timeout, round;
    const pad = el('div', 'reaction-pad', '');
    pad.addEventListener('pointerdown', click);
    shell.stage.insertBefore(pad, shell.stage.firstChild);

    const L = {
      fr: { wait: 'Attendez le VERT…', go: 'CLIQUEZ !', early: 'Trop tôt ! Cliquez pour réessayer', res: 'Cliquez pour continuer', avg: 'Moyenne : {n} ms · {done}/5' },
      en: { wait: 'Wait for GREEN…', go: 'CLICK!', early: 'Too early! Click to retry', res: 'Click to continue', avg: 'Average: {n} ms · {done}/5' },
      ar: { wait: 'انتظر الأخضر…', go: 'انقر!', early: ' مبكرًا جدًا! انقر لإعادة المحاولة', res: 'انقر للمتابعة', avg: 'المتوسط: {n} ms · {done}/5' },
    };
    const T = k => L[document.documentElement.lang]?.[k] || L.fr[k];

    function reset() {
      times = []; round = 0; state = 'idle';
      shell.setScore(0);
      shell.timeEl.textContent = `0/${TOTAL}`;
      idle();
    }
    function idle() {
      state = 'idle';
      pad.className = 'reaction-pad';
      pad.textContent = T('res');
    }
    function arm() {
      state = 'wait';
      pad.className = 'reaction-pad wait';
      pad.textContent = T('wait');
      timeout = setTimeout(() => {
        if (!shell.running || shell.paused) return;
        state = 'go';
        pad._t0 = performance.now();
        pad.className = 'reaction-pad go';
        pad.textContent = T('go');
        sfx.beep(880);
      }, 900 + Math.random() * 2600);
    }
    function click() {
      if (!shell.running || shell.paused) return;
      if (state === 'idle') { arm(); return; }
      if (state === 'wait') {
        clearTimeout(timeout);
        sfx.bad();
        pad.textContent = T('early');
        state = 'idle';
        return;
      }
      if (state === 'go') {
        const ms = Math.round(performance.now() - pad._t0);
        times.push(ms);
        round++;
        shell.timeEl.textContent = `${round}/${TOTAL}`;
        shell.setScore(Math.max(0, Math.round(2000 - avg())));
        sfx.good();
        if (round >= TOTAL) {
          state = 'done';
          const final = Math.max(0, Math.round(2000 - avg()));
          setTimeout(() => shell.end(final, avg() < 350), 600);
          pad.textContent = `${avg()} ms 🏁`;
          state = 'done';
          return;
        }
        pad.textContent = ms + ' ms';
        state = 'idle';
      }
    }
    function avg() { return Math.round(times.reduce((a, b) => a + b, 0) / Math.max(1, times.length)); }
    return {
      start() { reset(); },
      destroy() { clearTimeout(timeout); },
    };
  },
};

/* ============ NUMBER GUESSING ============ */
const guessGame = {
  id: 'numberguess', icon: '🔢', cat: 'logic',
  name: { fr: 'Number Guessing', en: 'Number Guessing', ar: 'تخمين الرقم' },
  desc: { fr: 'Devinez le nombre mystère avec un nombre limité d’essais et des indices chaud/froid.', en: 'Guess the mystery number with limited tries and hot/cold hints.', ar: 'خمّن الرقم السري بمحاولات محدودة وتلميحات ساخن/بارد.' },
  help: { fr: 'Tapez un nombre et validez avec Entrée ou le bouton', en: 'Type a number and confirm with Enter or the button', ar: 'اكتب رقمًا وأكده بزر Enter أو الزر' },
  create(shell) {
    const cfg = {
      easy: { max: 50, tries: 10 },
      normal: { max: 100, tries: 8 },
      hard: { max: 200, tries: 7 },
    }[shell.diff];
    let secret, tries, used, done, history;
    const board = el('div', 'dom-board');
    const info = el('div', 'card', '');
    info.style.padding = '14px 20px';
    const input = el('input', '');
    input.type = 'number';
    input.min = 1; input.max = cfg.max;
    input.style.cssText = 'background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:10px;padding:12px;font-size:1.1rem;width:160px;text-align:center;';
    const btn = el('button', 'btn', '✔');
    const row = el('div', 'overlay row');
    row.append(input, btn);
    const log = el('div', 'history-list');
    log.style.width = 'min(92%,420px)';
    board.append(info, row, log);
    shell.stage.insertBefore(board, shell.stage.firstChild);

    const L = {
      fr: { between: 'Devinez le nombre entre 1 et {max}', left: 'Essais restants : {n}', hint: 'Indice', win: 'Bravo ! Trouvé en {n} essais !', less: 'Moins ↓', more: 'Plus ↑', over: 'Perdu ! Le nombre était {n}' },
      en: { between: 'Guess the number between 1 and {max}', left: 'Tries left: {n}', hint: 'Hint', win: 'Well done! Found in {n} tries!', less: 'Lower ↓', more: 'Higher ↑', over: 'Lost! The number was {n}' },
      ar: { between: 'خمّن الرقم بين 1 و {max}', left: 'محاولات متبقية: {n}', hint: 'تلميح', win: 'أحسنت! وجدته في {n} محاولة!', less: 'أقل ↓', more: 'أعلى ↑', over: 'خسرت! الرقم كان {n}' },
    };
    const T = (k, p) => { let s = L[document.documentElement.lang]?.[k] || L.fr[k]; for (const [a, b] of Object.entries(p || {})) s = s.replaceAll(`{${a}}`, b); return s; };

    function reset() {
      secret = 1 + Math.floor(Math.random() * cfg.max);
      tries = cfg.tries; used = 0; done = false; history = [];
      log.innerHTML = '';
      shell.setScore(0);
      shell.timeEl.textContent = '🎯 ' + tries;
      info.textContent = `${T('between', { max: cfg.max })} · ${T('left', { n: tries })}`;
      input.value = ''; input.disabled = false; btn.disabled = false;
    }
    function submit() {
      if (done || !shell.running || shell.paused) return;
      const v = parseInt(input.value);
      if (!v || v < 1 || v > cfg.max) return;
      used++; tries--;
      sfx.click();
      const item = el('div', 'history-item', '');
      if (v === secret) {
        done = true;
        const sc = Math.max(10, (cfg.tries - used + 1) * 50 + Math.round(cfg.max / 4));
        item.innerHTML = `<span>🎉 ${v}</span><span class="pill win">${T('win', { n: used })}</span>`;
        log.prepend(item);
        sfx.win();
        input.disabled = true; btn.disabled = true;
        shell.setScore(sc);
        setTimeout(() => shell.end(sc, true), 900);
      } else {
        const hint = v < secret ? T('more') : T('less');
        item.innerHTML = `<span>${v}</span><span class="pill">${hint}</span>`;
        log.prepend(item);
        sfx.point();
        shell.setScore(Math.max(0, (cfg.tries - used) * 50));
        shell.timeEl.textContent = '🎯 ' + tries;
        info.textContent = `${T('between', { max: cfg.max })} · ${T('left', { n: tries })}`;
        input.value = ''; input.focus();
        if (tries <= 0) {
          done = true;
          const end = el('div', 'history-item', '');
          end.innerHTML = `<span>💣</span><span class="pill lose">${T('over', { n: secret })}</span>`;
          log.prepend(end);
          sfx.lose();
          input.disabled = true; btn.disabled = true;
          setTimeout(() => shell.end(0, false), 1200);
        }
      }
    }
    btn.addEventListener('click', submit);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    shell.onKey(e => { if (document.activeElement !== input && /^[0-9]$/.test(e.key)) input.focus(); });
    return {
      start() { reset(); setTimeout(() => input.focus(), 100); },
      destroy() {},
    };
  },
};

/* ============ COLOR CHALLENGE ============ */
const colorGame = {
  id: 'colorchallenge', icon: '🎨', cat: 'reflex',
  name: { fr: 'Color Challenge', en: 'Color Challenge', ar: 'تحدي الألوان' },
  desc: { fr: 'Sélectionnez la COULEUR D’ENCRE du mot, pas ce qu’il dit. Attention, le temps file !', en: 'Pick the INK COLOR of the word, not what it says. Watch the clock!', ar: 'اختر لون الحبر للكلمة وليس معناها. انتبه للوقت!' },
  help: { fr: 'Cliquez sur la pastille de la couleur du texte avant la fin du chrono', en: 'Click the swatch matching the text color before time runs out', ar: 'انقر على اللون المطابق للون النص قبل انتهاء الوقت' },
  create(shell) {
    const ROUND_TIME = { easy: 6, normal: 4.5, hard: 3 }[shell.diff];
    const COLORS = [
      { fr: 'ROUGE', en: 'RED', ar: 'أحمر', css: '#ff5252' },
      { fr: 'BLEU', en: 'BLUE', ar: 'أزرق', css: '#448aff' },
      { fr: 'VERT', en: 'GREEN', ar: 'أخضر', css: '#00e676' },
      { fr: 'JAUNE', en: 'YELLOW', ar: 'أصفر', css: '#ffd740' },
      { fr: 'VIOLET', en: 'PURPLE', ar: 'بنفسجي', css: '#b388ff' },
      { fr: 'ROSE', en: 'PINK', ar: 'وردي', css: '#ff4081' },
      { fr: 'ORANGE', en: 'ORANGE', ar: 'برتقالي', css: '#ff9f43' },
    ];
    let word, ink, opts, score, streak, timer, raf, deadline, lives;
    const board = el('div', 'dom-board color-challenge');
    const tb = el('div', 'timerbar');
    const tbFill = el('div', '');
    tb.appendChild(tbFill);
    const wordEl = el('div', 'stroop-word', '');
    const optsEl = el('div', 'color-opts');
    board.append(tb, wordEl, optsEl);
    shell.stage.insertBefore(board, shell.stage.firstChild);

    function reset() {
      score = 0; streak = 0; lives = 3;
      shell.setScore(0);
      shell.timeEl.textContent = '❤️ 3';
      next();
    }
    function next() {
      word = COLORS[Math.floor(Math.random() * COLORS.length)];
      do { ink = COLORS[Math.floor(Math.random() * COLORS.length)]; } while (ink === word && Math.random() < 0.8);
      const correctIdx = Math.floor(Math.random() * 4);
      const pool = COLORS.filter(c => c !== ink);
      opts = [];
      for (let i = 0; i < 4; i++) opts.push(i === correctIdx ? ink : pool[Math.floor(Math.random() * pool.length)]);
      wordEl.textContent = tv(word);
      wordEl.style.color = ink.css;
      optsEl.innerHTML = '';
      opts.forEach(c => {
        const b = el('button', '', tv(c));
        b.style.background = c.css;
        b.addEventListener('click', () => answer(c));
        optsEl.appendChild(b);
      });
      deadline = performance.now() + ROUND_TIME * 1000;
      if (raf) cancelAnimationFrame(raf);
      tickTimer();
    }
    function tickTimer() {
      const remain = deadline - performance.now();
      tbFill.style.width = Math.max(0, (remain / (ROUND_TIME * 1000)) * 100) + '%';
      if (remain <= 0) { answer(null); return; }
      raf = requestAnimationFrame(tickTimer);
    }
    function answer(c) {
      if (!shell.running || shell.paused) return;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      if (c && c.css === ink.css) {
        score += 10 + streak * 2 + Math.round(1 / ROUND_TIME * 10);
        streak++;
        sfx.good();
      } else {
        streak = 0; lives--;
        shell.timeEl.textContent = '❤️ ' + Math.max(0, lives);
        sfx.bad();
        if (lives <= 0) {
          shell.setScore(score);
          setTimeout(() => shell.end(score, false), 500);
          return;
        }
      }
      shell.setScore(score);
      next();
    }
    return {
      start() { reset(); },
      destroy() { if (raf) cancelAnimationFrame(raf); },
    };
  },
};

/* ============ SIMON SAYS ============ */
const simonGame = {
  id: 'simon', icon: '🎵', cat: 'memory',
  name: { fr: 'Simon Says', en: 'Simon Says', ar: 'سايمون' },
  desc: { fr: 'Mémorisez et reproduisez des séquences de couleurs de plus en plus longues.', en: 'Memorize and repeat color sequences that grow longer and longer.', ar: 'احفظ وكرّر متتابعات الألوان المتزايدة.' },
  help: { fr: 'Regardez la séquence, puis reproduisez-la en cliquant les pads', en: 'Watch the sequence, then repeat it by clicking the pads', ar: 'شاهد التتابع ثم كرّره بالنقر على الأوساد' },
  create(shell) {
    const FREQS = [329.6, 277.2, 220, 164.8];
    let seq, pos, playing, timer, level;
    const board = el('div', 'dom-board');
    const status = el('div', 'tag', '');
    const grid = el('div', 'simon');
    const pads = [];
    for (let i = 0; i < 4; i++) {
      const p = el('button', 'pad pad-' + i, '');
      p.addEventListener('click', () => press(i));
      grid.appendChild(p);
      pads.push(p);
    }
    board.append(status, grid);
    shell.stage.insertBefore(board, shell.stage.firstChild);

    const L = {
      fr: { watch: '👀 Regardez…', your: '👆 À vous !', go: 'Niveau {n}', lose: 'Perdu au niveau {n}' },
      en: { watch: '👀 Watch…', your: '👆 Your turn!', go: 'Level {n}', lose: 'Failed at level {n}' },
      ar: { watch: '👀 شاهد…', your: '👆 دورك!', go: 'المستوى {n}', lose: 'خسرت عند المستوى {n}' },
    };
    const T = k => { let s = L[document.documentElement.lang]?.[k] || L.fr[k]; return s.replaceAll('{n}', level); };

    function reset() {
      seq = []; pos = 0; playing = false; level = 0;
      shell.setScore(0);
      clearTimeout(timer);
      nextLevel();
    }
    function nextLevel() {
      level++;
      shell.setScore((level - 1) * 10);
      status.textContent = T('go') + ' · ' + T('watch');
      seq.push(Math.floor(Math.random() * 4));
      pos = 0;
      playing = true;
      playSeq();
    }
    function playSeq() {
      pads.forEach(p => p.classList.remove('lit'));
      const speed = Math.max(280, 640 - level * 25) * (1 / (shell.diff === 'hard' ? 1.25 : shell.diff === 'easy' ? 0.8 : 1));
      seq.forEach((s, i) => {
        setTimeout(() => {
          if (!shell.running || shell.paused) return;
          pads[s].classList.add('lit');
          sfx.beep(FREQS[s]);
          setTimeout(() => pads[s].classList.remove('lit'), speed * 0.55);
        }, 600 + i * speed);
      });
      timer = setTimeout(() => {
        if (!shell.running || shell.paused) return;
        playing = false;
        status.textContent = T('your');
      }, 600 + seq.length * speed);
    }
    function press(i) {
      if (playing || !shell.running || shell.paused) return;
      pads[i].classList.add('lit');
      sfx.beep(FREQS[i]);
      setTimeout(() => pads[i].classList.remove('lit'), 220);
      if (seq[pos] === i) {
        pos++;
        if (pos === seq.length) {
          status.textContent = '✅';
          sfx.good();
          playing = true;
          setTimeout(() => { if (shell.running && !shell.paused) nextLevel(); }, 900);
        }
      } else {
        sfx.bad();
        status.textContent = '❌ ' + T('lose');
        setTimeout(() => shell.end((level - 1) * 10, false), 900);
      }
    }
    return {
      start() { reset(); },
      destroy() { clearTimeout(timer); },
    };
  },
};

export const REFLEX_GAMES = [reactionGame, guessGame, colorGame, simonGame];
