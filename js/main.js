import { applyAllSettings } from './settings.js';
import { applyLang, t, tv, getLang } from './i18n.js';
import { particles, el, toast } from './ui.js';
import { ensureAudio, sfx, refreshMusic } from './audio.js';
import { GAMES, getGame } from './games/index.js';
import { GameShell } from './games/shell.js';
import { buildQuizWorld } from './quiz/quiz.js';
import { CATEGORIES, QUESTIONS } from './quiz/data.js';
import { buildHome, buildGames, challengeOfTheDay } from './home.js';
import { buildSettingsView } from './settings.js';
import { buildProfileView } from './profile-view.js';
import { buildLeaderboardView } from './leaderboard.js';
import { buildDuel } from './duel.js';
import { store } from './storage.js';

particles.init();

const splash = document.getElementById('splash');
if (splash) {
  const dismiss = () => {
    splash.classList.add('hide');
    setTimeout(() => splash.remove(), 650);
    document.removeEventListener('keydown', keyGo);
  };
  const keyGo = e => { if (e.key === 'Enter' || e.key === ' ') dismiss(); };
  document.getElementById('splash-btn').addEventListener('click', dismiss);
  document.addEventListener('keydown', keyGo);
}

let currentShell = null;

function route() {
  const hash = location.hash || '#home';
  const root = document.getElementById('view-root');
  if (currentShell) { currentShell.destroy(); currentShell = null; }
  document.querySelectorAll('#main-nav a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === hash.split('/').slice(0, 1).join(''));
  });

  if (hash.startsWith('#game/')) {
    const id = hash.replace('#game/', '');
    const g = getGame(id);
    if (!g) { location.hash = '#games'; return; }
    document.body.dataset.view = 'game';
    currentShell = new GameShell(g, root, () => { location.hash = '#games'; });
    return;
  }
  if (hash === '#quiz') {
    document.body.dataset.view = 'quiz';
    buildQuizWorld(root);
    return;
  }
  if (hash === '#duel') {
    document.body.dataset.view = 'duel';
    buildDuel(root);
    return;
  }
  if (hash === '#settings') {
    document.body.dataset.view = 'settings';
    buildSettingsView(root);
    return;
  }
  if (hash === '#profile') {
    document.body.dataset.view = 'profile';
    buildProfileView(root);
    return;
  }
  if (hash === '#leaderboard') {
    document.body.dataset.view = 'leaderboard';
    buildLeaderboardView(root, GAMES, CATEGORIES);
    return;
  }
  if (hash === '#games') {
    buildGames(root);
    return;
  }
  buildHome(root);
}

window.addEventListener('hashchange', () => {
  ensureAudio();
  sfx.click();
  route();
});

document.addEventListener('langchange', route);
document.addEventListener('settingschange', () => {
  const fx = store.get('set_fx', true);
  if (fx) particles.start(); else particles.stop();
});

const search = document.getElementById('search-input');
search.addEventListener('input', () => {
  const view = document.body.dataset.view;
  if (view === 'home') buildHome(document.getElementById('view-root'));
  else if (view === 'games') buildGames(document.getElementById('view-root'));
  else if (!location.hash.startsWith('#game/')) location.hash = '#games';
});

const themeMenu = document.getElementById('theme-menu');
document.getElementById('theme-btn').addEventListener('click', e => {
  e.stopPropagation();
  themeMenu.classList.toggle('open');
});
themeMenu.querySelectorAll('button').forEach(b => {
  b.addEventListener('click', () => {
    themeMenu.classList.remove('open');
    document.dispatchEvent(new CustomEvent('settingschange'));
    applySettingTheme(b.dataset.themeVal);
  });
});
function applySettingTheme(v) {
  import('./settings.js').then(m => {
    m.applySetting('set_theme', v);
    document.dispatchEvent(new CustomEvent('settingschange'));
  });
}
document.addEventListener('click', () => themeMenu.classList.remove('open'));

const nav = document.getElementById('main-nav');
document.getElementById('menu-toggle').addEventListener('click', () => nav.classList.toggle('open'));
nav.addEventListener('click', () => nav.classList.remove('open'));
document.getElementById('home-return').addEventListener('click', () => { location.hash = '#home'; });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') themeMenu.classList.remove('open');
});

window.addEventListener('naw:gameend', e => {
  const ch = challengeOfTheDay();
  if (store.get(ch.key, false)) return;
  if (e.detail.gameId === ch.game.id && e.detail.score >= ch.target) {
    store.set(ch.key, true);
    sfx.win();
    toast(t('challenge.done', { xp: 50 }));
    import('./profile.js').then(m => m.addXp(50));
    if (document.body.dataset.view === 'home') route();
  }
});

applyAllSettings();
applyLang();
route();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
