import { t, tv, getLang } from './i18n.js';
import { el, toast } from './ui.js';
import { sfx } from './audio.js';
import {
  getProfile, saveProfile, addXp, xpBounds, AVATARS, BADGES,
  getUnlockedBadges, getBest,
} from './profile.js';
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

function escape(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
