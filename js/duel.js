import { store, shuffle } from './storage.js';
import { t } from './i18n.js';
import { el, toast, confetti } from './ui.js';
import { sfx } from './audio.js';
import { addXp, checkBadges } from './profile.js';

export function buildDuel(root) {
  root.innerHTML = '';
  const view = el('div', 'view');
  view.appendChild(el('h2', 'view-title', '\u2694\ufe0f ' + t('duel.title')));
  view.appendChild(el('p', 'view-sub', t('duel.sub')));

  const setup = el('div', 'card duel-setup');
  const p1 = el('input', 'duel-name');
  p1.type = 'text'; p1.maxLength = 14; p1.placeholder = t('duel.p1');
  p1.value = store.get('duel_p1', '');
  const p2 = el('input', 'duel-name');
  p2.type = 'text'; p2.maxLength = 14; p2.placeholder = t('duel.p2');
  p2.value = store.get('duel_p2', '');
  const vs = el('span', 'duel-vs', 'VS');
  const row = el('div', 'duel-names');
  row.append(p1, vs, p2);
  setup.appendChild(row);
  view.appendChild(setup);

  const choose = el('h3', 'section-title', t('duel.choose'));
  view.appendChild(choose);

  const grid = el('div', 'quiz-grid');
  const games = [
    { id: 'reaction', icon: '\u26a1', name: () => t('duel.gReaction'), desc: () => t('duel.gReactionDesc'), run: runReaction },
    { id: 'ttt', icon: '\u2758', name: () => t('duel.gTtt'), desc: () => t('duel.gTttDesc'), run: runTtt },
    { id: 'c4', icon: '\ud83d\udd35', name: () => t('duel.gC4'), desc: () => t('duel.gC4Desc'), run: runC4 },
    { id: 'math', icon: '\ud83e\uddee', name: () => t('duel.gMath'), desc: () => t('duel.gMathDesc'), run: runMath },
    { id: 'pong2', icon: '\ud83c\udfd3', name: () => t('duel.gPong2'), desc: () => t('duel.gPong2Desc'), run: runPong2 },
  ];
  games.forEach(g => {
    const card = el('button', 'card quiz-cat');
    card.style.textAlign = 'left';
    card.innerHTML = `<span class="ico">${g.icon}</span><h3>${g.name()}</h3><div class="cnt">${g.desc()}</div>`;
    card.addEventListener('click', () => {
      sfx.click();
      const n1 = p1.value.trim() || t('duel.p1Default');
      const n2 = p2.value.trim() || t('duel.p2Default');
      store.set('duel_p1', p1.value.trim());
      store.set('duel_p2', p2.value.trim());
      openDuel(root, g, n1, n2);
    });
    grid.appendChild(card);
  });
  view.appendChild(grid);

  const tourBtn = el('button', 'btn', '\ud83c\udfc6 ' + t('tour.title'));
  tourBtn.style.cssText = 'margin-top:16px;width:100%;padding:14px;font-size:1.05rem;';
  tourBtn.addEventListener('click', () => { sfx.click(); buildTournament(root); });
  view.appendChild(tourBtn);
  root.appendChild(view);
}

function runPong2(arena, n1, n2, endRound) {
  arena.innerHTML = '';
  const AH = 380, AW = 320, PH = 74, PW = 10, TARGET = 5;
  const field = el('div', 'pong2-arena');
  field.style.cssText = `position:relative;width:100%;max-width:${AW}px;height:${AH}px;margin:0 auto;background:var(--bg2);border:1px solid var(--border);border-radius:14px;overflow:hidden;touch-action:none;`;
  const padL = el('div', 'pong2-paddle left');
  const padR = el('div', 'pong2-paddle right');
  const ballEl = el('div', 'pong2-ball');
  const lbl = el('div', 'duel-info', '');
  field.append(padL, padR, ballEl);
  arena.append(lbl, field);
  const st = { y1: AH / 2 - PH / 2, y2: AH / 2 - PH / 2, bx: AW / 2, by: AH / 2, vx: 0, vy: 0, s1: 0, s2: 0, keys: {} };
  function hud() {
    lbl.innerHTML = `\ud83d\udfe2 ${n1} <b>${st.s1}</b> \u2014 <b>${st.s2}</b> ${n2} \ud83d\udfe1 \u00b7 ${n1}: W/S \u00b7 ${n2}: \u2191/\u2193`;
  }
  function serve(dir) {
    st.bx = AW / 2; st.by = AH / 2;
    st.vx = 0; st.vy = 0;
    setTimeout(() => { if (document.contains(arena)) { st.vx = 4.2 * dir; st.vy = (Math.random() - 0.5) * 5; } }, 600);
  }
  function goal(who) {
    if (who === 1) st.s1++; else st.s2++;
    sfx.point();
    hud();
    if (st.s1 >= TARGET || st.s2 >= TARGET) {
      stop();
      setTimeout(() => endRound(st.s1 >= TARGET ? 1 : 2, arena), 600);
      return;
    }
    serve(who === 1 ? -1 : 1);
  }
  let raf = null;
  function step() {
    if (!document.contains(arena)) { stop(); return; }
    if (st.keys.w) st.y1 = Math.max(0, st.y1 - 6);
    if (st.keys.s) st.y1 = Math.min(AH - PH, st.y1 + 6);
    if (st.keys.up) st.y2 = Math.max(0, st.y2 - 6);
    if (st.keys.down) st.y2 = Math.min(AH - PH, st.y2 + 6);
    st.bx += st.vx; st.by += st.vy;
    if (st.by < 6 || st.by > AH - 6) { st.vy *= -1; st.by = Math.max(6, Math.min(AH - 6, st.by)); sfx.bounce(); }
    if (st.vx < 0 && st.bx < 14 + PW && st.by > st.y1 - 6 && st.by < st.y1 + PH + 6) { st.vx = Math.abs(st.vx) * 1.04; st.vy += (st.by - (st.y1 + PH / 2)) * 0.06; sfx.bounce(); }
    if (st.vx > 0 && st.bx > AW - 14 - PW && st.by > st.y2 - 6 && st.by < st.y2 + PH + 6) { st.vx = -Math.abs(st.vx) * 1.04; st.vy += (st.by - (st.y2 + PH / 2)) * 0.06; sfx.bounce(); }
    if (st.bx < -12) goal(2);
    else if (st.bx > AW + 12) goal(1);
    padL.style.top = st.y1 + 'px';
    padR.style.top = st.y2 + 'px';
    ballEl.style.left = st.bx + 'px';
    ballEl.style.top = st.by + 'px';
    raf = requestAnimationFrame(step);
  }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
  const kd = e => {
    const k = e.key.toLowerCase();
    if (k === 'w') st.keys.w = true;
    if (k === 's') st.keys.s = true;
    if (k === 'arrowup') { st.keys.up = true; e.preventDefault(); }
    if (k === 'arrowdown') { st.keys.down = true; e.preventDefault(); }
  };
  const ku = e => {
    const k = e.key.toLowerCase();
    if (k === 'w') st.keys.w = false;
    if (k === 's') st.keys.s = false;
    if (k === 'arrowup') st.keys.up = false;
    if (k === 'arrowdown') st.keys.down = false;
  };
  document.addEventListener('keydown', kd);
  document.addEventListener('keyup', ku);
  field.addEventListener('pointerdown', e => {
    const rect = field.getBoundingClientRect();
    const y = e.clientY - rect.top, x = e.clientX - rect.left;
    if (x < rect.width / 2) st.y1 = Math.max(0, Math.min(AH - PH, y - PH / 2));
    else st.y2 = Math.max(0, Math.min(AH - PH, y - PH / 2));
  });
  const obs = new MutationObserver(() => {
    if (!document.contains(arena)) {
      document.removeEventListener('keydown', kd);
      document.removeEventListener('keyup', ku);
      stop();
      obs.disconnect();
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
  hud();
  serve(Math.random() < 0.5 ? 1 : -1);
  step();
}

function buildTournament(root) {
  root.innerHTML = '';
  const view = el('div', 'view');
  view.appendChild(el('h2', 'view-title', '\ud83c\udfc6 ' + t('tour.title')));
  view.appendChild(el('p', 'view-sub', t('tour.sub')));

  const setup = el('div', 'card set-card');
  const countRow = el('div', 'btn-row');
  countRow.style.justifyContent = 'flex-start';
  let nPlayers = store.get('tour_count', 4);
  const info = el('div', 'help-line', t('tour.names'));
  const namesBox = el('div', 'tour-names');
  function renderNameInputs() {
    namesBox.innerHTML = '';
    for (let i = 0; i < nPlayers; i++) {
      const inp = el('input', 'duel-name');
      inp.type = 'text'; inp.maxLength = 14;
      inp.placeholder = t('tour.player', { n: i + 1 });
      inp.value = store.get('tour_name_' + i, '');
      namesBox.appendChild(inp);
    }
  }
  renderNameInputs();
  [4, 8].forEach(n => {
    const b = el('button', 'btn ghost' + (n === nPlayers ? ' active' : ''), n + ' ' + t('tour.players'));
    b.addEventListener('click', () => {
      nPlayers = n;
      store.set('tour_count', n);
      countRow.querySelectorAll('button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      renderNameInputs();
      sfx.click();
    });
    countRow.appendChild(b);
  });
  const startBtn = el('button', 'btn', t('tour.start'));
  startBtn.addEventListener('click', () => {
    sfx.good();
    const names = [];
    namesBox.querySelectorAll('input').forEach((inp, i) => {
      const v = inp.value.trim() || t('tour.player', { n: i + 1 });
      store.set('tour_name_' + i, inp.value.trim());
      names.push(v);
    });
    renderTour(root, makeBracket(shuffle(names)));
  });
  const backBtn = el('button', 'btn ghost', t('tour.back'));
  backBtn.addEventListener('click', () => { sfx.click(); buildDuel(root); });
  const btnRow = el('div', 'btn-row');
  btnRow.style.justifyContent = 'flex-start';
  btnRow.append(startBtn, backBtn);
  setup.append(countRow, info, namesBox, btnRow);
  view.appendChild(setup);
  root.appendChild(view);
}

function makeBracket(players) {
  const rounds = [];
  let cur = [];
  for (let i = 0; i < players.length; i += 2) cur.push({ a: players[i], b: players[i + 1], winner: null });
  rounds.push(cur);
  while (cur.length > 1) {
    const next = [];
    for (let i = 0; i < cur.length; i += 2) next.push({ a: null, b: null, winner: null });
    rounds.push(next);
    cur = next;
  }
  return { rounds, roundIdx: 0 };
}

const TOUR_GAMES = () => [runReaction, runTtt, runC4, runMath, runPong2];

function renderTour(root, st) {
  root.innerHTML = '';
  const view = el('div', 'view');
  view.appendChild(el('h2', 'view-title', '\ud83c\udfc6 ' + t('tour.title')));

  const bracket = el('div', 'card bracket');
  st.rounds.forEach((round, ri) => {
    const col = el('div', 'bracket-round');
    col.appendChild(el('h4', '', t('tour.round', { n: ri + 1 })));
    round.forEach(m => {
      const known = m.a && m.b;
      const box = el('div', 'bracket-match' + (m.winner ? ' done' : '') + (st.roundIdx === ri && known && !m.winner ? ' current' : ''));
      box.innerHTML = `<span class="${m.winner && m.winner === m.a ? 'win' : ''}">${m.a || '\u2026'}</span><em>vs</em><span class="${m.winner && m.winner === m.b ? 'win' : ''}">${m.b || '\u2026'}</span>`;
      col.appendChild(box);
    });
    bracket.appendChild(col);
  });
  view.appendChild(bracket);

  const champ = st.rounds[st.rounds.length - 1][0].winner;
  if (champ) {
    const winCard = el('div', 'card tour-champ');
    winCard.innerHTML = `<div style="font-size:3rem">\ud83c\udfc6</div><h3>${champ}</h3><p>${t('tour.champion')}</p>`;
    const again = el('button', 'btn', t('tour.newTourney'));
    again.addEventListener('click', () => { sfx.click(); buildTournament(root); });
    winCard.appendChild(again);
    view.appendChild(winCard);
    root.appendChild(view);
    return;
  }

  const round = st.rounds[st.roundIdx];
  let match = null, matchIdx = -1;
  round.forEach((m, i) => {
    if (!match && m.a && m.b && !m.winner) { match = m; matchIdx = i; }
  });

  if (match) {
    const playCard = el('div', 'card tour-play');
    playCard.appendChild(el('h3', 'section-title', t('tour.match', { a: matchIdx + 1, b: match.a, c: match.b })));
    const playBtn = el('button', 'btn', t('tour.play'));
    playBtn.addEventListener('click', () => { sfx.good(); playMatch(root, st, match); });
    playCard.appendChild(playBtn);
    view.appendChild(playCard);
  }
  root.appendChild(view);
}

function playMatch(root, st, match) {
  root.innerHTML = '';
  const view = el('div', 'view duel-play');
  const head = el('div', 'card duel-head');
  const s1 = el('span', 'duel-p1', `\ud83d\udfe2 ${match.a}`);
  const mid = el('span', 'duel-mid', t('tour.title'));
  const s2 = el('span', 'duel-p2', `${match.b} \ud83d\udfe2`);
  head.append(s1, mid, s2);
  const arena = el('div', 'card duel-arena');
  view.append(head, arena);
  root.appendChild(view);
  const game = TOUR_GAMES()[Math.floor(Math.random() * TOUR_GAMES().length)];
  game.run(arena, match.a, match.b, (winner) => {
    if (winner === 0) match.winner = Math.random() < 0.5 ? match.a : match.b;
    else match.winner = winner === 1 ? match.a : match.b;
    store.set('duel_wins', store.get('duel_wins', 0) + 1);
    addXp(15);
    checkBadges();
    const round = st.rounds[st.roundIdx];
    if (round.every(m => m.winner) && st.roundIdx < st.rounds.length - 1) {
      const winners = round.map(m => m.winner);
      const next = st.rounds[st.roundIdx + 1];
      for (let i = 0; i < next.length; i++) {
        next[i].a = winners[i * 2];
        next[i].b = winners[i * 2 + 1];
      }
      st.roundIdx++;
    }
    if (st.rounds[st.rounds.length - 1][0].winner) {
      confetti.burst(0.5, 0.4, 140);
      sfx.win();
      addXp(100);
      store.set('tourney_wins', store.get('tourney_wins', 0) + 1);
      checkBadges();
    }
    renderTour(root, st);
  });
}

function openDuel(root, g, n1, n2) {
  const sess = { n1, n2, w1: 0, w2: 0, ties: 0 };
  const view = el('div', 'view duel-play');
  const head = el('div', 'card duel-head');
  const s1 = el('span', 'duel-p1', '');
  const mid = el('span', 'duel-mid', '');
  const s2 = el('span', 'duel-p2', '');
  head.append(s1, mid, s2);
  const arena = el('div', 'card duel-arena');
  view.append(head, arena);
  root.appendChild(view);

  function updateHead() {
    s1.innerHTML = `\ud83d\udfe2 ${n1} \u2014 <b>${sess.w1}</b>`;
    s2.innerHTML = `<b>${sess.w2}</b> \u2014 ${n2} \ud83d\udfe2`;
    mid.textContent = t('duel.round') + ' ' + (sess.w1 + sess.w2 + sess.ties + 1);
  }

  function endRound(winner, board) {
    if (winner === 1) sess.w1++; else if (winner === 2) sess.w2++; else sess.ties++;
    updateHead();
    if (winner) {
      confetti.burst(0.5, 0.4, 90);
      sfx.win();
      const totalWins = store.get('duel_wins', 0) + 1;
      store.set('duel_wins', totalWins);
      addXp(15);
      checkBadges();
    } else {
      sfx.beep();
    }
    board.innerHTML = '';
    const msg = el('div', 'duel-result', winner === 0 ? t('duel.tie') : (winner === 1 ? n1 : n2) + ' ' + t('duel.winsRound'));
    const row = el('div', 'btn-row');
    const again = el('button', 'btn', t('duel.rematch'));
    again.addEventListener('click', () => { sfx.click(); arena.innerHTML = ''; updateHead(); g.run(arena, n1, n2, endRound); });
    const back = el('button', 'btn ghost', t('duel.back'));
    back.addEventListener('click', () => { sfx.click(); buildDuel(root); });
    row.append(again, back);
    board.append(msg, row);
  }

  updateHead();
  g.run(arena, n1, n2, endRound);
}

function runReaction(arena, n1, n2, endRound) {
  arena.innerHTML = '';
  const state = { go: false, done: false, t0: 0, timer: null };
  const info = el('div', 'duel-info', t('duel.reactionWait'));
  const halves = el('div', 'duel-halves');
  const h1 = el('button', 'duel-half left', `\ud83d\udfe2 ${n1}<small>A</small>`);
  const h2 = el('button', 'duel-half right', `${n2}<small>L</small>`);
  halves.append(h1, h2);
  arena.append(info, halves);

  function press(which) {
    if (state.done) return;
    if (!state.go) {
      state.done = true;
      clearInterval(state.timer);
      info.textContent = t('duel.reactionEarly');
      sfx.bad();
      setTimeout(() => endRound(which === 1 ? 2 : 1, arena), 1400);
      return;
    }
    state.done = true;
    const dt = Date.now() - state.t0;
    clearInterval(state.timer);
    info.textContent = t('duel.reactionWin', { ms: dt });
    endRound(which, arena);
  }
  h1.addEventListener('click', () => press(1));
  h2.addEventListener('click', () => press(2));
  const keyHandler = e => {
    const k = e.key.toLowerCase();
    if (k === 'a') press(1);
    else if (k === 'l') press(2);
  };
  document.addEventListener('keydown', keyHandler);
  const obs = new MutationObserver(() => {
    if (!document.contains(arena)) {
      document.removeEventListener('keydown', keyHandler);
      clearInterval(state.timer);
      obs.disconnect();
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
  state.timer = setTimeout(() => {
    if (state.done) return;
    state.go = true;
    info.textContent = t('duel.reactionGo');
    info.classList.add('go');
    sfx.good();
    state.t0 = Date.now();
  }, 1200 + Math.random() * 2800);
}

function runTtt(arena, n1, n2, endRound) {
  arena.innerHTML = '';
  const board = Array(9).fill('');
  let turn = 1;
  const info = el('div', 'duel-info', '');
  const grid = el('div', 'ttt-grid');
  const cells = [];
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function winnerOf(b) {
    for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    return b.every(x => x) ? 'tie' : null;
  }
  function update() {
    info.innerHTML = (turn === 1 ? '\u274c ' + n1 : '\u2b50 ' + n2) + ' \u2014 ' + t('duel.turn');
  }
  function play(i) {
    if (board[i] || winnerOf(board)) return;
    board[i] = turn === 1 ? 'X' : 'O';
    cells[i].textContent = board[i];
    cells[i].classList.add('taken', turn === 1 ? 'x' : 'o');
    sfx.click();
    const w = winnerOf(board);
    if (w) {
      grid.style.pointerEvents = 'none';
      setTimeout(() => endRound(w === 'tie' ? 0 : turn, arena), 700);
      return;
    }
    turn = turn === 1 ? 2 : 1;
    update();
  }
  for (let i = 0; i < 9; i++) {
    const c = el('button', 'ttt-cell');
    c.addEventListener('click', () => play(i));
    cells.push(c);
    grid.appendChild(c);
  }
  update();
  arena.append(info, grid);
}

function runC4(arena, n1, n2, endRound) {
  arena.innerHTML = '';
  const COLS = 7, ROWS = 6;
  const board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  let turn = 1;
  const info = el('div', 'duel-info', '');
  const grid = el('div', 'c4-grid');
  const cellEls = [];
  function winnerOf(b) {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const v = b[r][c];
      if (!v) continue;
      for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
        let n = 1;
        while (true) {
          const rr = r + dr * n, cc = c + dc * n;
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || b[rr][cc] !== v) break;
          n++;
        }
        if (n >= 4) return v;
      }
    }
    return b.every(row => row.every(x => x)) ? 'tie' : null;
  }
  function update() {
    info.innerHTML = turn === 1 ? `\ud83d\udd34 ${n1} \u2014 ${t('duel.turn')}` : `\ud83d\udfe1 ${n2} \u2014 ${t('duel.turn')}`;
  }
  function drop(c) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (!board[r][c]) {
        board[r][c] = turn;
        const cell = cellEls[r * COLS + c];
        cell.classList.add('p' + turn);
        sfx.point();
        const w = winnerOf(board);
        if (w) {
          grid.style.pointerEvents = 'none';
          setTimeout(() => endRound(w === 'tie' ? 0 : turn, arena), 700);
          return;
        }
        turn = turn === 1 ? 2 : 1;
        update();
        return;
      }
    }
    sfx.bad();
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = el('button', 'c4-cell');
    cell.addEventListener('click', () => drop(c));
    cellEls.push(cell);
    grid.appendChild(cell);
  }
  update();
  arena.append(info, grid);
}

function runMath(arena, n1, n2, endRound) {
  arena.innerHTML = '';
  const target = 5;
  let s1 = 0, s2 = 0, turn = 1, locked = false;
  const info = el('div', 'duel-info', t('duel.mathDesc'));
  const score = el('div', 'duel-score', '');
  const qbox = el('div', 'duel-math-q', '');
  const opts = el('div', 'duel-math-opts');
  arena.append(info, score, qbox, opts);

  function updateScore() {
    score.innerHTML = `\ud83d\udd34 ${n1} <b>${s1}</b> \u2014 <b>${s2}</b> ${n2} \ud83d\udfe1`;
    info.innerHTML = (turn === 1 ? '\ud83d\udd34 ' + n1 : '\ud83d\udfe1 ' + n2) + ' \u2014 ' + t('duel.turn');
  }
  function newQ() {
    locked = false;
    opts.innerHTML = '';
    const ops = [['+', (a, b) => a + b], ['\u2212', (a, b) => a - b], ['\u00d7', (a, b) => a * b]];
    const [sym, fn] = ops[Math.floor(Math.random() * ops.length)];
    let a, b;
    if (sym === '\u00d7') { a = 2 + Math.floor(Math.random() * 11); b = 2 + Math.floor(Math.random() * 11); }
    else { a = 10 + Math.floor(Math.random() * 80); b = 1 + Math.floor(Math.random() * 40); }
    const res = fn(a, b);
    qbox.textContent = `${a} ${sym} ${b} = ?`;
    const answers = shuffle([res, res + 1 + Math.floor(Math.random() * 4), res - 1 - Math.floor(Math.random() * 4), res + 5 + Math.floor(Math.random() * 6)]);
    answers.forEach(v => {
      const b2 = el('button', 'btn quiz-opt', String(v));
      b2.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        if (v === res) {
          if (turn === 1) s1++; else s2++;
          b2.classList.add('correct');
          sfx.good();
        } else {
          if (turn === 1) s2++; else s1++;
          b2.classList.add('wrong');
          sfx.bad();
        }
        updateScore();
        if (s1 >= target) { setTimeout(() => endRound(1, arena), 600); return; }
        if (s2 >= target) { setTimeout(() => endRound(2, arena), 600); return; }
        turn = turn === 1 ? 2 : 1;
        setTimeout(newQ, 500);
      });
      opts.appendChild(b2);
    });
  }
  updateScore();
  newQ();
}
