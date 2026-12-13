import { t } from './i18n.js';
import { store } from './storage.js';
import { getProfile, getBest, getQuizBest } from './profile.js';

export function buildLeaderboardView(root, games, quizCats) {
  root.innerHTML = '';
  const view = document.createElement('div');
  view.className = 'view';
  const h = document.createElement('h2');
  h.className = 'view-title';
  h.textContent = '🏆 ' + t('lb.title');
  const sub = document.createElement('p');
  sub.className = 'view-sub';
  sub.textContent = t('lb.sub');
  view.append(h, sub);

  const p = getProfile();
  const head = document.createElement('div');
  head.className = 'card profile-head';
  head.innerHTML = `
    <div class="avatar-big">${p.avatar}</div>
    <div>
      <div style="font-weight:800;font-size:1.15rem">${escapeHtml(p.pseudo)}</div>
      <div style="color:var(--muted);font-size:.85rem;margin-top:4px">
        ${t('prof.played')}: <b>${p.played}</b> · ${t('prof.wins')}: <b>${p.wins}</b>
      </div>
    </div>`;
  view.appendChild(head);

  const tabs = document.createElement('div');
  tabs.className = 'lb-tabs';
  const btnGames = document.createElement('button');
  btnGames.className = 'chip active';
  btnGames.textContent = t('lb.games');
  const btnQuiz = document.createElement('button');
  btnQuiz.className = 'chip';
  btnQuiz.textContent = t('lb.quiz');
  tabs.append(btnGames, btnQuiz);
  view.appendChild(tabs);

  const zone = document.createElement('div');
  view.appendChild(zone);

  function tableGame() {
    zone.innerHTML = '';
    const rows = games.map(g => ({ name: g.name.fr, best: getBest(g.id) }))
      .filter(r => r.best > 0).sort((a, b) => b.best - a.best);
    const top = rows.slice(0, 10);
    if (!top.length) {
      zone.appendChild(empty());
      return;
    }
    zone.appendChild(makeTable([
      ['#', t('lb.game'), t('lb.score')],
      r => `<td class="rank">${r.i + 1}</td><td>${escapeHtml(r.r.name)}</td><td><b style="color:var(--accent3)">${r.r.best}</b></td>`,
      top,
    ]));
  }

  function tableQuiz() {
    zone.innerHTML = '';
    const rows = quizCats.map(c => {
      const b = getQuizBest(c.id);
      return b ? { name: c.name.fr, pct: b.pct, c: b.c, tt: b.t } : null;
    }).filter(Boolean).sort((a, b) => b.pct - a.pct);
    const top = rows.slice(0, 10);
    if (!top.length) {
      zone.appendChild(empty());
      return;
    }
    zone.appendChild(makeTable([
      ['#', t('lb.quizCat'), t('lb.pct'), t('lb.score')],
      r => `<td class="rank">${r.i + 1}</td><td>${escapeHtml(r.r.name)}</td><td><b style="color:var(--good)">${r.r.pct}%</b></td><td>${r.r.c}/${r.r.tt}</td>`,
      top,
    ]));
  }

  function empty() {
    const e = document.createElement('div');
    e.className = 'card empty-state';
    e.innerHTML = `<span class="big">📭</span>${t('lb.empty')}`;
    return e;
  }

  btnGames.addEventListener('click', () => {
    btnGames.classList.add('active'); btnQuiz.classList.remove('active'); tableGame();
  });
  btnQuiz.addEventListener('click', () => {
    btnQuiz.classList.add('active'); btnGames.classList.remove('active'); tableQuiz();
  });

  tableGame();
  root.appendChild(view);
}

function makeTable([headers, rowFn, rows]) {
  const wrap = document.createElement('div');
  wrap.className = 'card';
  wrap.style.overflowX = 'auto';
  const table = document.createElement('table');
  table.className = 'lb-table';
  const thead = document.createElement('thead');
  const trh = document.createElement('tr');
  headers.forEach(hd => {
    const th = document.createElement('th');
    th.textContent = hd;
    trh.appendChild(th);
  });
  thead.appendChild(trh);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  rows.forEach((r, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = rowFn({ r, i });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  return wrap;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
