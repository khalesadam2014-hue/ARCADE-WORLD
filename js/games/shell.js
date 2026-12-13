import { t, tv } from '../i18n.js';
import { el, toast } from '../ui.js';
import { sfx } from '../audio.js';
import { settings } from '../settings.js';
import { getBest, setBest, recordGame } from '../profile.js';

export class GameShell {
  constructor(game, host, onBack) {
    this.game = game;
    this.host = host;
    this.onBack = onBack;
    this.controller = null;
    this.running = false;
    this.paused = false;
    this.score = 0;
    this.keyHandler = null;
    this.raf = null;
    this.diff = settings.defaultDiff;
    this.render();
    this.bindKeys();
  }

  render() {
    this.host.innerHTML = '';
    const shell = el('div', 'game-shell view');

    const head = el('div', 'card game-head');
    head.innerHTML = `<span class="art">${this.game.icon}</span><h2>${tv(this.game.name)}</h2>`;
    const ctrls = el('div', 'ctrls');
    this.diffSel = el('select', '');
    this.diffSel.innerHTML = `
      <option value="easy">${t('diff.easy')}</option>
      <option value="normal">${t('diff.normal')}</option>
      <option value="hard">${t('diff.hard')}</option>`;
    this.diffSel.value = this.diff;
    this.diffSel.addEventListener('change', () => { this.diff = this.diffSel.value; this.restart(); });
    this.playBtn = el('button', 'btn', t('game.play'));
    this.pauseBtn = el('button', 'btn ghost', t('game.pause'));
    this.restartBtn = el('button', 'btn ghost', t('game.restart'));
    const backBtn = el('button', 'btn ghost', t('game.back'));
    this.playBtn.addEventListener('click', () => this.start());
    this.pauseBtn.addEventListener('click', () => this.togglePause());
    this.restartBtn.addEventListener('click', () => { sfx.click(); this.restart(); });
    backBtn.addEventListener('click', () => { sfx.click(); this.destroy(); this.onBack(); });
    this.pauseBtn.disabled = true;
    ctrls.append(this.diffSel, this.playBtn, this.pauseBtn, this.restartBtn, backBtn);
    head.appendChild(ctrls);

    const scoreBar = el('div', 'card score-bar');
    this.scoreEl = el('span', 'sc', `${t('game.score')}: 0`);
    this.bestEl = el('span', 'bs', `${t('game.best')}: ${getBest(this.game.id)}`);
    this.timeEl = el('span', '', '');
    scoreBar.append(this.scoreEl, this.bestEl, this.timeEl);

    this.stage = el('div', 'stage');
    this.startOverlay = this.makeOverlay(t('game.startHint'), tv(this.game.desc), t('game.play'), () => this.start(), '');
    this.pauseOverlay = this.makeOverlay(t('game.paused'), '', t('game.resume'), () => this.togglePause(), '');
    this.endOverlay = this.makeOverlay('', '', t('game.restart'), () => this.restart(), 'hidden');
    this.stage.append(this.startOverlay, this.pauseOverlay, this.endOverlay);

    this.helpLine = el('p', 'help-line', tv(this.game.help) || '');

    shell.append(head, scoreBar, this.stage, this.helpLine);
    this.host.appendChild(shell);
  }

  makeOverlay(title, text, btnLabel, cb, extraCls = '') {
    const ov = el('div', 'overlay' + (extraCls ? ' ' + extraCls : ''));
    this._ovTitle = el('h3', '', title);
    const p = el('p', '', text);
    const btn = el('button', 'btn', btnLabel);
    btn.addEventListener('click', () => { sfx.click(); cb(); });
    const row = el('div', 'row');
    row.appendChild(btn);
    ov.append(this._ovTitle, p, row);
    ov._title = this._ovTitle;
    ov._text = p;
    ov._btn = btn;
    ov._row = row;
    return ov;
  }

  showOverlay(ov) { ov.classList.remove('hidden'); }
  hideOverlays() { [this.startOverlay, this.pauseOverlay, this.endOverlay].forEach(o => o.classList.add('hidden')); }

  bindKeys() {
    this._kd = e => {
      if (e.key === 'p' || e.key === 'P') { if (this.running) this.togglePause(); return; }
      if (this.paused || !this.running) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (this.keyHandler) this.keyHandler(e, true);
    };
    this._ku = e => { if (!this.paused && this.running && this.keyHandler) this.keyHandler(e, false); };
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
  }

  onKey(fn) { this.keyHandler = fn; }

  swipe(elm, fn) {
    let sx = 0, sy = 0;
    elm.addEventListener('touchstart', e => { const t0 = e.touches[0]; sx = t0.clientX; sy = t0.clientY; }, { passive: true });
    elm.addEventListener('touchend', e => {
      const t0 = e.changedTouches[0];
      const dx = t0.clientX - sx, dy = t0.clientY - sy;
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) fn(dx > 0 ? 'right' : 'left');
      else fn(dy > 0 ? 'down' : 'up');
    }, { passive: true });
  }

  dpad(elm, fn) {
    elm.querySelectorAll('.dpad').forEach(x => x.remove());
    const d = el('div', 'dpad');
    const map = [null, { k: 'up', i: '▲' }, null, { k: 'left', i: '◀' }, null, { k: 'right', i: '▶' }, null, { k: 'down', i: '▼' }, null];
    map.forEach(m => {
      const b = el('button', '', m ? m.i : '');
      if (m) b.addEventListener('pointerdown', e => { e.preventDefault(); fn(m.k); });
      d.appendChild(b);
    });
    elm.appendChild(d);
  }

  makeCanvas(w, h) {
    this.stage.querySelectorAll('canvas').forEach(c => c.remove());
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.style.maxHeight = 'min(70vh, ' + h + 'px)';
    this.stage.insertBefore(cv, this.stage.firstChild);
    return cv;
  }

  loop(fn) {
    let last = performance.now();
    const step = now => {
      if (!this.running || this.paused) { this.raf = null; return; }
      const dt = Math.min(50, now - last);
      last = now;
      fn(dt / 16.67);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stopLoop() { if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; } }

  setScore(n) {
    this.score = n;
    if (settings.showScores) this.scoreEl.textContent = `${t('game.score')}: ${n}`;
  }

  addScore(n) { this.setScore(this.score + n); }

  start() {
    sfx.click();
    this.destroyController();
    this.running = true;
    this.paused = false;
    this.score = 0;
    this.setScore(0);
    this.startSpeedrun();
    this.hideOverlays();
    this.playBtn.disabled = true;
    this.pauseBtn.disabled = false;
    this.controller = this.game.create(this);
    try { this.controller.start(); } catch (err) { console.error(err); toast('⚠️ ' + err.message); }
  }

  togglePause() {
    if (!this.running) return;
    sfx.click();
    this.paused = !this.paused;
    if (this.paused) {
      this.stopLoop();
      this.showOverlay(this.pauseOverlay);
      this.pauseBtn.textContent = t('game.resume');
    } else {
      this.hideOverlays();
      this.pauseBtn.textContent = t('game.pause');
      if (this.controller && this.controller.resume) this.controller.resume();
    }
  }

  restart() {
    if (this.running || this.controller) this.start();
  }

  startSpeedrun() {
    this.stopSpeedrun();
    if (!settings.speedrun) return;
    this._t0 = Date.now();
    this.timeEl.textContent = '\u23f1 0.0s';
    this._srTimer = setInterval(() => {
      if (this.paused || !this.running) return;
      this.timeEl.textContent = '\u23f1 ' + ((Date.now() - this._t0) / 1000).toFixed(1) + 's';
    }, 100);
  }

  stopSpeedrun() {
    if (this._srTimer) { clearInterval(this._srTimer); this._srTimer = null; }
  }

  end(score, win = false) {
    if (!this.running) return;
    this.running = false;
    this.paused = false;
    this.stopLoop();
    this.stopSpeedrun();
    const isRec = setBest(this.game.id, score);
    this.bestEl.textContent = `${t('game.best')}: ${getBest(this.game.id)}`;
    recordGame(this.game.id, tv(this.game.name), score, win);
    this.playBtn.disabled = false;
    this.pauseBtn.disabled = true;
    this.pauseBtn.textContent = t('game.pause');
    const ov = this.endOverlay;
    ov._title.textContent = win ? t('game.win') : t('game.over');
    ov._text.innerHTML = `<div class="final-score">${score}</div>
      <div>${t('game.finalScore')}</div>
      ${isRec && score > 0 ? `<div class="new-record">${t('game.newRecord')}</div>` : ''}`;
    ov._btn.textContent = t('game.restart');
    this.showOverlay(ov);
    if (win) sfx.win(); else sfx.lose();
  }

  destroyController() {
    this.stopLoop();
    if (this.controller && this.controller.destroy) {
      try { this.controller.destroy(); } catch (e) {}
    }
    this.controller = null;
    this.keyHandler = null;
  }

  destroy() {
    this.destroyController();
    this.stopSpeedrun();
    this.running = false;
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    this.host.innerHTML = '';
  }
}
