import { sfx } from '../audio.js';

const isTouch = 'ontouchstart' in window;

function addDpadIfTouch(shell, fn) {
  if (isTouch) shell.dpad(shell.host, fn);
}

/* ============ SNAKE ============ */
const snakeGame = {
  id: 'snake', icon: '🐍', cat: 'arcade',
  name: { fr: 'Snake', en: 'Snake', ar: 'الأفعى' },
  desc: { fr: 'Dirigez le serpent, mangez les pommes et grandissez sans vous mordre.', en: 'Steer the snake, eat apples and grow without biting yourself.', ar: 'وجّه الأفعى، كُل التفاح، ونم دون أن تعض نفسك.' },
  help: { fr: 'Flèches / ZQSD / WASD · glissez ou utilisez la croix sur mobile · P = pause', en: 'Arrows / ZQSD / WASD · swipe or use the pad on mobile · P = pause', ar: 'الأسهم / WASD · اسحب أو استخدم الأزرار على الهاتف · P = إيقاف' },
  create(shell) {
    const N = 20, CS = 22, W = N * CS;
    const speeds = { easy: 7, normal: 11, hard: 16 };
    let snake, dir, nextDir, food, acc, dead, grow;
    const cv = shell.makeCanvas(W, W);
    const ctx = cv.getContext('2d');
    const theme = () => getComputedStyle(document.documentElement);
    let cols = {};
    const readCols = () => {
      const s = theme();
      cols = { bg: s.getPropertyValue('--bg2'), border: s.getPropertyValue('--accent'), accent2: s.getPropertyValue('--accent2'), good: s.getPropertyValue('--good'), text: s.getPropertyValue('--text') };
    };
    readCols();

    function reset() {
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
      dir = { x: 1, y: 0 }; nextDir = dir;
      food = placeFood();
      acc = 0; dead = false; grow = false;
      shell.setScore(0);
    }
    function placeFood() {
      let f;
      do { f = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
      while (snake.some(s => s.x === f.x && s.y === f.y));
      return f;
    }
    function tick() {
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || snake.some(s => s.x === head.x && s.y === head.y)) {
        dead = true;
        shell.end(shell.score * 10, false);
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        shell.addScore(1);
        sfx.point();
        food = placeFood();
      } else snake.pop();
    }
    function draw() {
      ctx.fillStyle = cols.bg;
      ctx.fillRect(0, 0, W, W);
      ctx.strokeStyle = cols.border + '22';
      for (let i = 1; i < N; i++) {
        ctx.beginPath(); ctx.moveTo(i * CS, 0); ctx.lineTo(i * CS, W); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * CS); ctx.lineTo(W, i * CS); ctx.stroke();
      }
      ctx.fillStyle = cols.accent2;
      ctx.shadowBlur = 12; ctx.shadowColor = cols.accent2;
      ctx.beginPath(); ctx.arc(food.x * CS + CS / 2, food.y * CS + CS / 2, CS / 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? cols.good : cols.border;
        ctx.globalAlpha = i === 0 ? 1 : Math.max(0.45, 1 - i / (snake.length + 4));
        ctx.fillRect(s.x * CS + 2, s.y * CS + 2, CS - 4, CS - 4);
      });
      ctx.globalAlpha = 1;
    }
    return {
      start() {
        reset();
        addDpadIfTouch(shell, d => setDir(d));
        shell.swipe(cv, d => setDir(d));
        shell.onKey(e => {
          const k = e.key.toLowerCase();
          if (e.key === 'ArrowUp' || k === 'z' || k === 'w') setDir('up');
          else if (e.key === 'ArrowDown' || k === 's') setDir('down');
          else if (e.key === 'ArrowLeft' || k === 'q' || k === 'a') setDir('left');
          else if (e.key === 'ArrowRight' || k === 'd') setDir('right');
        });
        shell.loop(dt => {
          if (dead) return;
          acc += dt;
          const step = 60 / speeds[shell.diff];
          while (acc >= step) { acc -= step; tick(); if (dead) break; }
          draw();
        });
        draw();
      },
      destroy() {},
    };
    function setDir(d) {
      const m = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d];
      if (m && (m.x !== -dir.x || m.y !== -dir.y)) nextDir = m;
    }
  },
};

/* ============ FLAPPY ============ */
const flappyGame = {
  id: 'flappy', icon: '🐦', cat: 'arcade',
  name: { fr: 'Flappy Bird', en: 'Flappy Bird', ar: 'الطائر الطائر' },
  desc: { fr: 'Tapez pour battre des ailes et passez entre les tuyaux sans les toucher.', en: 'Tap to flap and fly between the pipes without touching them.', ar: 'اضغط للرفرفة واعبر بين الأنابيب دون لمسها.' },
  help: { fr: 'Clic / Espace / tactile pour battre des ailes · P = pause', en: 'Click / Space / tap to flap · P = pause', ar: 'انقر / مسافة / لمس للرفرفة · P = إيقاف' },
  create(shell) {
    const W = 480, H = 600;
    const cfg = { easy: { gap: 200, speed: 2.4 }, normal: { gap: 165, speed: 3 }, hard: { gap: 135, speed: 3.6 } }[shell.diff];
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    let bird, pipes, spawnT, alive, started;
    const theme = () => getComputedStyle(document.documentElement);
    let cols = {};
    const readCols = () => {
      const s = theme();
      cols = { bg: s.getPropertyValue('--bg2'), accent: s.getPropertyValue('--accent'), accent2: s.getPropertyValue('--accent2'), good: s.getPropertyValue('--good'), text: s.getPropertyValue('--text') };
    };
    readCols();

    function flap() {
      if (!shell.running || shell.paused) return;
      if (!started) started = true;
      bird.vy = -7.2;
      sfx.bounce();
    }
    function reset() {
      bird = { x: 110, y: H / 2, vy: 0, r: 16 };
      pipes = []; spawnT = 0; alive = true; started = false;
      shell.setScore(0);
    }
    function spawn() {
      const top = 60 + Math.random() * (H - cfg.gap - 160);
      pipes.push({ x: W + 40, top, w: 62, passed: false });
    }
    function update(dt) {
      if (!started) { draw(); return; }
      bird.vy += 0.38 * dt;
      bird.y += bird.vy * dt;
      if (bird.y > H - 30 || bird.y < -20) { die(); return; }
      pipes.forEach(p => p.x -= cfg.speed * dt);
      pipes = pipes.filter(p => p.x > -80);
      spawnT += dt;
      if (spawnT > 95) { spawnT = 0; spawn(); }
      for (const p of pipes) {
        if (!p.passed && p.x + p.w < bird.x) { p.passed = true; shell.addScore(1); sfx.point(); }
        const inX = bird.x + bird.r > p.x && bird.x - bird.r < p.x + p.w;
        const hitV = bird.y - bird.r < p.top || bird.y + bird.r > p.top + cfg.gap;
        if (inX && hitV) { die(); return; }
      }
      draw();
    }
    function die() {
      alive = false;
      shell.end(shell.score, false);
    }
    function draw() {
      ctx.fillStyle = cols.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = cols.accent;
      ctx.shadowBlur = 10; ctx.shadowColor = cols.accent;
      for (const p of pipes) {
        ctx.fillRect(p.x, 0, p.w, p.top);
        ctx.fillRect(p.x, p.top + cfg.gap, p.w, H - p.top - cfg.gap);
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = cols.accent2;
      ctx.shadowBlur = 16; ctx.shadowColor = cols.accent2;
      ctx.beginPath(); ctx.arc(bird.x, bird.y, bird.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bird.x + 6, bird.y - 5, 4, 0, Math.PI * 2); ctx.fill();
    }
    return {
      start() {
        reset();
        shell.onKey(e => { if (e.key === ' ' || e.key === 'ArrowUp') flap(); });
        cv.addEventListener('pointerdown', flap);
        shell.loop(update);
        draw();
      },
      destroy() { cv.onpointerdown = null; },
    };
  },
};

/* ============ BREAKOUT ============ */
const breakoutGame = {
  id: 'breakout', icon: '🧱', cat: 'arcade',
  name: { fr: 'Breakout', en: 'Breakout', ar: 'كسر الطوب' },
  desc: { fr: 'Déplacez la raquette et détruisez toutes les briques avec la balle.', en: 'Move the paddle and destroy all the bricks with the ball.', ar: 'حرّك المضرب ودمّر كل الطوب بالكرة.' },
  help: { fr: 'Souris / touches ← → / tactile pour déplacer · Espace pour lancer', en: 'Mouse / ← → keys / touch to move · Space to launch', ar: 'الفأرة / الأسهم / اللمس للحركة · مسافة للإطلاق' },
  create(shell) {
    const W = 480, H = 600;
    const rows = { easy: 4, normal: 5, hard: 6 }[shell.diff];
    const speedMul = { easy: 0.9, normal: 1, hard: 1.15 }[shell.diff];
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    let paddle, ball, bricks, launched, lives, done;
    const cols = 8, bw = (W - 40) / cols, bh = 22;
    const theme = () => getComputedStyle(document.documentElement);
    let C = {};
    const readCols = () => {
      const s = theme();
      C = { bg: s.getPropertyValue('--bg2'), accent: s.getPropertyValue('--accent'), accent2: s.getPropertyValue('--accent2'), accent3: s.getPropertyValue('--accent3'), bad: s.getPropertyValue('--bad') };
    };
    readCols();

    function reset(full = true) {
      paddle = { x: W / 2 - 45, w: 90, h: 12, y: H - 40 };
      ball = { x: W / 2, y: H - 60, vx: 0, vy: 0, r: 8 };
      launched = false;
      if (full) {
        bricks = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ x: 20 + c * bw, y: 60 + r * (bh + 8), r, alive: true });
        lives = 3; done = false;
        shell.setScore(0);
        shell.timeEl.textContent = `❤️ ${lives}`;
      }
    }
    function launch() {
      if (launched || done) return;
      launched = true;
      const a = (-60 - Math.random() * 60) * Math.PI / 180;
      ball.vx = Math.cos(a) * 5.5 * speedMul;
      ball.vy = Math.sin(a) * 5.5 * speedMul;
      sfx.bounce();
    }
    function movePaddle(x) { paddle.x = Math.max(0, Math.min(W - paddle.w, x - paddle.w / 2)); }
    function update(dt) {
      if (done) return;
      if (!launched) { ball.x = paddle.x + paddle.w / 2; ball.y = paddle.y - ball.r - 2; }
      else {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < ball.r || ball.x > W - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x)); sfx.bounce(); }
        if (ball.y < ball.r) { ball.vy *= -1; ball.y = ball.r; sfx.bounce(); }
        if (ball.y > H + 20) {
          lives--;
          shell.timeEl.textContent = `❤️ ${Math.max(0, lives)}`;
          if (lives <= 0) { done = true; shell.end(shell.score, false); return; }
          launched = false; sfx.bad();
        }
        if (ball.vy > 0 && ball.y + ball.r > paddle.y && ball.y + ball.r < paddle.y + paddle.h + 10 &&
            ball.x > paddle.x - 6 && ball.x < paddle.x + paddle.w + 6) {
          ball.vy = -Math.abs(ball.vy);
          ball.vx += ((ball.x - (paddle.x + paddle.w / 2)) / paddle.w) * 6;
          ball.vx = Math.max(-8, Math.min(8, ball.vx));
          sfx.bounce();
        }
        for (const b of bricks) {
          if (!b.alive) continue;
          if (ball.x > b.x - ball.r && ball.x < b.x + bw + ball.r && ball.y > b.y - ball.r && ball.y < b.y + bh + ball.r) {
            b.alive = false;
            shell.addScore(10);
            sfx.brick();
            const overlapX = Math.min(ball.x - b.x, b.x + bw - ball.x);
            const overlapY = Math.min(ball.y - b.y, b.y + bh - ball.y);
            if (overlapX < overlapY) ball.vx *= -1; else ball.vy *= -1;
            break;
          }
        }
        if (bricks.every(b => !b.alive)) { done = true; shell.end(shell.score, true); return; }
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
      const colors = [C.accent2, C.accent3, C.accent, C.bad, C.accent2, C.accent3];
      bricks.forEach(b => {
        if (!b.alive) return;
        ctx.fillStyle = colors[b.r % colors.length];
        ctx.globalAlpha = 0.9;
        ctx.fillRect(b.x + 2, b.y + 2, bw - 4, bh - 4);
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = C.accent3;
      ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
      ctx.fillStyle = '#fff';
      ctx.shadowBlur = 14; ctx.shadowColor = C.accent2;
      ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    return {
      start() {
        reset();
        cv.addEventListener('pointermove', e => {
          const rect = cv.getBoundingClientRect();
          movePaddle((e.clientX - rect.left) * (W / rect.width));
        });
        cv.addEventListener('pointerdown', e => {
          const rect = cv.getBoundingClientRect();
          movePaddle((e.clientX - rect.left) * (W / rect.width));
          launch();
        });
        let leftHeld = false, rightHeld = false;
        shell.onKey((e, down) => {
          if (e.key === ' ' && down) launch();
          if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'q' || e.key.toLowerCase() === 'a') leftHeld = down;
          if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') rightHeld = down;
        });
        shell.loop(dt => {
          if (leftHeld) movePaddle(paddle.x + paddle.w / 2 - 7 * dt);
          if (rightHeld) movePaddle(paddle.x + paddle.w / 2 + 7 * dt);
          update(dt);
        });
        draw();
      },
      destroy() {},
    };
  },
};

/* ============ PONG ============ */
const pongGame = {
  id: 'pong', icon: '🏓', cat: 'arcade',
  name: { fr: 'Pong', en: 'Pong', ar: 'بونغ' },
  desc: { fr: 'Affrontez l’IA au premier à 7 points dans un duel de raquettes.', en: 'Face the AI — first to 7 points wins the paddle duel.', ar: 'واجه الذكاء الاصطناعي — أول من يصل إلى 7 نقاط يفوز.' },
  help: { fr: '↑ ↓ / souris / tactile pour déplacer la raquette', en: '↑ ↓ / mouse / touch to move the paddle', ar: '↑ ↓ / الفأرة / اللمس لتحريك المضرب' },
  create(shell) {
    const W = 640, H = 420, PH = 80, PW = 12;
    const aiSpeed = { easy: 3.2, normal: 4.4, hard: 5.8 }[shell.diff];
    const ballSpeed = { easy: 5, normal: 5.8, hard: 6.6 }[shell.diff];
    const target = 7;
    const cv = shell.makeCanvas(W, H);
    const ctx = cv.getContext('2d');
    let p1, p2, ball, scores, serving, over;
    const theme = () => getComputedStyle(document.documentElement);
    let C = {};
    const readCols = () => {
      const s = theme();
      C = { bg: s.getPropertyValue('--bg2'), accent: s.getPropertyValue('--accent'), accent2: s.getPropertyValue('--accent2'), accent3: s.getPropertyValue('--accent3') };
    };
    readCols();

    function reset() {
      p1 = { y: H / 2 - PH / 2 }; p2 = { y: H / 2 - PH / 2 };
      scores = { a: 0, b: 0 };
      over = false;
      serve(1);
      shell.setScore(0);
    }
    function serve(dirn) {
      serving = true;
      ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
      ball._dir = dirn;
      setTimeout(() => {
        if (!shell.running || shell.paused || over) return;
        ball.vx = ballSpeed * ball._dir;
        ball.vy = (Math.random() - 0.5) * 6;
        serving = false;
      }, 700);
    }
    function point(who) {
      scores[who]++;
      sfx.point();
      shell.setScore(scores.a);
      if (scores.a >= target || scores.b >= target) {
        over = true;
        shell.end(scores.a, scores.a >= target);
        return;
      }
      serve(who === 'a' ? 1 : -1);
    }
    function update(dt) {
      if (over) return;
      if (!serving) {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.y < 8 || ball.y > H - 8) { ball.vy *= -1; ball.y = Math.max(8, Math.min(H - 8, ball.y)); sfx.bounce(); }
        if (ball.vx < 0 && ball.x < 30 + PW && ball.x > 24 && ball.y > p1.y - 6 && ball.y < p1.y + PH + 6) {
          ball.vx = Math.abs(ball.vx) * 1.03;
          ball.vy += (ball.y - (p1.y + PH / 2)) * 0.08;
          sfx.bounce();
        }
        if (ball.vx > 0 && ball.x > W - 30 - PW && ball.x < W - 24 && ball.y > p2.y - 6 && ball.y < p2.y + PH + 6) {
          ball.vx = -Math.abs(ball.vx) * 1.03;
          ball.vy += (ball.y - (p2.y + PH / 2)) * 0.08;
          sfx.bounce();
        }
        if (ball.x < -20) point('b');
        if (ball.x > W + 20) point('a');
        const aim = ball.y - PH / 2 + (Math.random() - 0.5) * (shell.diff === 'easy' ? 50 : 18);
        const diff2 = aim - p2.y;
        p2.y += Math.max(-aiSpeed * dt, Math.min(aiSpeed * dt, diff2));
        p2.y = Math.max(0, Math.min(H - PH, p2.y));
      }
      draw();
    }
    function draw() {
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = C.accent + '44';
      ctx.setLineDash([8, 10]);
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.accent3;
      ctx.fillRect(24, p1.y, PW, PH);
      ctx.fillStyle = C.accent2;
      ctx.fillRect(W - 24 - PW, p2.y, PW, PH);
      ctx.fillStyle = C.accent;
      ctx.shadowBlur = 14; ctx.shadowColor = C.accent;
      ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.font = 'bold 42px ' + getComputedStyle(document.documentElement).getPropertyValue('--font-display');
      ctx.fillStyle = C.accent3 + '88';
      ctx.fillText(scores.a, W / 2 - 70, 56);
      ctx.fillStyle = C.accent2 + '88';
      ctx.fillText(scores.b, W / 2 + 45, 56);
    }
    return {
      start() {
        reset();
        let upHeld = false, downHeld = false;
        shell.onKey((e, down) => {
          if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'w') upHeld = down;
          if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') downHeld = down;
        });
        cv.addEventListener('pointermove', e => {
          const rect = cv.getBoundingClientRect();
          p1.y = Math.max(0, Math.min(H - PH, (e.clientY - rect.top) * (H / rect.height) - PH / 2));
        });
        if (isTouch) {
          shell.dpad(shell.host, d => {
            if (d === 'up') p1.y = Math.max(0, p1.y - 34);
            if (d === 'down') p1.y = Math.min(H - PH, p1.y + 34);
          });
        }
        shell.loop(dt => {
          if (upHeld) p1.y = Math.max(0, p1.y - 7 * dt);
          if (downHeld) p1.y = Math.min(H - PH, p1.y + 7 * dt);
          update(dt);
        });
        draw();
      },
      destroy() {},
    };
  },
};

export const CANVAS_GAMES = [snakeGame, flappyGame, breakoutGame, pongGame];
