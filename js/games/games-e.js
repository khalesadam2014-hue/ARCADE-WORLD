import { sfx } from '../audio.js';
import { el } from '../ui.js';
import { tv } from '../i18n.js';

/* ============ WHACK-A-MOLE ============ */
const whackGame = {
  id: 'whackamole', icon: '🔨', cat: 'reflex',
  name: { fr: 'Whack-a-Mole', en: 'Whack-a-Mole', ar: 'اضرب الخُلد' },
  desc: { fr: 'Cliquez sur les taupes dès qu’elles sortent de leur trou, avant qu’elles ne se cachent.', en: 'Click the moles as they pop out of their holes before they hide.', ar: 'انقر على الخُلد فور خروجه من الحفرة قبل أن يختبئ.' },
  help: { fr: 'Cliquez / touchez les taupes · évitez les bombes 💣', en: 'Click / tap the moles · avoid the bombs 💣', ar: 'انقر على الخُلد · تجنب القنابل 💣' },
  create(shell) {
    const SIZE = 9;
    let holes, active, timer, spawnT, timeLeft, score, running2;
    const board = el('div', 'dom-board');
    const grid = el('div', 'mem-grid');
    grid.style.gridTemplateColumns = 'repeat(3,1fr)';
    grid.style.maxWidth = '360px';
    board.appendChild(grid);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    const cells = [];
    for (let i = 0; i < SIZE; i++) {
      const c = el('button', 'mem-card', '<span class="face">🕳️</span>');
      c.style.fontSize = '2.6rem';
      c.addEventListener('pointerdown', () => hit(i));
      grid.appendChild(c);
      cells.push(c);
    }
    function reset() {
      active = {}; score = 0; timeLeft = { easy: 40, normal: 30, hard: 25 }[shell.diff];
      spawnT = 0; running2 = true;
      cells.forEach(c => { c.innerHTML = '<span class="face">🕳️</span>'; c.classList.remove('flip', 'matched', 'wrong'); });
      shell.setScore(0);
      clearInterval(timer);
      timer = setInterval(() => {
        if (shell.paused || !shell.running) return;
        timeLeft--;
        shell.timeEl.textContent = '⏱️ ' + timeLeft + 's';
        if (timeLeft <= 0) {
          clearInterval(timer);
          running2 = false;
          shell.end(score, score >= { easy: 15, normal: 20, hard: 25 }[shell.diff]);
        }
      }, 1000);
    }
    function pop() {
      if (!running2) return;
      const free = cells.map((c, i) => i).filter(i => !active[i]);
      if (!free.length) return;
      const i = free[Math.floor(Math.random() * free.length)];
      const bomb = Math.random() < 0.18;
      active[i] = { bomb };
      cells[i].innerHTML = `<span class="face">${bomb ? '💣' : '🐹'}</span>`;
      cells[i].classList.add('flip');
      const life = Math.max(500, 1200 - timeLeft * 15);
      setTimeout(() => {
        if (active[i]) {
          delete active[i];
          cells[i].classList.remove('flip');
          cells[i].innerHTML = '<span class="face">🕳️</span>';
        }
      }, life);
    }
    function hit(i) {
      if (!running2 || shell.paused || !active[i]) return;
      if (active[i].bomb) {
        score = Math.max(0, score - 15);
        sfx.bad();
        cells[i].classList.add('wrong');
      } else {
        score += 5;
        sfx.point();
        cells[i].classList.add('matched');
      }
      shell.setScore(score);
      delete active[i];
      setTimeout(() => {
        cells[i].classList.remove('flip', 'wrong', 'matched');
        cells[i].innerHTML = '<span class="face">🕳️</span>';
      }, 250);
    }
    return {
      start() {
        reset();
        clearInterval(spawnT);
        spawnT = setInterval(() => { if (!shell.paused && shell.running) pop(); }, 600);
      },
      destroy() { clearInterval(timer); clearInterval(spawnT); },
    };
  },
};

/* ============ BALLOON POP ============ */
const balloonGame = {
  id: 'balloonpop', icon: '🎈', cat: 'reflex',
  name: { fr: 'Balloon Pop', en: 'Balloon Pop', ar: 'فرقعة البالونات' },
  desc: { fr: 'Éclatez un maximum de ballons en 30 secondes, mais laissez les dorées… non, éclatez tout !', en: 'Pop as many balloons as you can in 30 seconds. Golden ones score double!', ar: 'فرقع أكبر عدد من البالونات في 30 ثانية — الذهبية تمنح ضعف النقاط!' },
  help: { fr: 'Cliquez / touchez les ballons avant qu’ils ne s’envolent', en: 'Click / tap balloons before they float away', ar: 'انقر على البالونات قبل أن تطير' },
  create(shell) {
    const COLORS = ['#ff5252', '#448aff', '#00e676', '#ffd740', '#ff4081', '#00e5ff'];
    let balloons, spawner, timer, timeLeft, score;
    const board = el('div', 'dom-board');
    board.style.position = 'relative';
    board.style.height = '340px';
    board.style.overflow = 'hidden';
    board.style.width = '100%';
    board.style.display = 'block';
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function reset() {
      board.querySelectorAll('.bln').forEach(b => b.remove());
      balloons = []; score = 0; timeLeft = { easy: 40, normal: 30, hard: 25 }[shell.diff];
      shell.setScore(0);
      clearInterval(timer);
      timer = setInterval(() => {
        if (shell.paused || !shell.running) return;
        timeLeft--;
        shell.timeEl.textContent = '⏱️ ' + timeLeft + 's';
        if (timeLeft <= 0) { clearInterval(timer); shell.end(score, score >= 400); }
      }, 1000);
    }
    function spawn() {
      if (!shell.running || shell.paused) return;
      const gold = Math.random() < 0.15;
      const b = el('button', 'bln', '🎈');
      b.style.cssText = `position:absolute;bottom:-50px;left:${Math.random() * 85}%;font-size:${gold ? 2.6 : 2.1}rem;filter:${gold ? 'hue-rotate(50deg) saturate(3) drop-shadow(0 0 8px gold)' : 'none'};background:none;border:none;transition:bottom ${8 - Math.min(4, timeLeft / 10)}s linear;cursor:pointer;`;
      board.appendChild(b);
      requestAnimationFrame(() => { b.style.bottom = '110%'; });
      const obj = { el: b, gold, dead: false };
      balloons.push(obj);
      b.addEventListener('pointerdown', () => {
        if (obj.dead || !shell.running || shell.paused) return;
        obj.dead = true;
        score += gold ? 20 : 10;
        shell.setScore(score);
        sfx.point();
        b.textContent = '💥';
        setTimeout(() => b.remove(), 120);
      });
      setTimeout(() => { obj.dead = true; b.remove(); }, 8200);
    }
    return {
      start() {
        reset();
        clearInterval(spawner);
        spawner = setInterval(() => { if (!shell.paused && shell.running) spawn(); }, 420);
      },
      destroy() { clearInterval(timer); clearInterval(spawner); },
    };
  },
};

/* ============ ARCHERY ============ */
const archeryGame = {
  id: 'archery', icon: '🏹', cat: 'reflex',
  name: { fr: 'Archery', en: 'Archery', ar: 'الرماية' },
  desc: { fr: 'Arrêtez les deux jauges au centre pour décocher la flèche parfaite. 10 flèches !', en: 'Stop both meters in the center to loose the perfect arrow. 10 arrows!', ar: 'أوقف المقياسين في المنتصف لتصويب السهم المثالي. 10 سهام!' },
  help: { fr: 'Espace / clic : arrêter l’angle puis la puissance', en: 'Space / click: stop the angle, then the power', ar: 'مسافة / نقرة: أوقف الزاوية ثم القوة' },
  create(shell) {
    let phase, angle, power, pdir, shots, hits, total, over;
    const board = el('div', 'dom-board');
    const info = el('div', 'tag', '');
    const m1 = el('div', 'timerbar');
    const f1 = el('div', '');
    m1.appendChild(f1);
    const m2 = el('div', 'timerbar');
    const f2 = el('div', '');
    m2.appendChild(f2);
    board.append(info, m1, m2);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function reset() {
      phase = 0; angle = 0; power = 0; pdir = 1; shots = 0; hits = 0; total = 10; over = false;
      shell.setScore(0);
      shell.timeEl.textContent = `🏹 0/${total}`;
      info.textContent = '📐 Angle…';
    }
    function act() {
      if (over) return;
      if (phase === 0) {
        phase = 1; sfx.click();
        info.textContent = '💪 Puissance…';
      } else {
        phase = 0; shots++;
        const acc = (1 - Math.abs(angle - 50) / 50) * (1 - Math.abs(power - 50) / 50);
        if (acc > 0.82) {
          hits++;
          shell.setScore(shell.score + Math.round(acc * 100));
          sfx.good();
        } else if (acc > 0.5) {
          shell.setScore(shell.score + 25);
          sfx.point();
        } else sfx.bad();
        shell.timeEl.textContent = `🏹 ${hits}/${total}`;
        if (shots >= total) {
          over = true;
          setTimeout(() => shell.end(shell.score, hits >= 6), 400);
          return;
        }
        info.textContent = '📐 Angle…';
      }
    }
    let raf;
    function loop() {
      if (over) return;
      angle = (angle + 2.2) % 100;
      if (phase === 1) {
        power += pdir * 3.2;
        if (power > 100) { power = 100; pdir = -1; }
        if (power < 0) { power = 0; pdir = 1; }
      }
      f1.style.width = angle + '%';
      f2.style.width = power + '%';
      raf = requestAnimationFrame(loop);
    }
    return {
      start() {
        reset();
        shell.onKey((e, down) => { if (e.key === ' ' && down) act(); });
        shell.stage.addEventListener('pointerdown', act);
        cancelAnimationFrame(raf);
        loop();
      },
      destroy() { cancelAnimationFrame(raf); shell.stage.onpointerdown = null; },
    };
  },
};

/* ============ CONNECT FOUR ============ */
const c4Game = {
  id: 'connect4', icon: '🔴', cat: 'strategy',
  name: { fr: 'Puissance 4', en: 'Connect Four', ar: 'أربعة على التوالي' },
  desc: { fr: 'Alignez 4 jetons horizontalement, verticalement ou en diagonale. Mode 2 joueurs !', en: 'Line up 4 discs horizontally, vertically or diagonally. 2-player mode!', ar: 'اصطف 4 قطع أفقيًا أو رأسيًا أو مائلًا. وضع لاعبين!' },
  help: { fr: 'Cliquez sur une colonne · mode alterné : IA puis 2 joueurs', en: 'Click a column · alternating mode: AI then 2 players', ar: 'انقر على عمود · وضع متبادل: الذكاء ثم لاعبان' },
  create(shell) {
    const R = 6, C = 7;
    let grid, turn, over, vsAI, round = 0;
    const board = el('div', 'dom-board');
    const mode = el('div', 'tag', '');
    const gridEl = el('div', 'mem-grid');
    gridEl.style.gridTemplateColumns = 'repeat(7,1fr)';
    gridEl.style.maxWidth = '420px';
    board.append(mode, gridEl);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    const cellBtns = [];
    function winner(g) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const p = g[r][c];
        if (!p) continue;
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          let n = 1;
          while (true) {
            const rr = r + dr * n, cc = c + dc * n;
            if (rr < 0 || rr >= R || cc < 0 || cc >= C || g[rr][cc] !== p) break;
            n++;
          }
          if (n >= 4) return p;
        }
      }
      return g.every(row => row.every(Boolean)) ? 'draw' : null;
    }
    function drop(g, col, p) {
      for (let r = R - 1; r >= 0; r--) if (!g[r][col]) { g[r][col] = p; return r; }
      return -1;
    }
    function aiPick() {
      const g = grid.map(r => [...r]);
      for (let c = 0; c < C; c++) {
        const t = drop(g.map(r => [...r]), c, 'O');
        const g2 = grid.map(r => [...r]);
        if (drop(g2, c, 'O') >= 0 && winner(g2) === 'O') return c;
      }
      for (let c = 0; c < C; c++) {
        const g2 = grid.map(r => [...r]);
        if (drop(g2, c, 'X') >= 0 && winner(g2) === 'X') return c;
      }
      if (shell.diff === 'easy' && Math.random() < 0.5) return Math.floor(Math.random() * C);
      const pref = [3, 2, 4, 1, 5, 0, 6];
      return pref.find(c => drop(grid.map(r => [...r]), c, 'O') >= 0);
    }
    function play(col) {
      if (over) return;
      const row = drop(grid, col, turn);
      if (row < 0) return;
      sfx.bounce();
      render();
      const w = winner(grid);
      if (w) {
        over = true;
        const win = w === (vsAI ? 'X' : 'X');
        if (w !== 'draw') shell.setScore(vsAI ? (w === 'X' ? 150 : 20) : 120);
        sfx.win();
        setTimeout(() => shell.end(shell.score, w === 'X' || (!vsAI && w !== 'draw') || w === 'draw' ? w !== 'draw' : false), 700);
        return;
      }
      turn = turn === 'X' ? 'O' : 'X';
      if (vsAI && turn === 'O') {
        gridEl.style.pointerEvents = 'none';
        setTimeout(() => {
          if (!shell.running || shell.paused) return;
          const c = aiPick();
          gridEl.style.pointerEvents = '';
          if (c !== undefined) play(c);
        }, 450);
      }
    }
    function render() {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const b = cellBtns[r * C + c];
        const v = grid[r][c];
        b.textContent = v === 'X' ? '🔴' : v === 'O' ? '🟡' : '';
      }
    }
    function reset() {
      round++;
      vsAI = round % 2 === 1;
      mode.textContent = vsAI ? '🤖 vs IA (Vous = 🔴)' : '👥 🔴 J1 vs J2 🟡';
      grid = Array.from({ length: R }, () => Array(C).fill(null));
      turn = 'X'; over = false;
      gridEl.innerHTML = ''; cellBtns.length = 0;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const b = el('button', 'ttt-cell', '');
        b.style.fontSize = '1.5rem';
        const col = c;
        b.addEventListener('click', () => play(col));
        gridEl.appendChild(b);
        cellBtns.push(b);
      }
      shell.setScore(0);
    }
    return {
      start() { reset(); },
      destroy() {},
    };
  },
};

/* ============ SLIDING PUZZLE ============ */
const sliderGame = {
  id: 'slider', icon: '🔀', cat: 'logic',
  name: { fr: 'Sliding Puzzle', en: 'Sliding Puzzle', ar: 'لغز الانزلاق' },
  desc: { fr: 'Rangez les numéros dans l’ordre en glissant les cases dans l’espace vide.', en: 'Sort the numbers in order by sliding tiles into the empty space.', ar: 'رتّب الأرقام بتحريك البلاطات نحو الفراغ.' },
  help: { fr: 'Cliquez une case voisine du vide · 3×3, 4×4 ou 5×5 selon la difficulté', en: 'Click a tile next to the gap · 3×3, 4×4 or 5×5 by difficulty', ar: 'انقر على بلاطة بجانب الفراغ · 3×3 أو 4×4 أو 5×5 حسب الصعوبة' },
  create(shell) {
    const N = { easy: 3, normal: 4, hard: 5 }[shell.diff];
    let tiles, moves, solved, startT;
    const board = el('div', 'dom-board');
    const info = el('div', 'tag', '');
    const grid = el('div', 'mem-grid');
    grid.style.gridTemplateColumns = `repeat(${N},1fr)`;
    grid.style.maxWidth = `${N * 70}px`;
    board.append(info, grid);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function isSolved() {
      return tiles.every((v, i) => v === (i + 1) % (N * N));
    }
    function shuffleTiles() {
      tiles = Array.from({ length: N * N }, (_, i) => (i + 1) % (N * N));
      let blank = N * N - 1;
      for (let i = 0; i < 500; i++) {
        const nb = neighbors(blank);
        const pick = nb[Math.floor(Math.random() * nb.length)];
        [tiles[blank], tiles[pick]] = [tiles[pick], tiles[blank]];
        blank = pick;
      }
      if (isSolved()) shuffleTiles();
    }
    function neighbors(i) {
      const r = Math.floor(i / N), c = i % N, out = [];
      if (r > 0) out.push(i - N);
      if (r < N - 1) out.push(i + N);
      if (c > 0) out.push(i - 1);
      if (c < N - 1) out.push(i + 1);
      return out;
    }
    function render() {
      grid.innerHTML = '';
      tiles.forEach((v, i) => {
        const b = el('button', 'ttt-cell' + (v === 0 ? ' ' : ''), v === 0 ? '' : v);
        b.style.fontSize = '1.3rem';
        b.style.opacity = v === 0 ? '.15' : '1';
        b.addEventListener('click', () => click(i));
        grid.appendChild(b);
      });
      info.textContent = `🔄 ${moves}`;
    }
    function click(i) {
      if (solved || !shell.running || shell.paused) return;
      const blank = tiles.indexOf(0);
      if (!neighbors(blank).includes(i)) return;
      [tiles[blank], tiles[i]] = [tiles[i], tiles[blank]];
      moves++;
      sfx.click();
      render();
      if (isSolved()) {
        solved = true;
        const secs = Math.floor((Date.now() - startT) / 1000);
        const sc = Math.max(50, N * N * 60 - moves * 2 - secs);
        sfx.win();
        setTimeout(() => shell.end(sc, true), 500);
      }
    }
    return {
      start() {
        moves = 0; solved = false; startT = Date.now();
        shuffleTiles();
        render();
      },
      destroy() {},
    };
  },
};

/* ============ LIGHTS OUT ============ */
const lightsGame = {
  id: 'lightsout', icon: '💡', cat: 'logic',
  name: { fr: 'Lights Out', en: 'Lights Out', ar: 'أطفئ الأنوار' },
  desc: { fr: 'Éteignez toutes les lampes : chaque clic inverse une case et ses voisines.', en: 'Turn off every light: each click toggles a cell and its neighbors.', ar: 'أطفئ كل الأنوار: كل نقرة تعكس الخلية وجيرانها.' },
  help: { fr: 'Cliquez une case pour l’inverser avec ses voisines', en: 'Click a cell to flip it with its neighbors', ar: 'انقر على خلية لقلبها مع جيرانها' },
  create(shell) {
    const N = { easy: 3, normal: 4, hard: 5 }[shell.diff];
    let grid, moves, solved;
    const board = el('div', 'dom-board');
    const info = el('div', 'tag', '');
    const g = el('div', 'mem-grid');
    g.style.gridTemplateColumns = `repeat(${N},1fr)`;
    g.style.maxWidth = `${N * 70}px`;
    board.append(info, g);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    const btns = [];
    function toggle(i) {
      const r = Math.floor(i / N), c = i % N;
      [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([rr, cc]) => {
        if (rr >= 0 && cc >= 0 && rr < N && cc < N) grid[rr * N + cc] = !grid[rr * N + cc];
      });
    }
    function scramble() {
      grid = Array(N * N).fill(false);
      let flips = { easy: 3, normal: 5, hard: 8 }[shell.diff];
      while (flips > 0) {
        const i = Math.floor(Math.random() * N * N);
        toggle(i);
        flips--;
      }
      if (grid.every(v => !v)) scramble();
    }
    function render() {
      grid.forEach((v, i) => {
        btns[i].textContent = v ? '💡' : '⚫';
        btns[i].style.borderColor = v ? 'var(--warn)' : 'var(--border)';
      });
      info.textContent = `🔄 ${moves}`;
    }
    function click(i) {
      if (solved || !shell.running || shell.paused) return;
      toggle(i);
      moves++;
      sfx.click();
      render();
      if (grid.every(v => !v)) {
        solved = true;
        const sc = Math.max(40, N * N * 50 - moves * 3);
        sfx.win();
        setTimeout(() => shell.end(sc, true), 500);
      }
    }
    return {
      start() {
        moves = 0; solved = false;
        scramble();
        g.innerHTML = ''; btns.length = 0;
        for (let i = 0; i < N * N; i++) {
          const b = el('button', 'ttt-cell', '');
          b.style.fontSize = '1.6rem';
          b.addEventListener('click', () => click(i));
          g.appendChild(b);
          btns.push(b);
        }
        render();
      },
      destroy() {},
    };
  },
};

/* ============ ROCK PAPER SCISSORS ============ */
const rpsGame = {
  id: 'rps', icon: '✊', cat: 'solo',
  name: { fr: 'Pierre-Feuille-Ciseaux', en: 'Rock Paper Scissors', ar: 'حجر ورقة مقص' },
  desc: { fr: 'Le premier à 5 manches contre l’IA. Choisissez vite !', en: 'First to 5 rounds against the AI. Choose fast!', ar: 'أول من يفوز بـ5 جولات ضد الذكاء الاصطناعي. اختر بسرعة!' },
  help: { fr: 'Cliquez votre choix · meilleurs des 9', en: 'Click your choice · best of 9', ar: 'انقر لاختيارك · الأفضل من 9' },
  create(shell) {
    const CHOICES = [
      { icon: '✊', fr: 'Pierre', en: 'Rock', ar: 'حجر' },
      { icon: '✋', fr: 'Feuille', en: 'Paper', ar: 'ورقة' },
      { icon: '✌️', fr: 'Ciseaux', en: 'Scissors', ar: 'مقص' },
    ];
    let me, ai, over;
    const board = el('div', 'dom-board');
    const result = el('div', 'quiz-q', '');
    const row = el('div', 'color-opts');
    const scoreLbl = el('div', 'tag', '');
    board.append(scoreLbl, result, row);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function beats(a, b) { return (a - b + 3) % 3 === 1; }
    function play(i) {
      if (over || !shell.running || shell.paused) return;
      const j = Math.floor(Math.random() * 3);
      result.innerHTML = `${CHOICES[i].icon} ${tv(CHOICES[i])} — ${CHOICES[j].icon} ${tv(CHOICES[j])}`;
      if (i === j) { sfx.click(); }
      else if (beats(i, j)) { me++; sfx.good(); }
      else { ai++; sfx.bad(); }
      scoreLbl.textContent = `${me} — ${ai}`;
      shell.setScore(me * 20);
      if (me >= 5 || ai >= 5) {
        over = true;
        const win = me >= 5;
        setTimeout(() => shell.end(win ? 100 + (me - ai) * 10 : 20, win), 700);
      }
    }
    return {
      start() {
        me = 0; ai = 0; over = false;
        scoreLbl.textContent = '0 — 0';
        result.textContent = '…';
        row.innerHTML = '';
        CHOICES.forEach((c, i) => {
          const b = el('button', '', `${c.icon} ${tv(c)}`);
          b.style.background = 'var(--panel2)';
          b.style.color = 'var(--text)';
          b.addEventListener('click', () => play(i));
          row.appendChild(b);
        });
        shell.setScore(0);
      },
      destroy() {},
    };
  },
};

/* ============ HIGHER OR LOWER ============ */
const highlowGame = {
  id: 'highlow', icon: '🃏', cat: 'solo',
  name: { fr: 'Plus haut ou plus bas', en: 'Higher or Lower', ar: 'أعلى أم أقل' },
  desc: { fr: 'Devinez si la prochaine carte sera plus haute ou plus basse. Série de bons pronostics !', en: 'Guess whether the next card is higher or lower. Build a streak!', ar: 'خمّن إن كانت البطاقة التالية أعلى أو أقل. ابنِ سلسلة صحيحة!' },
  help: { fr: 'Cliquez ↑ ou ↓ · les figures valent 11+, l’as vaut 1', en: 'Click ↑ or ↓ · face cards are 11+, the ace is 1', ar: 'انقر ↑ أو ↓ · الأوراق المصورة 11+ والآص 1' },
  create(shell) {
    let cur, next, streak, best, over;
    const board = el('div', 'dom-board');
    const curCard = el('div', 'ttt-cell', '');
    curCard.style.cssText = 'width:110px;aspect-ratio:3/4;font-size:2rem;';
    const nxtCard = el('div', 'ttt-cell', '?');
    nxtCard.style.cssText = 'width:110px;aspect-ratio:3/4;font-size:2rem;opacity:.75;';
    const row = el('div', 'overlay row');
    const up = el('button', 'btn', '⬆️ ' + ({ fr: 'Plus haut', en: 'Higher', ar: 'أعلى' }[curLang()]));
    const down = el('button', 'btn ghost', '⬇️ ' + ({ fr: 'Plus bas', en: 'Lower', ar: 'أقل' }[curLang()]));
    row.append(up, down);
    const streakLbl = el('div', 'tag', '');
    board.append(curCard, nxtCard, row, streakLbl);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function curLang() { return document.documentElement.lang || 'fr'; }
    function draw() {
      const suits = ['♠', '♥', '♦', '♣'];
      return { v: 1 + Math.floor(Math.random() * 13), s: suits[Math.floor(Math.random() * 4)] };
    }
    function label(c) {
      return ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c.v - 1] + c.s;
    }
    function guess(dirUp) {
      if (over || !shell.running || shell.paused) return;
      cur = next;
      next = draw();
      nxtCard.textContent = '?';
      curCard.textContent = label(cur);
      const ok = dirUp ? next.v > cur.v : next.v < cur.v;
      if (ok) {
        streak++;
        best = Math.max(best, streak);
        shell.setScore(streak * 25);
        sfx.good();
      } else {
        sfx.bad();
        over = true;
        nxtCard.textContent = label(next);
        setTimeout(() => shell.end(best * 25, false), 800);
        return;
      }
      nxtCard.textContent = label(next);
      streakLbl.textContent = `🔥 ${streak}`;
    }
    return {
      start() {
        streak = 0; best = 0; over = false;
        cur = draw(); next = draw();
        curCard.textContent = label(cur);
        nxtCard.textContent = '?';
        streakLbl.textContent = '🔥 0';
        shell.setScore(0);
        up.onclick = () => guess(true);
        down.onclick = () => guess(false);
        shell.onKey(e => {
          if (e.key === 'ArrowUp') guess(true);
          if (e.key === 'ArrowDown') guess(false);
        });
      },
      destroy() {},
    };
  },
};

/* ============ BLACKJACK 21 ============ */
const bjGame = {
  id: 'blackjack', icon: '🂡', cat: 'solo',
  name: { fr: 'Blackjack 21', en: 'Blackjack 21', ar: 'بلاك جاك 21' },
  desc: { fr: 'Approchez 21 sans dépasser et battez la banque. 3 manches gagnantes !', en: 'Get close to 21 without busting and beat the dealer. 3 winning rounds!', ar: 'اقترب من 21 دون تجاوزها واهزم الموزع. 3 جولات رابحة!' },
  help: { fr: 'Tirer = prendre une carte · Rester = passer la main', en: 'Hit = take a card · Stand = pass', ar: 'سحب = خذ بطاقة · توقف = مرر الدور' },
  create(shell) {
    let deck, me, dealer, wins, losses, roundOver;
    const board = el('div', 'dom-board');
    const dLbl = el('div', 'tag', '');
    const dRow = el('div', '', '');
    dRow.style.cssText = 'display:flex;gap:6px;font-size:1.6rem;min-height:44px;';
    const mLbl = el('div', 'tag', '');
    const mRow = el('div', '', '');
    mRow.style.cssText = 'display:flex;gap:6px;font-size:1.6rem;min-height:44px;';
    const result = el('div', 'quiz-q', '');
    const row = el('div', 'overlay row');
    const hit = el('button', 'btn', '🎯 ' + ({ fr: 'Tirer', en: 'Hit', ar: 'سحب' }[curLang()]));
    const stand = el('button', 'btn ghost', '✋ ' + ({ fr: 'Rester', en: 'Stand', ar: 'توقف' }[curLang()]));
    row.append(hit, stand);
    board.append(dLbl, dRow, mLbl, mRow, result, row);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function curLang() { return document.documentElement.lang || 'fr'; }
    function newDeck() {
      deck = [];
      for (let s = 0; s < 4; s++) for (let v = 1; v <= 13; v++) deck.push({ v, s: ['♠', '♥', '♦', '♣'][s] });
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    }
    function val(cards) {
      let t = 0, aces = 0;
      cards.forEach(c => {
        if (c.v === 1) { aces++; t += 11; }
        else t += Math.min(10, c.v);
      });
      while (t > 21 && aces > 0) { t -= 10; aces--; }
      return t;
    }
    const L = { fr: ['Tirer', 'Rester'], en: ['Hit', 'Stand'], ar: ['سحب', 'توقف'] };
    function name(c) {
      return ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c.v - 1] + c.s;
    }
    function render() {
      dLbl.textContent = `🏦 ${val(dealer)}`;
      dRow.textContent = dealer.map(c => name(c)).join(' ');
      mLbl.textContent = `🙋 ${val(me)}`;
      mRow.textContent = me.map(c => name(c)).join(' ');
    }
    function deal() {
      me = [deck.pop(), deck.pop()];
      dealer = [deck.pop()];
      roundOver = false;
      result.textContent = '';
      render();
      if (val(me) === 21) { endRound(true, true); }
    }
    function endRound(playerWin, blackjack) {
      roundOver = true;
      if (playerWin) wins++; else losses++;
      shell.setScore(wins * 100);
      result.innerHTML = playerWin
        ? `<span style="color:var(--good)">✅ ${blackjack ? 'BLACKJACK !' : 'Gagné !'}</span> (${wins}–${losses})`
        : `<span style="color:var(--bad)">❌ Perdu</span> (${wins}–${losses})`;
      sfx[playerWin ? 'good' : 'bad']();
      if (wins >= 3 || losses >= 3) {
        const finalWin = wins >= 3;
        setTimeout(() => shell.end(finalWin ? 300 + wins * 50 : losses * 30, finalWin), 900);
      } else {
        setTimeout(() => { if (shell.running && !shell.paused) deal(); }, 1100);
      }
    }
    function doHit() {
      if (roundOver || !shell.running || shell.paused) return;
      me.push(deck.pop());
      sfx.click();
      render();
      if (val(me) > 21) endRound(false);
      else if (val(me) === 21) doStand();
    }
    function doStand() {
      if (roundOver || !shell.running || shell.paused) return;
      while (val(dealer) < 17) dealer.push(deck.pop());
      render();
      const mv = val(me), dv = val(dealer);
      endRound(dv > 21 || mv > dv);
    }
    return {
      start() {
        wins = 0; losses = 0;
        shell.setScore(0);
        newDeck();
        deal();
        hit.onclick = doHit;
        stand.onclick = doStand;
        shell.onKey(e => {
          if (e.key === 'h' || e.key === ' ') doHit();
          if (e.key === 's') doStand();
        });
      },
      destroy() {},
    };
  },
};

/* ============ MATH BLITZ ============ */
const mathblitzGame = {
  id: 'mathblitz', icon: '➗', cat: 'logic',
  name: { fr: 'Blitz Maths', en: 'Math Blitz', ar: 'بلِتس الرياضيات' },
  desc: { fr: 'Résolvez un maximum d’opérations en 30 secondes. Cerveau chauffé requis !', en: 'Solve as many operations as you can in 30 seconds. Brain required!', ar: 'حل أكبر عدد من العمليات في 30 ثانية. يلزم عقله سريع!' },
  help: { fr: 'Tapez la réponse et validez avec Entrée', en: 'Type the answer and press Enter', ar: 'اكتب الإجابة واضغط Enter' },
  create(shell) {
    let a, b, op, ans, score, streak, timer, timeLeft;
    const board = el('div', 'dom-board');
    const q = el('div', 'quiz-q', '');
    q.style.fontSize = '2rem';
    const input = el('input', '');
    input.type = 'number';
    input.style.cssText = 'background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:10px;padding:12px;font-size:1.3rem;width:140px;text-align:center;';
    const streakLbl = el('div', 'tag', '');
    board.append(q, input, streakLbl);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    function reset() {
      score = 0; streak = 0; timeLeft = 30;
      shell.setScore(0);
      next();
      clearInterval(timer);
      timer = setInterval(() => {
        if (shell.paused || !shell.running) return;
        timeLeft--;
        shell.timeEl.textContent = '⏱️ ' + timeLeft + 's';
        if (timeLeft <= 0) {
          clearInterval(timer);
          shell.end(score, score >= 200);
        }
      }, 1000);
    }
    function next() {
      const lvl = { easy: 10, normal: 20, hard: 40 }[shell.diff];
      a = 1 + Math.floor(Math.random() * lvl);
      b = 1 + Math.floor(Math.random() * lvl);
      op = Math.random();
      if (op < 0.4) { ans = a + b; op = '+'; }
      else if (op < 0.75) { if (b > a) [a, b] = [b, a]; ans = a - b; op = '−'; }
      else { a = Math.floor(a / 2) + 1; b = Math.floor(b / 4) + 2; ans = a * b; op = '×'; }
      q.textContent = `${a} ${op} ${b} = ?`;
      input.value = '';
      input.focus();
    }
    function submit() {
      if (!shell.running || shell.paused) return;
      const v = parseInt(input.value);
      if (Number.isNaN(v)) return;
      if (v === ans) {
        streak++;
        score += 10 + streak * 2;
        sfx.good();
      } else {
        streak = 0;
        sfx.bad();
      }
      shell.setScore(score);
      streakLbl.textContent = `🔥 ${streak}`;
      next();
    }
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    return {
      start() { reset(); },
      destroy() { clearInterval(timer); },
    };
  },
};

export const DOM_GAMES_E = [whackGame, balloonGame, archeryGame, c4Game, sliderGame, lightsGame, rpsGame, highlowGame, bjGame, mathblitzGame];
