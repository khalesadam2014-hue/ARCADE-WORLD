import { sfx } from '../audio.js';
import { el } from '../ui.js';

/* ============ WORDLE (MOTUS) ============ */
const WORDS = ['avion', 'balai', 'barbe', 'bijou', 'bisou', 'bocal', 'boule', 'cache', 'cadre', 'carte', 'champ', 'chant', 'chien', 'chose', 'clown', 'colle', 'conte', 'corde', 'coude', 'coupe', 'crabe', 'craie', 'creme', 'danse', 'depot', 'dinde', 'doigt', 'douce', 'ecole', 'fable', 'faute', 'femme', 'fibre', 'fiche', 'fiole', 'fleur', 'fonds', 'forme', 'forte', 'foule', 'franc', 'frite', 'fuite', 'garde', 'glace', 'grain', 'grill', 'groin', 'herbe', 'heure', 'hibou', 'hiver', 'homme', 'honte', 'huile', 'idole', 'igloo', 'image', 'index', 'jante', 'jaune', 'jeune', 'jouer', 'kayak', 'label', 'lacet', 'lampe', 'large', 'laser', 'ligne', 'lisse', 'livre', 'local', 'loupe', 'magie', 'maire', 'manga', 'manie', 'mardi', 'merci', 'merle', 'metal', 'meteo', 'meute', 'micro', 'mieux', 'mille', 'mince', 'moine', 'monde', 'moral', 'motif', 'moule', 'moyen', 'musee', 'nager', 'nappe', 'neige', 'niche', 'ninja', 'noire', 'notre', 'nuage', 'ocean', 'odeur', 'olive', 'ombre', 'ongle', 'opera', 'ordre', 'ouest', 'ourse', 'oxyde', 'ozone', 'panda', 'panne', 'parle', 'paroi', 'parti', 'passe', 'patin', 'pause', 'peche', 'pente', 'perle', 'peser', 'petit', 'phase', 'photo', 'piano', 'pince', 'pivot', 'place', 'plage', 'plane', 'plate', 'plein', 'plier', 'plomb', 'pluie', 'plume', 'poche', 'poete', 'point', 'pomme', 'porte', 'poste', 'pouce', 'prise', 'prime', 'proie', 'prose', 'prune', 'puree', 'quand', 'quart', 'quasi', 'queue', 'radio', 'raide', 'rampe', 'ravin', 'rayon', 'reine', 'renne', 'reste', 'revue', 'riche', 'rival', 'robot', 'roche', 'roman', 'rotin', 'rouge', 'roule', 'route', 'royal', 'ruban', 'rubis', 'sabot', 'sabre', 'sacre', 'salle', 'salon', 'salve', 'sauce', 'saule', 'sauna', 'savon', 'scene', 'seuil', 'seule', 'siege', 'signe', 'sirop', 'socle', 'soeur', 'somme', 'sonde', 'sorte', 'soupe', 'sport', 'stade', 'stage', 'store', 'style', 'sucre', 'suite', 'sujet', 'super', 'table', 'tabou', 'tache', 'talon', 'tante', 'tapis', 'tarte', 'tasse', 'taupe', 'teint', 'tempo', 'temps', 'tenir', 'tente', 'terre', 'texte', 'theme', 'tibia', 'tiers', 'tigre', 'tissu', 'titre', 'toile', 'tonne', 'trace', 'train', 'trait', 'trame', 'trone', 'trope', 'trois', 'turbo', 'tuyau', 'tyran', 'usine', 'usure', 'utile', 'vache', 'vague', 'valet', 'valse', 'vendu', 'venir', 'verbe', 'verre', 'verse', 'video', 'vieux', 'vigne', 'vigie', 'viole', 'viser', 'vison', 'vital', 'vitre', 'vivre', 'voile', 'voire', 'voler', 'volet', 'votre', 'wagon', 'xenon', 'yacht', 'zeste'];

const wordleGame = {
  id: 'wordle', icon: '🔤', cat: 'puzzle',
  name: { fr: 'Mot Mystère', en: 'Mystery Word', ar: 'الكلمة السرية' },
  desc: { fr: 'Devinez le mot de 5 lettres en 6 essais maximum.', en: 'Guess the 5-letter word in 6 tries or fewer.', ar: 'خمّن الكلمة المكونة من 5 أحرف في 6 محاولات.' },
  help: { fr: 'Tapez un mot de 5 lettres puis Entrée · 🟩 bonne place · 🟨 mal placée', en: 'Type a 5-letter word then Enter · 🟩 right spot · 🟨 wrong spot', ar: 'اكتب كلمة من 5 أحرف ثم Enter · 🟩 المكان صحيح · 🟨 مكان خاطئ' },
  create(shell) {
    const ROWS = 6;
    const answer = WORDS[Math.floor(Math.random() * WORDS.length)];
    let row = 0, col = 0, done = false;
    const cells = [];
    const board = el('div', 'dom-board');
    const grid = el('div', 'wd-grid');
    grid.style.gridTemplateColumns = 'repeat(5,1fr)';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < 5; c++) {
      const d = el('div', 'wd-cell');
      grid.appendChild(d); cells.push(d);
    }
    const keysRow1 = el('div', 'wd-keys');
    const keysRow2 = el('div', 'wd-keys');
    const keysRow3 = el('div', 'wd-keys');
    const keyBtns = {};
    const row1 = 'azertyuiop'.split('');
    const row2 = 'qsdfghjklm'.split('');
    const row3 = ['Entrée', ...'wxcvbn'.split(''), '⌫'];
    function makeKey(label, parent, wide) {
      const b = el('button', 'wd-key' + (wide ? ' wide' : ''), label);
      b.addEventListener('click', () => press(label === '⌫' ? 'Backspace' : label === 'Entrée' ? 'Enter' : label));
      keyBtns[label.toLowerCase()] = b;
      parent.appendChild(b);
    }
    row1.forEach(k => makeKey(k, keysRow1));
    row2.forEach(k => makeKey(k, keysRow2));
    row3.forEach(k => makeKey(k, keysRow3, k.length > 1));
    board.append(grid, keysRow1, keysRow2, keysRow3);
    shell.stage.insertBefore(board, shell.stage.firstChild);

    function press(key) {
      if (done || !shell.running || shell.paused) return;
      if (key === 'Enter') { submit(); return; }
      if (key === 'Backspace') {
        if (col > 0) { col--; cells[row * 5 + col].textContent = ''; cells[row * 5 + col].classList.remove('filled'); }
        sfx.click();
        return;
      }
      if (/^[a-z]$/.test(key) && col < 5) {
        cells[row * 5 + col].textContent = key.toUpperCase();
        cells[row * 5 + col].classList.add('filled');
        col++;
        sfx.click();
      }
    }
    function score() { return (ROWS - row) * 120 + 100; }
    function submit() {
      const guess = Array.from({ length: 5 }, (_, c) => cells[row * 5 + c].textContent.toLowerCase()).join('');
      if (col < 5) { sfx.bad(); return; }
      if (!WORDS.includes(guess)) { sfx.bad(); grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 400); return; }
      const pool = answer.split('');
      const states = new Array(5).fill('miss');
      for (let c = 0; c < 5; c++) {
        if (guess[c] === answer[c]) { states[c] = 'hit'; pool[pool.indexOf(guess[c])] = null; }
      }
      for (let c = 0; c < 5; c++) {
        if (states[c] === 'hit') continue;
        const pi = pool.indexOf(guess[c]);
        if (pi >= 0) { states[c] = 'near'; pool[pi] = null; }
      }
      for (let c = 0; c < 5; c++) {
        const cell = cells[row * 5 + c];
        cell.classList.add(states[c]);
        const kb = keyBtns[guess[c]];
        if (kb && !kb.classList.contains('hit')) kb.classList.add(states[c]);
      }
      sfx.good();
      row++; col = 0;
      if (guess === answer) {
        done = true;
        shell.setScore(score());
        setTimeout(() => shell.end(score(), true), 700);
        return;
      }
      if (row >= ROWS) {
        done = true;
        cells.forEach(x => { if (!x.textContent) return; });
        setTimeout(() => shell.end(0, false), 700);
      }
    }
    shell.onKey((e, down) => {
      if (!down || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') press('Enter');
      else if (e.key === 'Backspace') press('Backspace');
      else if (/^[a-zA-Z]$/.test(e.key)) press(e.key.toLowerCase());
    });
    shell.setScore(0);
    return { start() {}, destroy() {} };
  },
};

/* ============ TYPING SPEED ============ */
const TEXTS = {
  fr: [
    'le neon brille dans la nuit arcade et les joueurs s amusent',
    'un serpent vert court apres des pommes pixelisees dans le labyrinthe',
    'la balle rebondit sur la raquette et casse les briques du mur',
  ],
  en: [
    'the neon glows in the arcade night while players chase high scores',
    'a green snake runs after pixel apples inside the glowing maze',
    'the ball bounces on the paddle and smashes the bricks on the wall',
  ],
  ar: [
    'النيون يلمع في ليل الملاهي واللاعبون يطاردون أعلى النقاط',
    'ثعابين خضراء تجري خلف تفاحات مصورة في المتاهة المضيئة',
    'تنطق الكرة على المضرب وتحطم الطوب في الجدار الملون',
  ],
};

const typingGame = {
  id: 'typing', icon: '⌨️', cat: 'skill',
  name: { fr: 'Vitesse de frappe', en: 'Typing Speed', ar: 'سرعة الكتابة' },
  desc: { fr: 'Tapez le texte affiché le plus vite et sans faute.', en: 'Type the displayed text as fast and accurately as you can.', ar: 'اكتب النص المعروض بأسرع وقت ودون أخطاء.' },
  help: { fr: 'Cliquez sur la zone et tapez le texte · Entrée pour valider', en: 'Click the box and type the text · Enter to submit', ar: 'انقر على المربع واكتب النص · Enter للتأكيد' },
  create(shell) {
    const texts = TEXTS[curLang()] || TEXTS.fr;
    const rounds = 3;
    let round = 0, charsOk = 0, charsAll = 0, t0 = 0, totalTime = 0;
    const board = el('div', 'dom-board');
    const progress = el('div', 'help-line', '');
    const target = el('div', 'type-target', '');
    const input = el('input', '');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.style.cssText = 'background:var(--panel2);border:2px solid var(--border);color:var(--text);border-radius:12px;padding:14px;font-size:1.05rem;width:min(92%,560px);';
    const hint = el('div', 'help-line', '');
    board.append(progress, target, input, hint);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    input.addEventListener('keydown', e => e.stopPropagation());
    input.addEventListener('keyup', e => {
      if (e.key === 'Enter') submit();
      else paint();
    });

    function curLang() {
      return document.documentElement.lang || 'fr';
    }
    function curText() { return texts[round % texts.length]; }
    function paint() {
      const typed = input.value;
      let html = '';
      for (let i = 0; i < curText().length; i++) {
        const ch = curText()[i];
        if (i < typed.length) html += `<span style="color:${typed[i] === ch ? 'var(--good)' : 'var(--bad)'}">${ch === ' ' ? '␣' : ch}</span>`;
        else html += `<span style="opacity:.45">${ch === ' ' ? '␣' : ch}</span>`;
      }
      target.innerHTML = html;
    }
    function submit() {
      if (!input.value.length) return;
      if (!t0) return;
      const typed = input.value;
      const text = curText();
      for (let i = 0; i < text.length; i++) {
        charsAll++;
        if (typed[i] === text[i]) charsOk++;
      }
      const dt = (Date.now() - t0) / 1000;
      totalTime += dt;
      sfx.good();
      round++;
      input.value = '';
      t0 = 0;
      if (round >= rounds) {
        const mins = totalTime / 60;
        const wpm = Math.round((charsOk / 5) / mins);
        const acc = Math.round(charsOk / charsAll * 100);
        const sc = Math.max(10, Math.round(wpm * acc / 10));
        shell.setScore(sc);
        hint.textContent = `${wpm} WPM · ${acc}%`;
        setTimeout(() => shell.end(sc, acc >= 80), 600);
        return;
      }
      startRound();
    }
    function startRound() {
      progress.textContent = `${round + 1} / ${rounds}`;
      t0 = Date.now();
      paint();
      input.focus();
    }
    shell.setScore(0);
    return {
      start() { startRound(); },
      destroy() {},
    };
  },
};

/* ============ AIM TRAINER ============ */
const aimGame = {
  id: 'aim', icon: '🎯', cat: 'skill',
  name: { fr: 'Aim Trainer', en: 'Aim Trainer', ar: 'مدرب التصويب' },
  desc: { fr: 'Cliquez sur un maximum de cibles en 30 secondes.', en: 'Pop as many targets as you can in 30 seconds.', ar: 'اضغط أكبر عدد من الأهداف في 30 ثانية.' },
  help: { fr: 'Cliquez / touchez les cibles avant qu elles disparaissent', en: 'Click / tap targets before they vanish', ar: 'انقر على الأهداف قبل أن تختفي' },
  create(shell) {
    const DUR = 30;
    let hits = 0, misses = 0, timeLeft = DUR, timer, spawnTimer, over = false, cur = null;
    const arena = el('div', 'aim-arena');
    arena.style.cssText = 'position:relative;width:min(94%,560px);height:min(52vh,380px);background:var(--bg2);border:1px solid var(--border);border-radius:14px;overflow:hidden;cursor:crosshair;';
    const board = el('div', 'dom-board');
    board.appendChild(arena);
    shell.stage.insertBefore(board, shell.stage.firstChild);
    arena.addEventListener('pointerdown', e => {
      if (over || e.target !== arena) return;
      misses++;
      sfx.bad();
      updateScore();
    });
    function updateScore() { shell.setScore(Math.max(0, hits * 12 - misses * 4)); }
    function sizeFor(diff) { return { easy: 64, normal: 52, hard: 40 }[shell.diff]; }
    function spawn() {
      if (over) return;
      if (cur) { cur.remove(); }
      const s = sizeFor() + Math.random() * 18;
      const t = el('button', 'aim-target');
      t.style.cssText = `position:absolute;width:${s}px;height:${s}px;left:${Math.random() * (arena.clientWidth - s - 8) + 4}px;top:${Math.random() * (arena.clientHeight - s - 8) + 4}px;`;
      t.addEventListener('pointerdown', e => {
        e.stopPropagation();
        if (over) return;
        hits++;
        sfx.good();
        updateScore();
        t.remove();
        cur = null;
        spawn();
      });
      cur = t;
      arena.appendChild(t);
    }
    function reset() {
      hits = 0; misses = 0; timeLeft = DUR; over = false; cur = null;
      arena.innerHTML = '';
      shell.setScore(0);
      shell.timeEl.textContent = '⏱️ ' + DUR + 's';
      clearInterval(timer); clearInterval(spawnTimer);
      spawnTimer = setInterval(spawn, { easy: 1400, normal: 1100, hard: 850 }[shell.diff]);
      spawn();
      timer = setInterval(() => {
        if (shell.paused || !shell.running) return;
        timeLeft--;
        shell.timeEl.textContent = '⏱️ ' + timeLeft + 's';
        if (timeLeft <= 0) {
          over = true;
          clearInterval(timer); clearInterval(spawnTimer);
          if (cur) cur.remove();
          const sc = Math.max(0, hits * 12 - misses * 4);
          setTimeout(() => shell.end(sc, hits >= 15), 300);
        }
      }, 1000);
    }
    return {
      start() { reset(); },
      destroy() { clearInterval(timer); clearInterval(spawnTimer); },
    };
  },
};

/* ============ RHYTHM ============ */
const rhythmGame = {
  id: 'rhythm', icon: '🎵', cat: 'skill',
  name: { fr: 'Rhythm Neon', en: 'Rhythm Neon', ar: 'إيقاع النيون' },
  desc: { fr: 'Attrapez les notes au bon moment sur 4 pistes.', en: 'Catch the notes on time across 4 lanes.', ar: 'التقط النوتات في الوقت المناسب على 4 مسارات.' },
  help: { fr: 'Touches D F J K (ou touchez les pistes)', en: 'Keys D F J K (or tap the lanes)', ar: 'المفاتيح D F J K (أو المس المسارات)' },
  create(shell) {
    const W = 400, H = 480, LANES = 4, LW = W / LANES, HIT_Y = H - 70;
    const KEYS = ['d', 'f', 'j', 'k'];
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const speed = { easy: 3.2, normal: 4.2, hard: 5.4 }[shell.diff];
    let notes = [], flashes = [0, 0, 0, 0], hits = 0, misses = 0, total = 0, over = false, beat = 0;
    const COMBO_TARGET = 30;
    let combo = 0, bestCombo = 0;
    cv.addEventListener('pointerdown', e => {
      const rect = cv.getBoundingClientRect();
      const lane = Math.floor((e.clientX - rect.left) / rect.width * LANES);
      strike(lane);
    });
    shell.onKey((e, down) => {
      if (!down) return;
      const lane = KEYS.indexOf(e.key.toLowerCase());
      if (lane >= 0) strike(lane);
    });
    function strike(lane) {
      if (over) return;
      flashes[lane] = 1;
      let bestI = -1, bestDist = 1e9;
      notes.forEach((n, i) => {
        if (n.lane !== lane || n.hit) return;
        const d = Math.abs(n.y - HIT_Y);
        if (d < bestDist) { bestDist = d; bestI = i; }
      });
      if (bestI >= 0 && bestDist < 60) {
        notes[bestI].hit = true;
        hits++;
        combo++;
        bestCombo = Math.max(bestCombo, combo);
        sfx.point();
        shell.setScore(score());
      } else {
        combo = 0;
        sfx.beep(160);
      }
    }
    function score() { return hits * 100 + bestCombo * 10; }
    function update(dt) {
      if (over) { draw(); return; }
      beat += dt * speed * 0.55;
      if (beat >= 1 && total < COMBO_TARGET) {
        beat = 0;
        notes.push({ lane: Math.floor(Math.random() * LANES), y: -20, hit: false });
        total++;
      }
      notes.forEach(n => { if (!n.hit) n.y += speed * dt; });
      notes = notes.filter(n => {
        if (n.hit) return false;
        if (n.y > H + 20) { misses++; combo = 0; return false; }
        return true;
      });
      flashes = flashes.map(f => Math.max(0, f - 0.08 * dt));
      if (total >= COMBO_TARGET && notes.length === 0) {
        over = true;
        const acc = Math.round(hits / total * 100);
        setTimeout(() => shell.end(score(), acc >= 60), 400);
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg2');
      ctx.fillRect(0, 0, W, H);
      for (let i = 1; i < LANES; i++) {
        ctx.fillStyle = 'rgba(128,128,180,.15)';
        ctx.fillRect(i * LW, 0, 2, H);
      }
      ctx.fillStyle = 'rgba(148,138,255,.25)';
      ctx.fillRect(0, HIT_Y - 4, W, 8);
      for (let i = 0; i < LANES; i++) {
        if (flashes[i] > 0) {
          ctx.fillStyle = `rgba(255,140,240,${flashes[i] * 0.4})`;
          ctx.fillRect(i * LW + 3, HIT_Y - 30, LW - 6, 60);
        }
      }
      notes.forEach(n => {
        if (n.hit) return;
        ctx.fillStyle = '#ff8cf0';
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ff8cf0';
        ctx.beginPath();
        ctx.roundRect(n.lane * LW + 10, n.y - 12, LW - 20, 24, 8);
        ctx.fill();
        ctx.shadowBlur = 0;
      });
      ctx.fillStyle = 'rgba(242,244,255,.85)';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(` Combo ${combo}  ·  Best ${bestCombo}`, 14, 26);
    }
    return {
      start() { draw(); },
      destroy() {},
    };
  },
};

export const DOM_GAMES_F = [wordleGame, typingGame, aimGame, rhythmGame];
