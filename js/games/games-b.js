import { shuffle } from '../storage.js';
import { sfx } from '../audio.js';
import { el } from '../ui.js';

/* ============ MEMORY CARDS ============ */
const memoryGame = {
  id: 'memory', icon: '🃏', cat: 'memory',
  name: { fr: 'Memory Cards', en: 'Memory Cards', ar: 'بطاقات الذاكرة' },
  desc: { fr: 'Retrouvez toutes les paires de cartes identiques en un minimum de coups.', en: 'Find all the matching pairs in as few moves as possible.', ar: 'اعثر على كل الأزواج المتطابقة بأقل عدد من المحاولات.' },
  help: { fr: 'Cliquez / touchez deux cartes pour les comparer', en: 'Click / tap two cards to compare them', ar: 'انقر على بطاقتين لمقارنتهما' },
  create(shell) {
    const sets = { easy: { pairs: 6, cols: 4 }, normal: { pairs: 8, cols: 4 }, hard: { pairs: 10, cols: 5 } }[shell.diff];
    const ICONS = ['🍕', '🚀', '🌈', '🐱', '⚽', '🎵', '🔮', '🌵', '🍩', '⚡', '🎃', '🐙'];
    let cards, first, lock, matched, moves, timeLeft, timer;
    const board = el('div', 'dom-board');
    const grid = el('div', 'mem-grid');
    grid.style.gridTemplateColumns = `repeat(${sets.cols},1fr)`;
    board.appendChild(grid);
    shell.stage.querySelector('.overlay') && shell.stage.insertBefore(board, shell.stage.firstChild);

    function score() {
      const par = sets.pairs * 2;
      const bonus = Math.max(0, timeLeft);
      return Math.max(10, matched * 100 - moves * 5 + bonus * 2);
    }
    function reset() {
      const picks = shuffle(ICONS).slice(0, sets.pairs);
      cards = shuffle([...picks, ...picks]).map(ic => ({ ic, flip: false, matched: false }));
      first = null; lock = false; matched = 0; moves = 0;
      timeLeft = { easy: 90, normal: 70, hard: 55 }[shell.diff];
      grid.innerHTML = '';
      cards.forEach((c, i) => {
        const d = el('button', 'mem-card', '<span class="face">' + c.ic + '</span>');
        d.addEventListener('click', () => pick(i, d));
        grid.appendChild(d);
        c.el = d;
      });
      shell.setScore(0);
      clearInterval(timer);
      timer = setInterval(() => {
        if (shell.paused || !shell.running) return;
        timeLeft--;
        shell.timeEl.textContent = '⏱️ ' + timeLeft + 's';
        if (timeLeft <= 0) {
          clearInterval(timer);
          shell.end(score(), false);
        }
      }, 1000);
      render();
    }
    function pick(i, d) {
      if (lock || cards[i].matched || cards[i].flip || !shell.running || shell.paused) return;
      sfx.click();
      cards[i].flip = true;
      d.classList.add('flip');
      if (!first) { first = { i, d }; return; }
      moves++;
      if (cards[first.i].ic === cards[i].ic) {
        cards[first.i].matched = cards[i].matched = true;
        first.d.classList.add('matched');
        d.classList.add('matched');
        matched++;
        sfx.good();
        shell.setScore(score());
        first = null;
        if (matched === sets.pairs) {
          clearInterval(timer);
          setTimeout(() => shell.end(score(), true), 400);
        }
      } else {
        lock = true;
        first.d.classList.add('wrong');
        d.classList.add('wrong');
        sfx.bad();
        const a = first;
        setTimeout(() => {
          cards[a.i].flip = false; cards[i].flip = false;
          a.d.classList.remove('flip', 'wrong');
          d.classList.remove('flip', 'wrong');
          first = null; lock = false;
        }, 650);
      }
    }
    function render() { shell.timeEl.textContent = '⏱️ ' + timeLeft + 's'; }
    return {
      start() { reset(); },
      destroy() { clearInterval(timer); },
    };
  },
};

/* ============ TIC-TAC-TOE ============ */
const tttGame = {
  id: 'tictactoe', icon: '❌', cat: 'strategy',
  name: { fr: 'Tic-Tac-Toe', en: 'Tic-Tac-Toe', ar: 'إكس-أو' },
  desc: { fr: 'Alignez trois symboles contre un ami (local) ou une IA imbattable en difficile.', en: 'Line up three symbols against a friend (local) or an unbeatable AI on hard.', ar: 'اصطف ثلاث رموز ضد صديق أو ذكاء اصطناعي لا يُهزم في الصعب.' },
  help: { fr: 'Cliquez sur une case · le mode change à chaque partie (humain vs IA, puis 2 joueurs)', en: 'Click a cell · mode alternates each game (human vs AI, then 2 players)', ar: 'انقر على خانة · يتبدل الوضع كل جولة (ضد الذكاء ثم لاعبان)' },
  create(shell) {
    let board, turn, over, vsAI, round = 0;
    const grid = el('div', 'dom-board');
    const modeLbl = el('div', 'tag', '');
    const g = el('div', 'ttt-grid');
    grid.append(modeLbl, g);
    shell.stage.insertBefore(grid, shell.stage.firstChild);
    const cells = [];

    const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    function winner(b) {
      for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l };
      return b.every(Boolean) ? { p: 'draw', line: null } : null;
    }
    function best(b, player) {
      const w = winner(b);
      if (w) return { score: w.p === 'O' ? 10 : w.p === 'X' ? -10 : 0 };
      let bestMove = null;
      for (let i = 0; i < 9; i++) {
        if (b[i]) continue;
        b[i] = player;
        const r = best(b, player === 'O' ? 'X' : 'O');
        b[i] = null;
        const sc = r.score - Math.sign(r.score) * 0.1;
        if (!bestMove || (player === 'O' ? sc > bestMove.score : sc < bestMove.score)) bestMove = { score: sc, i };
      }
      return bestMove || { score: 0 };
    }
    function aiMove() {
      const empt = board.map((v, i) => v ? null : i).filter(v => v !== null);
      if (shell.diff === 'easy' && Math.random() < 0.55) return empt[Math.floor(Math.random() * empt.length)];
      if (shell.diff === 'normal' && Math.random() < 0.25) return empt[Math.floor(Math.random() * empt.length)];
      return best([...board], 'O').i;
    }
    function finish(w) {
      over = true;
      const win = w.p === 'X' || (w.p === 'draw' && !vsAI);
      const sc = w.p === 'X' ? 100 - { easy: 0, normal: 20, hard: 40 }[shell.diff] : w.p === 'draw' ? 50 : 10;
      if (w.line) w.line.forEach(i => cells[i].classList.add('hl'));
      sfx.win();
      setTimeout(() => shell.end(sc, win), 700);
    }
    function play(i) {
      if (over || board[i] || !shell.running || shell.paused) return;
      sfx.click();
      board[i] = turn;
      cells[i].textContent = turn;
      cells[i].classList.add(turn.toLowerCase());
      const w = winner(board);
      if (w) { finish(w); return; }
      turn = turn === 'X' ? 'O' : 'X';
      if (vsAI && turn === 'O') {
        g.style.pointerEvents = 'none';
        setTimeout(() => {
          if (!shell.running || shell.paused) return;
          const m = aiMove();
          g.style.pointerEvents = '';
          if (m !== undefined && m !== null) play(m);
        }, 420);
      }
    }
    function reset() {
      round++;
      vsAI = round % 2 === 1;
      modeLbl.textContent = vsAI ? '🤖 ' + ({ fr: 'Vous (X) vs IA (O)', en: 'You (X) vs AI (O)', ar: 'أنت (X) ضد الذكاء (O)' }[curLang()]) : '👥 ' + ({ fr: 'Joueur 1 (X) vs Joueur 2 (O)', en: 'Player 1 (X) vs Player 2 (O)', ar: 'لاعب 1 (X) ضد لاعب 2 (O)' }[curLang()]);
      board = Array(9).fill(null);
      turn = 'X'; over = false;
      g.innerHTML = ''; cells.length = 0;
      for (let i = 0; i < 9; i++) {
        const c = el('button', 'ttt-cell', '');
        c.addEventListener('click', () => play(i));
        g.appendChild(c); cells.push(c);
      }
      shell.setScore(0);
    }
    function curLang() { return document.documentElement.lang || 'fr'; }
    return {
      start() { reset(); },
      destroy() {},
    };
  },
};

/* ============ 2048 ============ */
const g2048 = {
  id: '2048', icon: '🔢', cat: 'logic',
  name: { fr: '2048', en: '2048', ar: '٢٠٤٨' },
  desc: { fr: 'Fusionnez les tuiles identiques pour atteindre la tuile 2048.', en: 'Merge matching tiles to reach the 2048 tile.', ar: 'ادمج البلاطات المتشابهة للوصول إلى 2048.' },
  help: { fr: 'Flèches / ZQSD / glissez pour déplacer les tuiles', en: 'Arrows / ZQSD / swipe to move tiles', ar: 'الأسهم / WASD / اسحب لتحريك البلاطات' },
  create(shell) {
    const S = 4;
    let grid, over;
    const board = el('div', 'dom-board');
    const gw = el('div', 'g2048');
    board.appendChild(gw);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    const COLORS = { 2: '#7c8cf8', 4: '#5ad2f0', 8: '#4dd0b1', 16: '#7ee08a', 32: '#d6e35a', 64: '#ffc857', 128: '#ff9f43', 256: '#ff6b6b', 512: '#f368e0', 1024: '#a55eea', 2048: '#ffd700' };

    function reset() {
      grid = Array.from({ length: S }, () => Array(S).fill(0));
      over = false;
      addTile(); addTile();
      shell.setScore(0);
      render();
    }
    function addTile() {
      const empt = [];
      grid.forEach((row, r) => row.forEach((v, c) => { if (!v) empt.push([r, c]); }));
      if (!empt.length) return;
      const [r, c] = empt[Math.floor(Math.random() * empt.length)];
      grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
    function slide(row) {
      let arr = row.filter(v => v);
      let moved = false, gained = 0;
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) {
          arr[i] *= 2; gained += arr[i];
          arr.splice(i + 1, 1);
          moved = true;
        }
      }
      while (arr.length < S) arr.push(0);
      const orig = row.join(',');
      if (arr.join(',') !== orig) moved = true;
      return { arr, moved, gained };
    }
    function move(dir) {
      if (over || !shell.running || shell.paused) return;
      let movedAny = false, gained = 0;
      const get = r => r;
      for (let i = 0; i < S; i++) {
        let line = [];
        for (let j = 0; j < S; j++) {
          if (dir === 'left') line.push(grid[i][j]);
          else if (dir === 'right') line.push(grid[i][S - 1 - j]);
          else if (dir === 'up') line.push(grid[j][i]);
          else line.push(grid[S - 1 - j][i]);
        }
        const res = slide(line);
        gained += res.gained;
        if (res.moved) movedAny = true;
        for (let j = 0; j < S; j++) {
          if (dir === 'left') grid[i][j] = res.arr[j];
          else if (dir === 'right') grid[i][S - 1 - j] = res.arr[j];
          else if (dir === 'up') grid[j][i] = res.arr[j];
          else grid[S - 1 - j][i] = res.arr[j];
        }
      }
      if (movedAny) {
        sfx.click();
        shell.addScore(gained);
        addTile();
        render();
        if (gained > 0) sfx.good();
        if (grid.flat().includes(2048)) { over = true; sfx.win(); setTimeout(() => shell.end(shell.score, true), 400); return; }
        if (isStuck()) { over = true; setTimeout(() => shell.end(shell.score, false), 400); }
      }
    }
    function isStuck() {
      for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) {
        if (!grid[r][c]) return false;
        if (c < S - 1 && grid[r][c] === grid[r][c + 1]) return false;
        if (r < S - 1 && grid[r][c] === grid[r + 1][c]) return false;
      }
      return true;
    }
    function render() {
      gw.innerHTML = '';
      gw.style.gridTemplateColumns = `repeat(${S},1fr)`;
      grid.flat().forEach(v => {
        const d = el('div', 'cell', v ? v : '');
        if (v) {
          d.style.background = COLORS[v] || '#ffd700';
          d.style.color = v >= 64 ? '#1a1a2e' : '#fff';
          d.style.fontSize = v >= 1024 ? 'clamp(.7rem,2.6vw,1.2rem)' : '';
        }
        gw.appendChild(d);
      });
    }
    const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', z: 'up', w: 'up', s: 'down', q: 'left', a: 'left', d: 'right' };
    return {
      start() {
        reset();
        shell.onKey(e => { const d = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase()]; if (d) move(d); });
        shell.swipe(shell.stage, d => move(d));
        if ('ontouchstart' in window) shell.dpad(shell.host, d => move(d));
      },
      destroy() {},
    };
  },
};

/* ============ MINESWEEPER ============ */
const minesGame = {
  id: 'minesweeper', icon: '💣', cat: 'logic',
  name: { fr: 'Minesweeper', en: 'Minesweeper', ar: 'كانسة الألغام' },
  desc: { fr: 'Révélez toutes les cases sans faire exploser de mine. Clic long ou mode drapeau pour marquer.', en: 'Reveal every cell without hitting a mine. Long press or flag mode to mark.', ar: 'اكشف كل الخانات دون أن تصطدم بلغم. اضغط مطولًا أو استخدم وضع العلم.' },
  help: { fr: 'Clic gauche : révéler · clic droit / bouton 🚩 : marquer un drapeau', en: 'Left click: reveal · right click / 🚩 button: flag', ar: 'نقر أيسر: كشف · نقر أيمن / زر 🚩: علم' },
  create(shell) {
    const sizes = { easy: { s: 8, m: 8 }, normal: { s: 10, m: 15 }, hard: { s: 12, m: 24 } }[shell.diff];
    let cells, revealed, flags, placed, over, flagMode, timer, time;
    const board = el('div', 'dom-board');
    const toolbar = el('div', 'filter-bar');
    const flagBtn = el('button', 'chip', '🚩 0');
    toolbar.appendChild(flagBtn);
    const g = el('div', 'ms-grid');
    board.append(toolbar, g);
    shell.stage.insertBefore(board, shell.stage.firstChild);

    function idx(r, c) { return r * sizes.s + c; }
    function neighbors(i) {
      const r = Math.floor(i / sizes.s), c = i % sizes.s, out = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc;
        if ((dr || dc) && nr >= 0 && nc >= 0 && nr < sizes.s && nc < sizes.s) out.push(idx(nr, nc));
      }
      return out;
    }
    function reset() {
      cells = Array(sizes.s * sizes.s).fill(0);
      revealed = Array(sizes.s * sizes.s).fill(false);
      flags = Array(sizes.s * sizes.s).fill(false);
      placed = false; over = false; flagMode = false;
      time = 0;
      clearInterval(timer);
      timer = setInterval(() => {
        if (shell.paused || !shell.running || over) return;
        time++;
        shell.timeEl.textContent = '⏱️ ' + time + 's';
      }, 1000);
      flagBtn.classList.remove('active');
      flagBtn.textContent = '🚩 0';
      g.innerHTML = '';
      g.style.gridTemplateColumns = `repeat(${sizes.s},auto)`;
      for (let i = 0; i < sizes.s * sizes.s; i++) {
        const c = el('button', 'ms-cell', '');
        c.addEventListener('click', () => tap(i));
        c.addEventListener('contextmenu', e => { e.preventDefault(); toggleFlag(i); });
        let lp = null;
        c.addEventListener('touchstart', () => { lp = setTimeout(() => { toggleFlag(i); lp = null; }, 450); }, { passive: true });
        c.addEventListener('touchend', () => { if (lp) { clearTimeout(lp); lp = null; } }, { passive: true });
        g.appendChild(c);
      }
      flagBtn.onclick = () => { flagMode = !flagMode; flagBtn.classList.toggle('active', flagMode); sfx.click(); };
      shell.setScore(0);
      shell.timeEl.textContent = '⏱️ 0s';
    }
    function placeMines(safe) {
      const forbidden = new Set([safe, ...neighbors(safe)]);
      const spots = [];
      for (let i = 0; i < cells.length; i++) if (!forbidden.has(i)) spots.push(i);
      shuffle(spots).slice(0, sizes.m).forEach(i => cells[i] = -1);
      for (let i = 0; i < cells.length; i++) {
        if (cells[i] === -1) continue;
        cells[i] = neighbors(i).filter(n => cells[n] === -1).length;
      }
      placed = true;
    }
    function toggleFlag(i) {
      if (over || revealed[i] || !shell.running || shell.paused) return;
      flags[i] = !flags[i];
      g.children[i].textContent = flags[i] ? '🚩' : '';
      g.children[i].classList.toggle('flag', flags[i]);
      flagBtn.textContent = '🚩 ' + flags.filter(Boolean).length;
      sfx.click();
    }
    function tap(i) {
      if (over || !shell.running || shell.paused) return;
      if (flagMode) { toggleFlag(i); return; }
      if (flags[i] || revealed[i]) return;
      if (!placed) placeMines(i);
      if (cells[i] === -1) {
        over = true;
        revealed[i] = true;
        g.children[i].classList.add('rev', 'mine');
        g.children[i].textContent = '💥';
        clearInterval(timer);
        sfx.bad();
        setTimeout(() => shell.end(Math.max(0, revealed.filter(Boolean).length * 10), false), 500);
        return;
      }
      reveal(i);
      sfx.click();
      checkWin();
    }
    function reveal(i) {
      if (revealed[i] || flags[i]) return;
      revealed[i] = true;
      const c = g.children[i];
      c.classList.add('rev');
      if (cells[i] > 0) { c.textContent = cells[i]; c.dataset.n = cells[i]; shell.addScore(5); }
      else neighbors(i).forEach(n => reveal(n));
    }
    function checkWin() {
      const total = sizes.s * sizes.s;
      if (revealed.filter(Boolean).length === total - sizes.m) {
        over = true;
        clearInterval(timer);
        const sc = sizes.m * 100 + Math.max(0, 400 - time);
        sfx.win();
        setTimeout(() => shell.end(sc, true), 500);
      }
    }
    return {
      start() { reset(); },
      destroy() { clearInterval(timer); },
    };
  },
};

export const DOM_GAMES = [memoryGame, tttGame, g2048, minesGame];
