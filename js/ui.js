import { t } from './i18n.js';
import { sfx } from './audio.js';

export function el(tag, cls = '', html = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== '') e.innerHTML = html;
  return e;
}

export function toast(msg, cls = '') {
  const root = document.getElementById('toast-root');
  const n = el('div', 'toast ' + cls, msg);
  root.appendChild(n);
  setTimeout(() => n.remove(), 3900);
}

export function confirmModal(message, onYes) {
  const root = document.getElementById('modal-root');
  root.innerHTML = '';
  const bg = el('div', 'modal-bg');
  const m = el('div', 'modal');
  m.appendChild(el('p', '', message));
  const row = el('div', 'overlay row');
  row.style.marginTop = '16px';
  const yes = el('button', 'btn danger', t('confirm.yes'));
  const no = el('button', 'btn ghost', t('confirm.no'));
  yes.addEventListener('click', () => { sfx.click(); root.innerHTML = ''; onYes(); });
  no.addEventListener('click', () => { sfx.click(); root.innerHTML = ''; });
  row.append(yes, no);
  m.appendChild(row);
  bg.appendChild(m);
  bg.addEventListener('click', e => { if (e.target === bg) root.innerHTML = ''; });
  root.appendChild(bg);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const particles = (() => {
  let canvas, c2d, parts = [], running = false, raf = null;
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  function themeColors() {
    const theme = document.documentElement.dataset.theme;
    return theme === 'cyberpunk' ? ['#00fff0', '#ff00e6', '#8a2be2']
      : theme === 'arcade-classic' ? ['#ffb300', '#ff5a00', '#38d430']
      : theme === 'white-clean' ? ['#5a6cff', '#00a8a8', '#e85a8a']
      : ['#7c4dff', '#00e5ff', '#ff4dd8'];
  }
  function loop() {
    if (!c2d) return;
    c2d.clearRect(0, 0, canvas.width, canvas.height);
    const colors = themeColors();
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.life--;
      if (p.life <= 0 || p.y > canvas.height + 20) { p.y = -10; p.x = Math.random() * canvas.width; p.life = p.max; }
      c2d.globalAlpha = Math.min(1, p.life / 60);
      c2d.fillStyle = p.color;
      c2d.shadowBlur = 8; c2d.shadowColor = p.color;
      c2d.beginPath(); c2d.arc(p.x, p.y, p.r, 0, Math.PI * 2); c2d.fill();
    }
    c2d.globalAlpha = 1; c2d.shadowBlur = 0;
    raf = requestAnimationFrame(loop);
  }
  return {
    init() {
      canvas = document.getElementById('fx-canvas');
      if (!canvas) return;
      c2d = canvas.getContext('2d');
      resize();
      addEventListener('resize', resize);
    },
    start() {
      if (!c2d || running) return;
      running = true;
      if (!parts.length) {
        const colors = themeColors();
        for (let i = 0; i < 45; i++) {
          parts.push({
            x: Math.random() * canvas.width, y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.3, vy: 0.2 + Math.random() * 0.5,
            r: 1 + Math.random() * 2.2, max: 120 + Math.random() * 120, life: 120,
            color: colors[i % colors.length],
          });
        }
      }
      if (!raf) loop();
    },
    stop() { running = false; if (raf) { cancelAnimationFrame(raf); raf = null; } if (c2d) c2d.clearRect(0, 0, canvas.width, canvas.height); },
  };
})();
