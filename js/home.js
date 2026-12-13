import { GAMES } from './games/index.js';
import { t, tv } from './i18n.js';
import { store, shuffle, seededRandom, todayKey } from './storage.js';
import { el, toast } from './ui.js';
import { sfx } from './audio.js';
import { getBest, getProfile, levelFor, claimDaily, dailyInfo, getUnlockedBadges } from './profile.js';

export function isFav(id) { return store.get('fav_games', []).includes(id); }
export function toggleFav(id) {
  const f = store.get('fav_games', []);
  const i = f.indexOf(id);
  if (i >= 0) { f.splice(i, 1); toast(t('toast.favRemove')); } else { f.push(id); toast(t('toast.favAdd')); sfx.good(); }
  store.set('fav_games', f);
  return i === -1;
}

export function challengeOfTheDay() {
  const rnd = seededRandom('challenge-' + todayKey());
  const g = GAMES[Math.floor(rnd() * GAMES.length)];
  const targets = { reaction: 1500, flappy: 5, '2048': 200, minesweeper: 100, memory: 300, tictactoe: 50, numberguess: 100, colorchallenge: 60, simon: 30, pong: 7, breakout: 100, snake: 20, wordle: 300, typing: 200, aim: 150, rhythm: 1500 };
  return { game: g, target: targets[g.id] || 50, key: 'challenge_' + todayKey() };
}

function gameCard(g) {
  const card = el('div', 'card game-card');
  card.dataset.gameId = g.id;
  const fav = isFav(g.id);
  const favBtn = el('button', 'fav-btn' + (fav ? ' active' : ''), '⭐');
  favBtn.addEventListener('click', e => {
    e.stopPropagation();
    const on = toggleFav(g.id);
    favBtn.classList.toggle('active', on);
    if (document.body.dataset.view === 'home' || document.body.dataset.view === 'games') renderCurrent();
  });
  const best = getBest(g.id);
  card.innerHTML = `<span class="art">${g.icon}</span>
    <h3>${tv(g.name)}</h3>
    <p>${tv(g.desc)}</p>
    <div class="card-tags"><span class="tag">${t('cat.' + g.cat)}</span></div>
    <div class="card-foot">
      <button class="btn">${t('game.play')}</button>
      <span class="best-pill">${t('game.best')}: <b>${best}</b></span>
    </div>`;
  card.insertBefore(favBtn, card.firstChild);
  card.querySelector('.btn').addEventListener('click', () => { sfx.click(); location.hash = '#game/' + g.id; });
  return card;
}

function gamesGrid(list) {
  const grid = el('div', 'grid grid-games');
  list.forEach(g => grid.appendChild(gameCard(g)));
  return grid;
}

let currentFilter = 'all';

function renderCurrent() {
  const view = document.body.dataset.view;
  if (view === 'home') buildHome(document.getElementById('view-root'));
  else if (view === 'games') buildGames(document.getElementById('view-root'));
}

export function buildHome(root) {
  document.body.dataset.view = 'home';
  root.innerHTML = '';
  const view = el('div', 'view');

  const hero = el('div', 'hero');
  hero.innerHTML = `<h1>${t('hero.title')}</h1><p>${t('hero.sub')}</p>`;
  const row = el('div', 'row');
  const play = el('button', 'btn', t('hero.cta'));
  play.addEventListener('click', () => { sfx.click(); location.hash = '#games'; });
  const quizBtn = el('button', 'btn ghost', t('hero.quizCta'));
  quizBtn.addEventListener('click', () => { sfx.click(); location.hash = '#quiz'; });
  row.append(play, quizBtn);
  hero.appendChild(row);
  const art = el('span', 'hero-art', '🕹️');
  hero.appendChild(art);
  view.appendChild(hero);

  const p = getProfile();
  const stats = el('div', 'stat-row');
  const items = [
    [p.avatar + ' ' + levelFor(p.xp), t('prof.level')],
    [p.xp, t('prof.xp')],
    [p.played, t('prof.played')],
    [p.wins, t('prof.wins')],
    [getUnlockedBadges().length, t('prof.badges')],
  ];
  items.forEach(([v, l]) => {
    const b = el('div', 'card stat-box', `<div class="v">${v}</div><div class="l">${l}</div>`);
    stats.appendChild(b);
  });
  view.appendChild(stats);

  const daily = dailyInfo();
  const challenge = challengeOfTheDay();
  const chDone = store.get(challenge.key, false);
  const row2 = el('div', 'grid');
  row2.style.gridTemplateColumns = 'repeat(auto-fit,minmax(280px,1fr))';
  const dailyCard = el('div', 'card set-card');
  dailyCard.innerHTML = `<h3>${t('daily.title')}</h3>
    <p class="view-sub" style="margin:0 0 10px">${t('daily.streak', { n: daily.streak })}</p>`;
  const claimBtn = el('button', 'btn', daily.claimed ? '✓ ' + t('daily.claimed').split('!')[0] : t('daily.claim'));
  claimBtn.disabled = daily.claimed;
  claimBtn.addEventListener('click', () => {
    const r = claimDaily();
    if (r.ok) { toast(t('daily.claimed', { xp: r.xp })); sfx.win(); renderCurrent(); }
    else toast(t('daily.already'));
  });
  dailyCard.appendChild(claimBtn);
  const chCard = el('div', 'card set-card');
  chCard.innerHTML = `<h3>${t('challenge.title')}</h3>
    <p class="view-sub" style="margin:0 0 10px">${challenge.game.icon} ${tv(challenge.game.name)} — ${t('game.score')} ≥ ${challenge.target}</p>`;
  if (chDone) {
    chCard.appendChild(el('p', 'pill win', t('challenge.doneToday')));
  } else {
    const chBtn = el('button', 'btn', t('challenge.play'));
    chBtn.addEventListener('click', () => { sfx.click(); location.hash = '#game/' + challenge.game.id; });
    chCard.appendChild(chBtn);
  }
  row2.append(dailyCard, chCard);
  view.appendChild(row2);

  const playsOf = g => getProfile().history.filter(h => h.g === g.id).length;
  const popular = [...GAMES].sort((a, b) => playsOf(b) - playsOf(a)).slice(0, 4);
  view.appendChild(el('h3', 'section-title', t('home.popular')));
  view.appendChild(gamesGrid(popular));

  const favs = GAMES.filter(g => isFav(g.id));
  if (favs.length) {
    view.appendChild(el('h3', 'section-title', t('home.favorites')));
    view.appendChild(gamesGrid(favs));
  }

  view.appendChild(el('h3', 'section-title', t('home.all')));
  const search = document.getElementById('search-input');
  const kw = (search.value || '').trim().toLowerCase();
  let list = GAMES.filter(g => !kw || tv(g.name).toLowerCase().includes(kw) || tv(g.desc).toLowerCase().includes(kw));
  if (currentFilter !== 'all') list = list.filter(g => g.cat === currentFilter);
  if (kw || currentFilter !== 'all') {
    const info = el('p', 'view-sub', list.length ? t('games.found', { n: list.length }) : '');
    view.appendChild(info);
  }
  if (list.length) view.appendChild(gamesGrid(list));
  else view.appendChild(Object.assign(el('div', 'card empty-state', `<span class="big">🔍</span>${t('games.none')}`), {}));

  view.appendChild(el('h3', 'section-title', t('home.quiz')));
  const quizCard = el('div', 'card game-card');
  quizCard.style.flexDirection = 'row';
  quizCard.style.alignItems = 'center';
  quizCard.style.gap = '16px';
  quizCard.innerHTML = `<span class="art">🧠</span>
    <div style="flex:1"><h3>${t('quiz.title')}</h3><p>${t('quiz.sub')}</p></div>`;
  const qBtn = el('button', 'btn', t('game.play'));
  qBtn.addEventListener('click', () => { sfx.click(); location.hash = '#quiz'; });
  quizCard.appendChild(qBtn);
  view.appendChild(quizCard);

  view.appendChild(el('h3', 'section-title', t('home.records')));
  const recs = GAMES.map(g => ({ g, best: getBest(g.id) })).filter(r => r.best > 0).sort((a, b) => b.best - a.best).slice(0, 5);
  if (recs.length) {
    const wrap = el('div', 'card history-list');
    wrap.style.padding = '10px';
    recs.forEach(r => {
      const item = el('div', 'history-item', `<span>${r.g.icon} ${tv(r.g.name)}</span><b style="color:var(--accent3)">${r.best}</b>`);
      wrap.appendChild(item);
    });
    view.appendChild(wrap);
  } else {
    view.appendChild(el('div', 'card empty-state', `<span class="big">🏆</span>${t('home.noRecords')}`));
  }

  const played = [...new Set(getProfile().history.map(h => h.g))];
  const news = played.map(id => GAMES.find(g => g.id === id)).filter(Boolean).slice(0, 4);
  view.appendChild(el('h3', 'section-title', t('home.news')));
  if (news.length) view.appendChild(gamesGrid(news));
  else view.appendChild(el('div', 'card empty-state', `<span class="big">✨</span>${t('home.noNews')}`));

  root.appendChild(view);
}

export function buildGames(root) {
  document.body.dataset.view = 'games';
  root.innerHTML = '';
  const view = el('div', 'view');
  view.appendChild(el('h2', 'view-title', '🎯 ' + t('home.all')));

  const bar = el('div', 'filter-bar');
  const cats = ['all', ...new Set(GAMES.map(g => g.cat))];
  cats.forEach(c => {
    const chip = el('button', 'chip' + (currentFilter === c ? ' active' : ''), t('cat.' + c));
    chip.addEventListener('click', () => {
      currentFilter = c;
      sfx.click();
      buildGames(root);
    });
    bar.appendChild(chip);
  });
  view.appendChild(bar);

  const search = document.getElementById('search-input');
  const kw = (search.value || '').trim().toLowerCase();
  let list = GAMES.filter(g => !kw || tv(g.name).toLowerCase().includes(kw) || tv(g.desc).toLowerCase().includes(kw));
  if (currentFilter !== 'all') list = list.filter(g => g.cat === currentFilter);
  if (list.length) view.appendChild(gamesGrid(list));
  else view.appendChild(el('div', 'card empty-state', `<span class="big">🔍</span>${t('games.none')}`));
  root.appendChild(view);
}
