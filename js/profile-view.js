import { t, tv, getLang } from './i18n.js';
import { el, toast } from './ui.js';
import { sfx } from './audio.js';
import {
  getProfile, saveProfile, addXp, xpBounds, AVATARS, BADGES,
  getUnlockedBadges, getBest,
} from './profile.js';
import { GAMES } from './games/index.js';
import { CATEGORIES } from './quiz/data.js';

export function buildProfileView(root) {
  root.innerHTML = '';
  const p = getProfile();
  const view = el('div', 'view');
  view.appendChild(el('h2', 'view-title', '👤 ' + t('prof.title')));

  const head = el('div', 'card profile-head');
  const av = el('div', 'avatar-big', p.avatar);
  const info = el('div', '');
  info.style.flex = '1';
  info.style.minWidth = '220px';
  const xb = xpBounds(p.xp);
  info.innerHTML = `
    <div style="font-weight:800;font-size:1.2rem" id="pseudo-label">${escape(p.pseudo)}</div>
    <div style="color:var(--muted);font-size:.85rem;margin-top:4px">
      ${t('prof.level')} <b>${xb.lvl}</b> · ${p.xp} XP · ${t('prof.xpToNext')}: ${xb.need - xb.cur} XP
    </div>
    <div class="xp-bar"><div style="width:${xb.pct}%"></div></div>`;
  const editBtn = el('button', 'btn ghost', t('prof.edit'));
  editBtn.addEventListener('click', () => { sfx.click(); openEdit(root); });
  head.append(av, info, editBtn);
  view.appendChild(head);

  const stats = el('div', 'stat-row');
  [[p.played, t('prof.played')], [p.wins, t('prof.wins')], [p.quizPlayed, t('prof.played2')], [p.quizTotal ? Math.round(p.quizCorrect / p.quizTotal * 100) + '%' : '—', t('prof.avg')]]
    .forEach(([v, l]) => stats.appendChild(el('div', 'card stat-box', `<div class="v">${v}</div><div class="l">${l}</div>`)));
  view.appendChild(stats);

  const actions = el('div', 'btn-row');
  actions.style.justifyContent = 'flex-start';
  const shareBtn = el('button', 'btn ghost', '\ud83d\udce4 ' + t('prof.share'));
  shareBtn.addEventListener('click', () => shareStats(p));
  const cardBtn = el('button', 'btn ghost', '\ud83d\udcbc ' + t('prof.card'));
  cardBtn.addEventListener('click', () => exportPlayerCard(p));
  actions.append(shareBtn, cardBtn);
  view.appendChild(actions);

  if ((p.history || []).length >= 3) {
    view.appendChild(el('h3', 'section-title', '\ud83d\udcc8 ' + t('prof.activity')));
    const graphCard = el('div', 'card');
    const cv = document.createElement('canvas');
    cv.width = 560; cv.height = 130;
    cv.style.cssText = 'width:100%;max-width:560px;display:block;margin:0 auto;';
    graphCard.appendChild(cv);
    view.appendChild(graphCard);
    drawActivity(cv, p);
  }


  view.appendChild(el('h3', 'section-title', '🏅 ' + t('prof.badges')));
  const unlocked = getUnlockedBadges();
  const bg = el('div', 'badge-grid');
  BADGES.forEach(b => {
    const c = el('div', 'card badge-card' + (unlocked.includes(b.id) ? ' unlocked' : ''));
    c.innerHTML = `<span class="ico">${b.icon}</span><div class="nm">${tv(b.name)}</div><div class="ds">${tv(b.desc)}</div>`;
    bg.appendChild(c);
  });
  view.appendChild(bg);

  view.appendChild(el('h3', 'section-title', '📊 ' + t('prof.quizStats')));
  if (p.quizPlayed > 0) {
    const wrap = el('div', 'card');
    wrap.style.overflowX = 'auto';
    const table = el('table', 'lb-table');
    table.innerHTML = `<thead><tr><th>${t('prof.cat')}</th><th>${t('prof.played2')}</th><th>${t('lb.pct')}</th></tr></thead>`;
    const tbody = el('tbody');
    getQuizStats().forEach(s => {
      const tr = el('tr', '', `<td>${escape(s.name)}</td><td>${s.n}</td><td><b style="color:var(--good)">${s.pct}%</b></td>`);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    view.appendChild(wrap);
  } else {
    view.appendChild(el('div', 'card empty-state', `<span class="big">🧠</span>${t('prof.noQuiz')}`));
  }

  view.appendChild(el('h3', 'section-title', '📜 ' + t('prof.history')));
  if (p.history.length) {
    const list = el('div', 'card history-list');
    list.style.padding = '10px';
    p.history.slice(0, 20).forEach(h => {
      const d = new Date(h.d);
      const when = d.toLocaleDateString(getLang() === 'ar' ? 'ar' : getLang() === 'en' ? 'en-GB' : 'fr-FR') + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const item = el('div', 'history-item', `
        <span>${h.quiz ? '🧠' : '🎮'} ${escape(h.n)}</span>
        <span class="meta">${when}</span>
        <b style="color:var(--accent3)">${h.s}</b>
        <span class="pill ${h.w ? 'win' : 'lose'}">${h.w ? '✓' : '✗'}</span>`);
      list.appendChild(item);
    });
    view.appendChild(list);
  } else {
    view.appendChild(el('div', 'card empty-state', `<span class="big">📭</span>${t('prof.noHistory')}`));
  }

  root.appendChild(view);
}

function getQuizStats() {
  const p = getProfile();
  const byCat = {};
  (p.history || []).filter(h => h.quiz).forEach(h => {
    const id = h.g.replace('quiz:', '');
    byCat[id] = byCat[id] || { n: 0, pct: 0 };
    byCat[id].n++;
    byCat[id].pct += h.pct || 0;
  });
  return Object.entries(byCat).map(([id, s]) => {
    const cat = CATEGORIES.find(c => c.id === id);
    return { name: cat ? tv(cat.name) : id, n: s.n, pct: Math.round(s.pct / s.n) };
  }).sort((a, b) => b.n - a.n);
}

function openEdit(root) {
  const p = getProfile();
  const view = el('div', 'view');
  view.appendChild(el('h2', 'view-title', '✏️ ' + t('prof.edit')));
  const card = el('div', 'card set-card');

  const nameLabel = el('h3', '', t('prof.pseudo'));
  const input = el('input', '');
  input.type = 'text';
  input.maxLength = 20;
  input.value = p.pseudo;
  input.style.cssText = 'background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:10px;padding:12px 14px;font-size:1rem;width:100%;';
  card.append(nameLabel, input);

  const avLabel = el('h3', '', t('prof.avatar'));
  avLabel.style.marginTop = '16px';
  const grid = el('div', 'avatar-grid');
  let chosen = p.avatar;
  AVATARS.forEach(a => {
    const b = el('button', a === p.avatar ? 'active' : '', a);
    b.addEventListener('click', () => {
      chosen = a; sfx.click();
      grid.querySelectorAll('button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
    grid.appendChild(b);
  });
  card.append(avLabel, grid);

  const save = el('button', 'btn', t('prof.save'));
  save.style.cssText = 'margin-top:18px;width:100%;padding:12px;';
  save.addEventListener('click', () => {
    const np = getProfile();
    np.pseudo = input.value.trim() || 'Joueur';
    np.avatar = chosen;
    saveProfile(np);
    sfx.good();
    toast(t('prof.saved'));
    buildProfileView(root);
  });
  card.appendChild(save);

  view.appendChild(card);
  root.appendChild(view);
}

function drawActivity(cv, p) {
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const days = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const plays = days.map(d => (p.history || []).filter(h => new Date(h.d).toISOString().slice(0, 10) === d).length);
  const wins = days.map(d => (p.history || []).filter(h => h.w && new Date(h.d).toISOString().slice(0, 10) === d).length);
  const max = Math.max(1, ...plays);
  const bw = W / 14;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#7c6cff';
  const good = getComputedStyle(document.documentElement).getPropertyValue('--good') || '#54e39b';
  plays.forEach((n, i) => {
    const h = (n / max) * (H - 30);
    ctx.fillStyle = accent.trim();
    ctx.globalAlpha = .55;
    ctx.fillRect(i * bw + bw * 0.18, H - 16 - h, bw * 0.64, h);
    ctx.globalAlpha = 1;
    if (wins[i]) {
      const wh = (wins[i] / max) * (H - 30);
      ctx.fillStyle = good.trim();
      ctx.fillRect(i * bw + bw * 0.55, H - 16 - wh, bw * 0.2, wh);
    }
    ctx.fillStyle = 'rgba(160,170,220,.8)';
    ctx.font = '10px sans-serif';
    if (n) ctx.fillText(String(n), i * bw + bw * 0.3, H - 20 - h);
  });
}

function shareStats(p) {
  const xb = xpBounds(p.xp);
  const bests = GAMES.map(g => ({ n: tv(g.name), v: getBest(g.id) })).filter(b => b.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
  const lines = [
    '\ud83c\udfae ' + p.pseudo + ' \u2014 NEON ARCADE WORLD',
    '\u2b50 ' + t('prof.level') + ' ' + xb.lvl + ' \u00b7 ' + p.xp + ' XP',
    '\ud83c\udfc6 ' + p.wins + ' / ' + p.played + ' ' + t('prof.played'),
  ];
  bests.forEach(b => lines.push('\u2022 ' + b.n + ': ' + b.v));
  const txt = lines.join('\n');
  const done = () => toast(t('prof.shareOk'));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
  } else fallbackCopy(txt, done);
}

function fallbackCopy(txt, done) {
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.cssText = 'position:fixed;opacity:0;';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (e) {}
  ta.remove();
}

function exportPlayerCard(p) {
  const xb = xpBounds(p.xp);
  const cv = document.createElement('canvas');
  cv.width = 640; cv.height = 360;
  const ctx = cv.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 640, 360);
  grad.addColorStop(0, '#0d1128');
  grad.addColorStop(1, '#2a1a5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 360);
  ctx.strokeStyle = 'rgba(148,138,255,.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 612, 332);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.avatar, 320, 116);
  ctx.font = '800 34px sans-serif';
  ctx.fillText(p.pseudo, 320, 176);
  ctx.font = '600 20px sans-serif';
  ctx.fillStyle = '#a2aad9';
  ctx.fillText('NEON ARCADE WORLD', 320, 208);
  ctx.fillStyle = '#f2f4ff';
  ctx.font = '700 22px sans-serif';
  ctx.fillText(t('prof.level') + ' ' + xb.lvl + '  \u00b7  ' + p.xp + ' XP', 320, 248);
  ctx.font = '600 18px sans-serif';
  ctx.fillStyle = '#a2aad9';
  ctx.fillText(t('prof.played') + ': ' + p.played + '   \u00b7   ' + t('prof.wins') + ': ' + p.wins, 320, 282);
  const bests = GAMES.map(g => ({ n: tv(g.name), v: getBest(g.id) })).filter(b => b.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
  ctx.fillStyle = '#ff8cf0';
  ctx.font = '700 17px sans-serif';
  ctx.fillText(bests.map(b => b.n + ' ' + b.v).join('   \u2022   '), 320, 318);
  const a = document.createElement('a');
  a.href = cv.toDataURL('image/png');
  a.download = 'neon-arcade-profil.png';
  a.click();
  toast(t('prof.cardOk'));
}

function escape(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
