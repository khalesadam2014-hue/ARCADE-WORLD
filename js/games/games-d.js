import { sfx } from '../audio.js';

function themeCols() {
  const s = getComputedStyle(document.documentElement);
  return {
    bg: s.getPropertyValue('--bg2').trim() || '#111',
    accent: s.getPropertyValue('--accent').trim() || '#7c4dff',
    accent2: s.getPropertyValue('--accent2').trim() || '#ff4dd8',
    accent3: s.getPropertyValue('--accent3').trim() || '#00e5ff',
    good: s.getPropertyValue('--good').trim() || '#0e6',
    bad: s.getPropertyValue('--bad').trim() || '#f44',
    text: s.getPropertyValue('--text').trim() || '#fff',
    warn: s.getPropertyValue('--warn').trim() || '#fc0',
  };
}

/* ============ TETRIS ============ */
const tetrisGame = {
  id: 'tetris', icon: '🟦', cat: 'logic',
  name: { fr: 'Tetris', en: 'Tetris', ar: 'تيتريس' },
  desc: { fr: 'Empilez les pièces et complétez des lignes pour marquer un maximum de points.', en: 'Stack pieces and clear lines to score as many points as possible.', ar: 'رتّب القطع وأكمل الصفوف لتحقيق أكبر عدد من النقاط.' },
  help: { fr: '← → déplacer · ↑ / espace : pivoter · ↓ accélérer', en: '← → move · ↑ / space: rotate · ↓ speed up', ar: '← → تحريك · ↑ / مسافة: تدوير · ↓ تسريع' },
  create(shell) {
    const COLS = 10, ROWS = 18, CS = 24;
    const W = COLS * CS, H = ROWS * CS;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const SHAPES = [
      { c: '#00e5ff', m: [[1, 1, 1, 1]] },
      { c: '#ffc400', m: [[1, 1], [1, 1]] },
      { c: '#7c4dff', m: [[0, 1, 0], [1, 1, 1]] },
      { c: '#00e676', m: [[0, 1, 1], [1, 1, 0]] },
      { c: '#ff5252', m: [[1, 1, 0], [0, 1, 1]] },
      { c: '#ff9f43', m: [[1, 0, 0], [1, 1, 1]] },
      { c: '#4dd0e1', m: [[0, 0, 1], [1, 1, 1]] },
    ];
    let grid, piece, nextPiece, px, py, acc, drop, over, lines;
    const speed = { easy: 520, normal: 380, hard: 240 }[shell.diff];

    function spawn() {
      piece = nextPiece || SHAPES[Math.floor(Math.random() * SHAPES.length)];
      nextPiece = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      px = Math.floor(COLS / 2) - 1; py = 0;
      if (collide(px, py, piece.m)) { over = true; shell.end(shell.score, false); }
    }
    function collide(x, y, m) {
      for (let r = 0; r < m.length; r++) for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const nx = x + c, ny = y + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && grid[ny][nx]) return true;
      }
      return false;
    }
    function lock() {
      piece.m.forEach((row, r) => row.forEach((v, c) => { if (v && py + r >= 0) grid[py + r][px + c] = piece.c; }));
      let cleared = 0;
      grid = grid.filter(row => { if (row.every(Boolean)) { cleared++; return false; } return true; });
      while (grid.length < ROWS) grid.unshift(Array(COLS).fill(null));
      if (cleared) {
        lines += cleared;
        shell.setScore(shell.score + [0, 100, 300, 500, 800][cleared]);
        sfx.good();
      } else sfx.click();
      spawn();
    }
    function rotate(m) {
      const res = m[0].map((_, i) => m.map(r => r[i]).reverse());
      return collide(px, py, res) ? m : res;
    }
    function move(dx) { if (!collide(px + dx, py, piece.m)) px += dx; }
    function update(dt) {
      if (over) return;
      acc += dt * 16.67;
      const eff = downHeld ? speed / 8 : speed;
      if (acc >= eff) {
        acc = 0;
        if (!collide(px, py + 1, piece.m)) py++;
        else lock();
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#0a0d21';
      ctx.fillRect(0, 0, W, H);
      grid.forEach((row, r) => row.forEach((c, i) => {
        if (c) { ctx.fillStyle = c; ctx.fillRect(i * CS + 1, r * CS + 1, CS - 2, CS - 2); }
      }));
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v && py + r >= 0) {
          ctx.fillStyle = piece.c;
          ctx.shadowBlur = 8; ctx.shadowColor = piece.c;
          ctx.fillRect((px + c) * CS + 1, (py + r) * CS + 1, CS - 2, CS - 2);
          ctx.shadowBlur = 0;
        }
      }));
      shell.timeEl.textContent = `📄 ${lines}`;
    }
    let downHeld = false;
    return {
      start() {
        grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
        nextPiece = null; acc = 0; over = false; lines = 0; downHeld = false;
        shell.setScore(0);
        shell.onKey((e, down) => {
          if (over) return;
          const k = e.key.toLowerCase();
          if (e.key === 'ArrowLeft' && down) move(-1);
          if (e.key === 'ArrowRight' && down) move(1);
          if ((e.key === 'ArrowUp' || e.key === ' ') && down) { piece.m = rotate(piece.m); sfx.bounce(); }
          downHeld = e.key === 'ArrowDown' && down;
        });
        if ('ontouchstart' in window) {
          shell.dpad(shell.host, d => {
            if (over) return;
            if (d === 'left') move(-1);
            if (d === 'right') move(1);
            if (d === 'down') { if (!collide(px, py + 1, piece.m)) py++; else lock(); }
            if (d === 'up') { piece.m = rotate(piece.m); sfx.bounce(); }
          });
        }
        spawn();
        shell.loop(update);
      },
      destroy() {},
    };
  },
};

/* ============ SPACE INVADERS ============ */
const invadersGame = {
  id: 'invaders', icon: '👾', cat: 'arcade',
  name: { fr: 'Space Invaders', en: 'Space Invaders', ar: 'غزاة الفضاء' },
  desc: { fr: 'Détruisez les vagues d’aliens avant qu’elles n’atteignent le sol.', en: 'Destroy the alien waves before they reach the ground.', ar: 'دمّر موجات الكائنات الفضائية قبل وصولها إلى الأرض.' },
  help: { fr: '← → déplacer · espace tirer', en: '← → move · space shoot', ar: '← → تحريك · مسافة إطلاق' },
  create(shell) {
    const W = 480, H = 560;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    const rows = { easy: 3, normal: 4, hard: 5 }[shell.diff];
    let ship, bullets, aliens, dir, speed, wave, cool, over;
    function reset() {
      ship = { x: W / 2, y: H - 40, w: 34 };
      bullets = []; cool = 0; over = false;
      wave = 1; makeWave();
      shell.setScore(0);
      shell.timeEl.textContent = `🌊 1`;
    }
    function makeWave() {
      aliens = [];
      speed = 0.5 + wave * 0.25 + ({ easy: -0.15, normal: 0, hard: 0.2 }[shell.diff]);
      for (let r = 0; r < rows; r++) for (let c = 0; c < 8; c++)
        aliens.push({ x: 50 + c * 48, y: 40 + r * 40, r, c });
      dir = 1;
    }
    function shoot() {
      if (cool > 0 || over) return;
      bullets.push({ x: ship.x, y: ship.y - 14 });
      cool = 18; sfx.bounce();
    }
    function update(dt) {
      if (over) return;
      cool -= dt;
      bullets.forEach(b => b.y -= 9 * dt);
      bullets = bullets.filter(b => b.y > -10);
      let edge = false;
      aliens.forEach(a => {
        a.x += dir * speed * dt;
        if (a.x < 16 || a.x > W - 16) edge = true;
      });
      if (edge) {
        dir *= -1;
        aliens.forEach(a => a.y += 16);
      }
      for (const a of aliens) {
        if (a.y > H - 70) { over = true; shell.end(shell.score, false); return; }
        for (const b of bullets) {
          if (Math.abs(b.x - a.x) < 16 && Math.abs(b.y - a.y) < 14) {
            a.dead = true; b.dead = true;
            shell.addScore(10);
            sfx.brick();
            break;
          }
        }
      }
      aliens = aliens.filter(a => !a.dead);
      if (!aliens.length) {
        wave++;
        shell.timeEl.textContent = `🌊 ${wave}`;
        sfx.good();
        makeWave();
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#06071a';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = 'rgba(255,255,255,.25)';
        ctx.fillRect((i * 97) % W, (i * 53) % H, 2, 2);
      }
      aliens.forEach(a => {
        ctx.fillStyle = a.r % 2 ? C.accent2 : C.accent3;
        ctx.fillRect(a.x - 12, a.y - 8, 24, 12);
        ctx.fillRect(a.x - 16, a.y - 2, 32, 5);
      });
      ctx.fillStyle = C.good;
      ctx.shadowBlur = 12; ctx.shadowColor = C.good;
      ctx.fillRect(ship.x - ship.w / 2, ship.y - 8, ship.w, 12);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      bullets.forEach(b => ctx.fillRect(b.x - 2, b.y - 8, 4, 12));
    }
    let leftHeld = false, rightHeld = false;
    return {
      start() {
        reset();
        shell.onKey((e, down) => {
          if (e.key === ' ' && down) shoot();
          if (e.key === 'ArrowLeft') leftHeld = down;
          if (e.key === 'ArrowRight') rightHeld = down;
        });
        cv.addEventListener('pointerdown', shoot);
        cv.addEventListener('pointermove', e => {
          const rect = cv.getBoundingClientRect();
          ship.x = Math.max(20, Math.min(W - 20, (e.clientX - rect.left) * (W / rect.width)));
        });
        if ('ontouchstart' in window) {
          shell.dpad(shell.host, d => {
            if (d === 'left') ship.x = Math.max(20, ship.x - 30);
            if (d === 'right') ship.x = Math.min(W - 20, ship.x + 30);
            if (d === 'up') shoot();
          });
        }
        shell.loop(dt => {
          if (leftHeld) ship.x = Math.max(20, ship.x - 6 * dt);
          if (rightHeld) ship.x = Math.min(W - 20, ship.x + 6 * dt);
          update(dt);
        });
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ ASTEROIDS ============ */
const asteroidsGame = {
  id: 'asteroids', icon: '☄️', cat: 'arcade',
  name: { fr: 'Asteroids', en: 'Asteroids', ar: 'النيازك' },
  desc: { fr: 'Pilotez votre vaisseau, éclatez les astéroïdes et évitez les collisions.', en: 'Pilot your ship, blast asteroids and avoid collisions.', ar: 'قُد سفينتك، فجّر النيازك وتجنب الاصطدام.' },
  help: { fr: '← → pivoter · ↑ propulser · espace tirer', en: '← → rotate · ↑ thrust · space shoot', ar: '← → تدوير · ↑ دفع · مسافة إطلاق' },
  create(shell) {
    const W = 520, H = 520;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    let ship, bullets, rocks, cool, over, lives;
    function spawnRock(x, y, size) {
      const a = Math.random() * Math.PI * 2;
      const sp = (size === 3 ? 0.6 : size === 2 ? 1 : 1.6) * (0.8 + Math.random() * 0.6);
      rocks.push({ x, y, size, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.05 });
    }
    function reset() {
      ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
      bullets = []; rocks = []; cool = 0; over = false; lives = 3;
      shell.setScore(0);
      shell.timeEl.textContent = '❤️ 3';
      for (let i = 0; i < 4; i++) {
        let x, y;
        do { x = Math.random() * W; y = Math.random() * H; } while (Math.hypot(x - W / 2, y - H / 2) < 120);
        spawnRock(x, y, 3);
      }
    }
    function wrap(o) {
      if (o.x < 0) o.x += W; if (o.x > W) o.x -= W;
      if (o.y < 0) o.y += H; if (o.y > H) o.y -= H;
    }
    function shoot() {
      if (cool > 0 || over) return;
      bullets.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: Math.cos(ship.a) * 8, vy: Math.sin(ship.a) * 8, life: 55 });
      cool = 10; sfx.bounce();
    }
    function die() {
      lives--;
      shell.timeEl.textContent = `❤️ ${Math.max(0, lives)}`;
      sfx.bad();
      if (lives <= 0) { over = true; shell.end(shell.score, false); return; }
      ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0 };
    }
    function update(dt) {
      if (over) return;
      cool -= dt;
      if (leftHeld) ship.a -= 0.08 * dt;
      if (rightHeld) ship.a += 0.08 * dt;
      if (upHeld) {
        ship.vx += Math.cos(ship.a) * 0.12 * dt;
        ship.vy += Math.sin(ship.a) * 0.12 * dt;
      }
      ship.vx *= 0.99; ship.vy *= 0.99;
      ship.x += ship.vx * dt; ship.y += ship.vy * dt;
      wrap(ship);
      bullets.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; wrap(b); });
      bullets = bullets.filter(b => b.life > 0);
      rocks.forEach(r => { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r); });
      for (const b of bullets) {
        for (const r of rocks) {
          if (!r.dead && Math.hypot(b.x - r.x, b.y - r.y) < r.size * 9) {
            r.dead = true; b.dead = true;
            shell.addScore(r.size * 10);
            sfx.brick();
            if (r.size > 1) { spawnRock(r.x, r.y, r.size - 1); spawnRock(r.x, r.y, r.size - 1); }
            break;
          }
        }
      }
      rocks = rocks.filter(r => !r.dead);
      for (const r of rocks) {
        if (Math.hypot(ship.x - r.x, ship.y - r.y) < r.size * 9 + 8) { die(); break; }
      }
      if (!over && !rocks.length) {
        for (let i = 0; i < 4; i++) spawnRock(Math.random() * W, Math.random() * H, 3);
        sfx.good();
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#05060f';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(255,255,255,.3)';
        ctx.fillRect((i * 71) % W, (i * 37) % H, 2, 2);
      }
      ctx.strokeStyle = C.text;
      ctx.lineWidth = 2;
      rocks.forEach(r => {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot);
        ctx.strokeStyle = r.size === 3 ? C.accent : r.size === 2 ? C.accent2 : C.warn;
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const ang = i / 7 * Math.PI * 2, rad = r.size * 9 * (0.75 + (i % 3) * 0.12);
          ctx[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath(); ctx.stroke();
        ctx.restore();
      });
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a);
      ctx.strokeStyle = C.good;
      ctx.shadowBlur = 10; ctx.shadowColor = C.good;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-10, 8); ctx.lineTo(-5, 0); ctx.lineTo(-10, -8);
      ctx.closePath(); ctx.stroke(); ctx.restore();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      bullets.forEach(b => ctx.fillRect(b.x - 2, b.y - 2, 4, 4));
    }
    let leftHeld = false, rightHeld = false, upHeld = false;
    return {
      start() {
        reset();
        shell.onKey((e, down) => {
          if (e.key === ' ' && down) shoot();
          if (e.key === 'ArrowLeft') leftHeld = down;
          if (e.key === 'ArrowRight') rightHeld = down;
          if (e.key === 'ArrowUp') upHeld = down;
        });
        if ('ontouchstart' in window) {
          shell.dpad(shell.host, d => {
            if (d === 'left') ship.a -= 0.25;
            if (d === 'right') ship.a += 0.25;
            if (d === 'up') { ship.vx += Math.cos(ship.a) * 1.2; ship.vy += Math.sin(ship.a) * 1.2; }
            if (d === 'down') shoot();
          });
        }
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ JUMPER (doodle) ============ */
const jumperGame = {
  id: 'jumper', icon: '🦘', cat: 'arcade',
  name: { fr: 'Jumper', en: 'Jumper', ar: 'القافز' },
  desc: { fr: 'Sautez de plateforme en plateforme et montez le plus haut possible.', en: 'Hop from platform to platform and climb as high as you can.', ar: 'اقفز من منصة إلى أخرى وارتفع لأقصى حد.' },
  help: { fr: '← → se déplacer · rebond automatique sur les plateformes', en: '← → move · auto-bounce on platforms', ar: '← → تحريك · ارتداد تلقائي على المنصات' },
  create(shell) {
    const W = 420, H = 600;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    let p, plats, cam, best, over;
    function reset() {
      p = { x: W / 2, y: H - 120, vx: 0, vy: -10, r: 14 };
      plats = [{ x: W / 2 - 45, y: H - 60, w: 90, type: 'n' }];
      cam = 0; best = 0; over = false;
      for (let y = H - 140; y > -3000; y -= 62 + Math.random() * 30) {
        plats.push({ x: Math.random() * (W - 90), y, w: 70 + Math.random() * 30, type: Math.random() < 0.12 ? 'm' : 'n' });
      }
      shell.setScore(0);
    }
    function update(dt) {
      if (over) return;
      if (leftHeld) p.vx = -5.5;
      else if (rightHeld) p.vx = 5.5;
      else p.vx *= 0.92;
      p.x += p.vx * dt;
      if (p.x < -p.r) p.x = W + p.r;
      if (p.x > W + p.r) p.x = -p.r;
      p.vy += 0.34 * dt;
      p.y += p.vy * dt;
      if (p.vy > 0) {
        for (const pl of plats) {
          if (p.x > pl.x - p.r && p.x < pl.x + pl.w + p.r && p.y + p.r > pl.y && p.y + p.r < pl.y + 18 + p.vy) {
            p.vy = pl.type === 'm' ? -14 : -11;
            sfx.bounce();
            break;
          }
        }
      }
      if (p.y < cam + H * 0.4) {
        const d = cam + H * 0.4 - p.y;
        cam -= d;
        const h = Math.floor(-cam / 10);
        if (h > best) { best = h; shell.setScore(h); }
      }
      if (p.y - cam > H + 40) { over = true; shell.end(shell.score, false); return; }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#070b23';
      ctx.fillRect(0, 0, W, H);
      plats.forEach(pl => {
        const y = pl.y - cam;
        if (y < -20 || y > H + 20) return;
        ctx.fillStyle = pl.type === 'm' ? C.accent2 : C.accent3;
        ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(pl.x, y, pl.w, 10);
        ctx.shadowBlur = 0;
      });
      ctx.fillStyle = C.good;
      ctx.shadowBlur = 14; ctx.shadowColor = C.good;
      ctx.beginPath(); ctx.arc(p.x, p.y - cam, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x + 5, p.y - cam - 5, 4, 0, Math.PI * 2); ctx.fill();
    }
    let leftHeld = false, rightHeld = false;
    return {
      start() {
        reset();
        shell.onKey((e, down) => {
          if (e.key === 'ArrowLeft') leftHeld = down;
          if (e.key === 'ArrowRight') rightHeld = down;
        });
        cv.addEventListener('pointermove', e => {
          const rect = cv.getBoundingClientRect();
          p.vx = ((e.clientX - rect.left) * (W / rect.width) - p.x) * 0.08;
        });
        if ('ontouchstart' in window) {
          shell.dpad(shell.host, d => {
            if (d === 'left') p.vx = -5.5;
            if (d === 'right') p.vx = 5.5;
          });
        }
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ ROAD CROSSER (frogger) ============ */
const crosserGame = {
  id: 'crosser', icon: '🐸', cat: 'arcade',
  name: { fr: 'Road Crosser', en: 'Road Crosser', ar: 'عابر الطريق' },
  desc: { fr: 'Traversez la route en évitant le trafic, puis remontez le fleuve sur les rondins.', en: 'Cross the road dodging traffic, then hop across the river on logs.', ar: 'اعبر الطريق متجنبًا السيارات ثم اعبر النهر على الجذوع.' },
  help: { fr: 'Flèches / croix directionnelle pour se déplacer', en: 'Arrows / directional pad to move', ar: 'الأسهم / أزرار الاتجاه للحركة' },
  create(shell) {
    const CS = 40, COLS = 11, ROWS = 13;
    const W = COLS * CS, H = ROWS * CS;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    const lanes = [];
    for (let r = 1; r < ROWS - 1; r++) {
      const isRiver = r < 6;
      lanes.push({
        r, isRiver,
        speed: (1.2 + Math.random() * 1.4) * (Math.random() < 0.5 ? 1 : -1),
        items: [],
      });
      const n = isRiver ? 3 : 3;
      for (let i = 0; i < n; i++) lanes[lanes.length - 1].items.push({ x: i * (W / n) + Math.random() * 60, w: isRiver ? 90 : 56 });
    }
    let frog, goalRow, over, lives;
    function reset(full = true) {
      frog = { c: Math.floor(COLS / 2), r: ROWS - 1 };
      goalRow = 0;
      if (full) { over = false; lives = 3; shell.setScore(0); shell.timeEl.textContent = '❤️ 3'; }
    }
    function moveFrog(dr, dc) {
      if (over) return;
      frog.c = Math.max(0, Math.min(COLS - 1, frog.c + dc));
      frog.r = Math.max(0, Math.min(ROWS - 1, frog.r + dr));
      sfx.bounce();
      if (frog.r === 1) {
        shell.addScore(50);
        sfx.good();
        reset(false);
      }
    }
    function update(dt) {
      if (over) return;
      const lane = lanes.find(l => l.r === frog.r);
      if (lane) {
        if (lane.isRiver) {
          const item = lane.items.find(it => {
            const fx = frog.c * CS + CS / 2;
            return fx > it.x - 6 && fx < it.x + it.w + 6;
          });
          if (item) {
            frog.fx = (frog.fx === undefined ? frog.c * CS : frog.fx) + lane.speed * dt * 1.2;
            frog.c = Math.round(frog.fx / CS - 0.5);
            if (frog.fx < -CS || frog.fx > W) { lose(); }
          } else lose();
        } else {
          frog.fx = undefined;
          const fx = frog.c * CS + CS / 2;
          for (const it of lane.items) {
            if (fx > it.x && fx < it.x + it.w) { lose(); return; }
          }
        }
      } else frog.fx = undefined;
      lanes.forEach(l => {
        l.items.forEach(it => {
          it.x += l.speed * dt * 1.2;
          if (it.x > W + 40) it.x = -it.w - 30;
          if (it.x < -it.w - 40) it.x = W + 30;
        });
      });
      draw();
    }
    function lose() {
      lives--;
      shell.timeEl.textContent = `❤️ ${Math.max(0, lives)}`;
      sfx.bad();
      if (lives <= 0) { over = true; shell.end(shell.score, false); return; }
      reset(false);
    }
    function draw() {
      ctx.fillStyle = '#0b2417';
      ctx.fillRect(0, 0, W, CS);
      ctx.fillStyle = '#1d1230';
      ctx.fillRect(0, CS, W, 5 * CS);
      ctx.fillStyle = '#101c3a';
      ctx.fillRect(0, 6 * CS, W, 6 * CS);
      ctx.fillStyle = '#0b2417';
      ctx.fillRect(0, (ROWS - 1) * CS, W, CS);
      lanes.forEach(l => {
        const y = l.r * CS;
        l.items.forEach(it => {
          if (l.isRiver) {
            ctx.fillStyle = '#8d6e63';
            ctx.fillRect(it.x, y + 6, it.w, CS - 12);
          } else {
            ctx.fillStyle = it.w > 70 ? C.bad : C.warn;
            ctx.fillRect(it.x, y + 8, it.w, CS - 16);
            ctx.fillStyle = '#fff8';
            ctx.fillRect(it.x + 8, y + 10, 10, 6);
          }
        });
      });
      const fx = frog.fx !== undefined ? frog.fx : frog.c * CS;
      ctx.fillStyle = C.good;
      ctx.shadowBlur = 10; ctx.shadowColor = C.good;
      ctx.beginPath(); ctx.arc(fx + CS / 2, frog.r * CS + CS / 2, 13, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    return {
      start() {
        reset();
        shell.onKey(e => {
          if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.key.toLowerCase() === 'z') moveFrog(-1, 0);
          if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') moveFrog(1, 0);
          if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 'q') moveFrog(0, -1);
          if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') moveFrog(0, 1);
        });
        if ('ontouchstart' in window) shell.dpad(shell.host, d => {
          if (d === 'up') moveFrog(-1, 0);
          if (d === 'down') moveFrog(1, 0);
          if (d === 'left') moveFrog(0, -1);
          if (d === 'right') moveFrog(0, 1);
        });
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ RACER ============ */
const racerGame = {
  id: 'racer', icon: '🏎️', cat: 'arcade',
  name: { fr: 'Racer', en: 'Racer', ar: 'السباق' },
  desc: { fr: 'Slalomez entre les voitures à pleine vitesse sur 3 voies.', en: 'Slalom between cars at full speed on 3 lanes.', ar: 'تلوّح بين السيارات بسرعة على 3 مسارات.' },
  help: { fr: '← → changer de voie', en: '← → change lane', ar: '← → تغيير المسار' },
  create(shell) {
    const W = 360, H = 560;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    const laneX = i => 60 + i * 90;
    let car, lane, cars, dist, speed, over, spawnT;
    function reset() {
      car = { y: H - 90, x: laneX(1) };
      lane = 1; cars = []; dist = 0; speed = { easy: 4, normal: 5, hard: 6.2 }[shell.diff];
      over = false; spawnT = 0;
      shell.setScore(0);
    }
    function update(dt) {
      if (over) return;
      dist += speed * dt * 0.1;
      shell.setScore(Math.floor(dist));
      speed += 0.002 * dt;
      car.x += (laneX(lane) - car.x) * 0.2 * dt;
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = Math.max(22, 55 - dist / 40);
        const l = Math.floor(Math.random() * 3);
        cars.push({ lane: l, y: -80, x: laneX(l) });
      }
      cars.forEach(c => c.y += speed * dt);
      cars = cars.filter(c => c.y < H + 90);
      for (const c of cars) {
        if (c.lane === lane && Math.abs(c.y - car.y) < 62) {
          over = true;
          sfx.bad();
          shell.end(Math.floor(dist), false);
          return;
        }
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#101020';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1c1c34';
      ctx.fillRect(30, 0, W - 60, H);
      ctx.fillStyle = '#ffffff33';
      for (let l = 1; l < 3; l++) {
        for (let y = -((dist * 4) % 60); y < H; y += 60) ctx.fillRect(60 + l * 90 - 3, y, 6, 30);
      }
      ctx.fillStyle = C.bad;
      cars.forEach(c => {
        ctx.fillRect(c.x - 24, c.y - 34, 48, 68);
        ctx.fillStyle = '#0006';
        ctx.fillRect(c.x - 18, c.y - 22, 36, 18);
        ctx.fillStyle = C.bad;
      });
      ctx.fillStyle = C.good;
      ctx.shadowBlur = 14; ctx.shadowColor = C.good;
      ctx.fillRect(car.x - 24, car.y - 34, 48, 68);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#9fe8ff';
      ctx.fillRect(car.x - 17, car.y - 20, 34, 16);
    }
    return {
      start() {
        reset();
        shell.onKey(e => {
          if (e.key === 'ArrowLeft' && lane > 0) { lane--; sfx.bounce(); }
          if (e.key === 'ArrowRight' && lane < 2) { lane++; sfx.bounce(); }
        });
        cv.addEventListener('pointerdown', e => {
          const rect = cv.getBoundingClientRect();
          const x = (e.clientX - rect.left) * (W / rect.width);
          if (x < W / 2 && lane > 0) lane--;
          if (x >= W / 2 && lane < 2) lane++;
        });
        if ('ontouchstart' in window) shell.dpad(shell.host, d => {
          if (d === 'left' && lane > 0) lane--;
          if (d === 'right' && lane < 2) lane++;
        });
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ CANNON ============ */
const cannonGame = {
  id: 'cannon', icon: '🎯', cat: 'reflex',
  name: { fr: 'Cannon', en: 'Cannon', ar: 'المدفع' },
  desc: { fr: '10 boulets, un objectif mobile : ajustez l’angle et la puissance pour viser juste.', en: '10 cannonballs, one moving target: tune angle and power to hit it.', ar: '10 قذائف وهدف متحرك: اضبط الزاوية والقوة للإصابة.' },
  help: { fr: '↑ ↓ régler l’angle · maintenir espace pour la puissance, relâcher pour tirer', en: '↑ ↓ set angle · hold space for power, release to fire', ar: '↑ ↓ ضبط الزاوية · اضغط مسافة للقوة وأفلت للإطلاق' },
  create(shell) {
    const W = 560, H = 420;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    const maxShots = 10;
    let angle, power, charging, target, shots, hits, ball, over;
    function reset() {
      angle = 45; power = 0; charging = false; shots = 0; hits = 0; ball = null; over = false;
      newTarget();
      shell.setScore(0);
      shell.timeEl.textContent = `🎯 0/${maxShots}`;
    }
    function newTarget() {
      target = { x: 380 + Math.random() * 140, y: 60 + Math.random() * 200, vy: (Math.random() - 0.5) * 2.4 * ({ easy: 0.7, normal: 1, hard: 1.5 }[shell.diff]), r: 22 };
    }
    function update(dt) {
      if (over) return;
      target.y += target.vy * dt;
      if (target.y < 30 || target.y > H - 60) target.vy *= -1;
      if (charging) {
        power = (power + 2.2 * dt) % 100;
      }
      if (ball) {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        ball.vy += 0.18 * dt;
        if (Math.hypot(ball.x - target.x, ball.y - target.y) < target.r + 8) {
          hits++;
          shell.setScore(hits * 100 + Math.round(100 - power * 0.5));
          shell.timeEl.textContent = `🎯 ${hits}/${maxShots}`;
          sfx.good();
          ball = null;
          nextShot();
        } else if (ball.x > W || ball.y > H || ball.x < -20) {
          ball = null;
          nextShot();
        }
      }
      draw();
    }
    function nextShot() {
      shots++;
      if (shots >= maxShots) {
        over = true;
        setTimeout(() => shell.end(shell.score, hits >= 6), 400);
        return;
      }
      newTarget();
    }
    function draw() {
      ctx.fillStyle = '#0a1030';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#123';
      ctx.fillRect(0, H - 30, W, 30);
      ctx.fillStyle = C.accent2;
      ctx.shadowBlur = 16; ctx.shadowColor = C.accent2;
      ctx.beginPath(); ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(target.x, target.y, target.r / 2.4, 0, Math.PI * 2); ctx.fill();
      const bx = 50, by = H - 40;
      ctx.strokeStyle = C.text;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(-angle * Math.PI / 180) * 46, by + Math.sin(-angle * Math.PI / 180) * 46);
      ctx.stroke();
      if (ball) {
        ctx.fillStyle = C.warn;
        ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2); ctx.fill();
      }
      if (charging) {
        ctx.fillStyle = '#0008';
        ctx.fillRect(20, 20, 140, 18);
        ctx.fillStyle = C.good;
        ctx.fillRect(22, 22, 136 * power / 100, 14);
      }
      ctx.fillStyle = C.text;
      ctx.font = '14px sans-serif';
      ctx.fillText(`${Math.round(angle)}°`, 36, H - 50);
    }
    return {
      start() {
        reset();
        let upHeld = false, downHeld = false;
        shell.onKey((e, down) => {
          if (e.key === 'ArrowUp') upHeld = down;
          if (e.key === 'ArrowDown') downHeld = down;
          if (e.key === ' ') {
            if (down && !ball && !charging) { charging = true; power = 0; }
            if (!down && charging && !ball) {
              charging = false;
              const rad = -angle * Math.PI / 180;
              ball = { x: 60 + Math.cos(rad) * 46, y: H - 40 + Math.sin(rad) * 46, vx: -Math.cos(rad) * (4 + power / 9), vy: Math.sin(rad) * (4 + power / 9) };
              sfx.bounce();
            }
          }
        });
        cv.addEventListener('pointerdown', () => { if (!ball && !charging) { charging = true; power = 0; } });
        cv.addEventListener('pointerup', () => {
          if (charging && !ball) {
            charging = false;
            const rad = -angle * Math.PI / 180;
            ball = { x: 60 + Math.cos(rad) * 46, y: H - 40 + Math.sin(rad) * 46, vx: -Math.cos(rad) * (4 + power / 9), vy: Math.sin(rad) * (4 + power / 9) };
            sfx.bounce();
          }
        });
        if ('ontouchstart' in window) shell.dpad(shell.host, d => {
          if (d === 'up') angle = Math.min(85, angle + 5);
          if (d === 'down') angle = Math.max(5, angle - 5);
        });
        shell.loop(dt => {
          if (upHeld) angle = Math.min(85, angle + 1.2 * dt);
          if (downHeld) angle = Math.max(5, angle - 1.2 * dt);
          update(dt);
        });
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ BASKET SHOT ============ */
const basketGame = {
  id: 'basket', icon: '🏀', cat: 'reflex',
  name: { fr: 'Basket Shot', en: 'Basket Shot', ar: 'رمي السلة' },
  desc: { fr: 'Arrêtez la jauge de puissance au bon moment pour marquer des paniers.', en: 'Stop the power meter at the right moment to score baskets.', ar: 'أوقف مقياس القوة في اللحظة المناسبة لتسجيل السلات.' },
  help: { fr: 'Espace / clic pour tirer · le panneau bouge à chaque panier', en: 'Space / click to shoot · the hoop moves after each basket', ar: 'مسافة / نقرة للتسديد · يتحرك الحلقة بعد كل سلة' },
  create(shell) {
    const W = 480, H = 480;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    let meter, mdir, ball, hoop, balls, shots, hits, over;
    function newHoop() {
      hoop = { x: 240 + (Math.random() - 0.5) * 260, y: 90 + Math.random() * 80 };
    }
    function reset() {
      meter = 0; mdir = 1; ball = null; balls = 0; hits = 0; over = false;
      newHoop();
      shell.setScore(0);
      shell.timeEl.textContent = '🏀 0/10';
    }
    function shoot() {
      if (ball || over) return;
      ball = { x: 80, y: H - 60, vx: 4.2 + meter * 0.07, vy: -7.4 - meter * 0.045 };
      sfx.bounce();
    }
    function update(dt) {
      if (over) return;
      if (!ball) {
        meter += mdir * 2.6 * dt;
        if (meter > 100) { meter = 100; mdir = -1; }
        if (meter < 0) { meter = 0; mdir = 1; }
      } else {
        ball.vy += 0.24 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x > hoop.x - 34 && ball.x < hoop.x + 10 && ball.y > hoop.y && ball.y < hoop.y + 14 && ball.vy > 0) {
          hits++;
          shell.setScore(hits * 100);
          shell.timeEl.textContent = `🏀 ${hits}/10`;
          sfx.good();
          ball = null;
          balls++;
          if (balls >= 10) { over = true; setTimeout(() => shell.end(shell.score, hits >= 6), 400); return; }
          newHoop();
        } else if (ball.y > H + 30 || ball.x > W + 30) {
          ball = null;
          balls++;
          sfx.bad();
          if (balls >= 10) { over = true; setTimeout(() => shell.end(shell.score, false), 400); }
        }
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#150a1e';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#ffffff18';
      ctx.beginPath(); ctx.arc(150, H - 60, 46, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#333';
      ctx.fillRect(hoop.x + 10, hoop.y - 60, 8, 60);
      ctx.fillStyle = C.warn;
      ctx.fillRect(hoop.x - 36, hoop.y, 52, 8);
      ctx.strokeStyle = C.accent2;
      ctx.beginPath(); ctx.arc(hoop.x - 10, hoop.y + 26, 24, 0, Math.PI); ctx.stroke();
      ctx.fillStyle = '#0008';
      ctx.fillRect(40, H - 120, 80, 16);
      ctx.fillStyle = meter > 70 ? C.good : meter > 40 ? C.warn : C.bad;
      ctx.fillRect(42, H - 118, 76 * meter / 100, 12);
      if (ball) {
        ctx.fillStyle = '#ff7b29';
        ctx.shadowBlur = 12; ctx.shadowColor = '#ff7b29';
        ctx.beginPath(); ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#ff7b29';
        ctx.beginPath(); ctx.arc(80, H - 60, 11, 0, Math.PI * 2); ctx.fill();
      }
    }
    return {
      start() {
        reset();
        shell.onKey((e, down) => { if (e.key === ' ' && down) shoot(); });
        cv.addEventListener('pointerdown', shoot);
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ STACKER ============ */
const stackerGame = {
  id: 'stacker', icon: '🏗️', cat: 'reflex',
  name: { fr: 'Stacker', en: 'Stacker', ar: 'البنّاء' },
  desc: { fr: 'Empilez les blocs le plus haut possible, chaque débord rétrécit la plateforme.', en: 'Stack blocks as high as you can — every overhang shrinks the platform.', ar: 'ابنِ أعلى برج ممكن — كل تجاوز يقلّص المنصة.' },
  help: { fr: 'Espace / clic pour poser le bloc', en: 'Space / click to drop the block', ar: 'مسافة / نقرة لوضع البلوك' },
  create(shell) {
    const W = 420, H = 560;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    const BH = 26;
    let tower, cur, dirv, speed, over, cam;
    function reset() {
      tower = [{ x: W / 2 - 70, w: 140 }];
      cur = { x: 0, w: 140 };
      dirv = 1;
      speed = { easy: 4.4, normal: 5.6, hard: 7 }[shell.diff];
      over = false; cam = 0;
      shell.setScore(0);
    }
    function drop() {
      if (over) return;
      const top = tower[tower.length - 1];
      const l = Math.max(cur.x, top.x);
      const r = Math.min(cur.x + cur.w, top.x + top.w);
      if (r - l <= 4) {
        over = true;
        sfx.bad();
        shell.end(shell.score, false);
        return;
      }
      cur.x = l; cur.w = r - l;
      tower.push({ ...cur });
      shell.addScore(10 + (cur.w >= top.w ? 15 : 0));
      sfx.bounce();
      cur = { x: dirv > 0 ? 0 : W - cur.w, w: cur.w };
      dirv *= -1;
    }
    function update(dt) {
      if (over) return;
      cur.x += dirv * speed * dt;
      if (cur.x < 0) { cur.x = 0; dirv = 1; }
      if (cur.x + cur.w > W) { cur.x = W - cur.w; dirv = -1; }
      cam = Math.max(0, tower.length * BH - H + 160);
      draw();
    }
    function draw() {
      ctx.fillStyle = '#0d0d26';
      ctx.fillRect(0, 0, W, H);
      const yOff = H - 40 - tower.length * BH + cam;
      tower.forEach((t, i) => {
        const y = H - 40 - (tower.length - i) * BH + cam;
        if (y < -BH || y > H) return;
        const hue = (i * 14) % 360;
        ctx.fillStyle = `hsl(${hue},80%,60%)`;
        ctx.shadowBlur = 8; ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(t.x, y, t.w, BH - 3);
        ctx.shadowBlur = 0;
      });
      const cy = H - 40 - (tower.length + 1) * BH + cam;
      ctx.fillStyle = C.accent3;
      ctx.shadowBlur = 14; ctx.shadowColor = C.accent3;
      ctx.fillRect(cur.x, cy, cur.w, BH - 3);
      ctx.shadowBlur = 0;
    }
    return {
      start() {
        reset();
        shell.onKey((e, down) => { if (e.key === ' ' && down) drop(); });
        cv.addEventListener('pointerdown', drop);
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ DODGE ============ */
const dodgeGame = {
  id: 'dodge', icon: '🌀', cat: 'reflex',
  name: { fr: 'Dodge', en: 'Dodge', ar: 'المراوغة' },
  desc: { fr: 'Esquivez la pluie de météorites le plus longtemps possible.', en: 'Dodge the meteor shower for as long as you can.', ar: 'تفادَ وابل النيازك لأطول فترة ممكنة.' },
  help: { fr: '← → / souris pour se déplacer', en: '← → / mouse to move', ar: '← → / الفأرة للحركة' },
  create(shell) {
    const W = 480, H = 560;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    const C = themeCols();
    let p, rocks, t, over, spawnT;
    function reset() {
      p = { x: W / 2, y: H - 50 };
      rocks = []; t = 0; over = false; spawnT = 0;
      shell.setScore(0);
    }
    function update(dt) {
      if (over) return;
      t += dt;
      shell.setScore(Math.floor(t));
      spawnT -= dt;
      const rate = Math.max(8, 34 - t / 12);
      if (spawnT <= 0) {
        spawnT = rate;
        rocks.push({ x: Math.random() * (W - 30) + 15, y: -20, vy: 2 + Math.random() * 2 + t / 400, r: 9 + Math.random() * 12 });
      }
      rocks.forEach(r => r.y += r.vy * dt);
      rocks = rocks.filter(r => r.y < H + 30);
      for (const r of rocks) {
        if (Math.hypot(p.x - r.x, p.y - r.y) < r.r + 12) {
          over = true;
          sfx.bad();
          shell.end(Math.floor(t), false);
          return;
        }
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = '#07071c';
      ctx.fillRect(0, 0, W, H);
      rocks.forEach(r => {
        ctx.fillStyle = C.accent2;
        ctx.shadowBlur = 10; ctx.shadowColor = C.accent2;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      });
      ctx.fillStyle = C.good;
      ctx.shadowBlur = 16; ctx.shadowColor = C.good;
      ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#07071c';
      ctx.beginPath(); ctx.arc(p.x + 4, p.y - 3, 5, 0, Math.PI * 2); ctx.fill();
    }
    let leftHeld = false, rightHeld = false;
    return {
      start() {
        reset();
        shell.onKey((e, down) => {
          if (e.key === 'ArrowLeft') leftHeld = down;
          if (e.key === 'ArrowRight') rightHeld = down;
        });
        cv.addEventListener('pointermove', e => {
          const rect = cv.getBoundingClientRect();
          p.x = Math.max(14, Math.min(W - 14, (e.clientX - rect.left) * (W / rect.width)));
        });
        if ('ontouchstart' in window) shell.dpad(shell.host, d => {
          if (d === 'left') p.x = Math.max(14, p.x - 28);
          if (d === 'right') p.x = Math.min(W - 14, p.x + 28);
        });
        shell.loop(update);
        draw();
      },
      destroy() {},
    };
  },
};

export const CANVAS_GAMES_D = [tetrisGame, invadersGame, asteroidsGame, jumperGame, crosserGame, racerGame, cannonGame, basketGame, stackerGame, dodgeGame];
