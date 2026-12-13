import { store, todayKey } from './storage.js';
import { t, tv } from './i18n.js';
import { sfx } from './audio.js';
import { toast } from './ui.js';

export const AVATARS = ['🦊', '🐼', '🐸', '🦄', '🐲', '👾', '🤖', '🐙', '🦉', '🐺', '🦁', '🐨', '🐬', '🦋', '⚡', '🔥', '🎮', '🚀', '🌟', '🥷'];

const DEFAULT_PROFILE = {
  pseudo: 'Joueur', avatar: '🦊', xp: 0, played: 0, wins: 0,
  quizPlayed: 0, quizCorrect: 0, quizTotal: 0,
  history: [], created: Date.now(), streak: 0,
};

export function getProfile() {
  return { ...DEFAULT_PROFILE, ...store.get('profile', {}) };
}
export function saveProfile(p) { store.set('profile', p); }

export function levelFor(xp) { return Math.floor(Math.sqrt(xp / 40)) + 1; }
export function xpBounds(xp) {
  const lvl = levelFor(xp);
  const base = (lvl - 1) * (lvl - 1) * 40;
  const next = lvl * lvl * 40;
  return { lvl, cur: xp - base, need: next - base, pct: Math.min(100, Math.round(((xp - base) / (next - base)) * 100)) };
}

export function addXp(amount, silent = false) {
  const p = getProfile();
  const before = levelFor(p.xp);
  p.xp += amount;
  const after = levelFor(p.xp);
  saveProfile(p);
  if (!silent) toast(t('toast.xpGain', { xp: amount }));
  if (after > before) { sfx.levelup(); toast(t('toast.levelUp', { n: after })); }
  return p;
}

export function recordGame(gameId, gameName, score, win, meta = {}) {
  const p = getProfile();
  p.played += 1;
  if (win) p.wins += 1;
  p.history.unshift({ g: gameId, n: gameName, s: score, w: win, d: Date.now(), ...meta });
  p.history = p.history.slice(0, 60);
  saveProfile(p);
  const xp = win ? 30 : 10;
  const bonus = isRecord(gameId, score) ? 20 : 0;
  addXp(xp + bonus, bonus === 0);
  checkBadges();
  try { window.dispatchEvent(new CustomEvent('naw:gameend', { detail: { gameId, score } })); } catch (e) {}
}

export function recordQuiz(catId, catName, correct, total, pct, challenge) {
  const p = getProfile();
  p.quizPlayed += 1;
  p.quizCorrect += correct;
  p.quizTotal += total;
  p.history.unshift({ g: 'quiz:' + catId, n: catName, s: correct + '/' + total, w: pct >= 60, d: Date.now(), quiz: true, pct });
  p.history = p.history.slice(0, 60);
  saveProfile(p);
  addXp(Math.round(correct * (challenge ? 20 : 10)));
  checkBadges();
}

export function getBest(gameId) { return store.get('best_' + gameId, 0); }
export function setBest(gameId, score) {
  const cur = getBest(gameId);
  if (score > cur) { store.set('best_' + gameId, score); return true; }
  return false;
}
export function isRecord(gameId, score) { return score > 0 && score > getBest(gameId); }

export function getQuizBest(catId) { return store.get('quizbest_' + catId, null); }
export function setQuizBest(catId, correct, total, pct) {
  const cur = getQuizBest(catId);
  if (!cur || pct > cur.pct) { store.set('quizbest_' + catId, { c: correct, t: total, pct }); return true; }
  return false;
}

export const BADGES = [
  { id: 'first', icon: '🎬', name: { fr: 'Première partie', en: 'First game', ar: 'أول لعبة' }, desc: { fr: 'Jouer à un mini-jeu', en: 'Play a mini-game', ar: 'العب لعبة' }, test: p => p.played >= 1 },
  { id: 'played10', icon: '🎯', name: { fr: 'Régulier', en: 'Regular', ar: 'منتظم' }, desc: { fr: 'Jouer 10 parties', en: 'Play 10 games', ar: 'العب 10 ألعاب' }, test: p => p.played >= 10 },
  { id: 'played50', icon: '💠', name: { fr: 'Vétéran', en: 'Veteran', ar: 'محترف' }, desc: { fr: 'Jouer 50 parties', en: 'Play 50 games', ar: 'العب 50 لعبة' }, test: p => p.played >= 50 },
  { id: 'wins5', icon: '🥇', name: { fr: 'Champion', en: 'Champion', ar: 'بطل' }, desc: { fr: 'Gagner 5 parties', en: 'Win 5 games', ar: 'افز 5 ألعاب' }, test: p => p.wins >= 5 },
  { id: 'wins20', icon: '👑', name: { fr: 'Légende', en: 'Legend', ar: 'أسطورة' }, desc: { fr: 'Gagner 20 parties', en: 'Win 20 games', ar: 'افز 20 لعبة' }, test: p => p.wins >= 20 },
  { id: 'quiz1', icon: '🧠', name: { fr: 'Curieux', en: 'Curious', ar: 'فضولي' }, desc: { fr: 'Terminer un quiz', en: 'Finish a quiz', ar: 'أكمل كويز' }, test: p => p.quizPlayed >= 1 },
  { id: 'quiz10', icon: '📚', name: { fr: 'Érudit', en: 'Scholar', ar: 'عالم' }, desc: { fr: 'Terminer 10 quiz', en: 'Finish 10 quizzes', ar: 'أكمل 10 كويزات' }, test: p => p.quizPlayed >= 10 },
  { id: 'quizperfect', icon: '💎', name: { fr: 'Perfection', en: 'Perfection', ar: 'كمال' }, desc: { fr: '100 % dans un quiz', en: '100% in a quiz', ar: '100٪ في كويز' }, test: () => perfectQuiz() },
  { id: 'level5', icon: '⭐', name: { fr: 'Niveau 5', en: 'Level 5', ar: 'المستوى 5' }, desc: { fr: 'Atteindre le niveau 5', en: 'Reach level 5', ar: 'اوصل للمستوى 5' }, test: p => levelFor(p.xp) >= 5 },
  { id: 'level10', icon: '🌟', name: { fr: 'Niveau 10', en: 'Level 10', ar: 'المستوى 10' }, desc: { fr: 'Atteindre le niveau 10', en: 'Reach level 10', ar: 'اوصل للمستوى 10' }, test: p => levelFor(p.xp) >= 10 },
  { id: 'explorer', icon: '🗺️', name: { fr: 'Explorateur', en: 'Explorer', ar: 'مستكشف' }, desc: { fr: 'Jouer à 6 jeux différents', en: 'Play 6 different games', ar: 'العب 6 ألعاب مختلفة' }, test: p => new Set((p.history || []).filter(h => !h.quiz).map(h => h.g)).size >= 6 },
  { id: 'snakemaster', icon: '🐍', name: { fr: 'Maître Serpent', en: 'Snake Master', ar: 'سيد الأفعى' }, desc: { fr: '50 points à Snake', en: 'Score 50 in Snake', ar: '50 نقطة في الأفعى' }, test: () => getBest('snake') >= 50 },
  { id: 'brickmaster', icon: '🧱', name: { fr: 'Casse-briques', en: 'Brick Breaker', ar: 'حاطط الطوب' }, desc: { fr: 'Vaincre Breakout', en: 'Beat Breakout', ar: 'اكسبريك بريك آوت' }, test: () => getBest('breakout') >= 440 },
  { id: 'flappy10', icon: '🐦', name: { fr: 'Envolée', en: 'Flyer', ar: 'طائر' }, desc: { fr: '10 obstacles à Flappy', en: 'Pass 10 pipes in Flappy', ar: '10 عقبات في فلابي' }, test: () => getBest('flappy') >= 10 },
  { id: 'duelist', icon: '⚔️', name: { fr: 'Duéliste', en: 'Duelist', ar: 'مبارز' }, desc: { fr: 'Gagner un duel', en: 'Win a duel', ar: 'افز مباربة' }, test: () => store.get('duel_wins', 0) >= 1 },
  { id: 'collector', icon: '🎮', name: { fr: 'Collectionneur', en: 'Collector', ar: 'جامع' }, desc: { fr: 'Jouer à 16 jeux différents', en: 'Play 16 different games', ar: 'العب 16 لعبة مختلفة' }, test: p => new Set((p.history || []).filter(h => !h.quiz).map(h => h.g)).size >= 16 },
  { id: 'quiz50', icon: '🎯', name: { fr: 'Puits de science', en: 'Brainiac', ar: 'عالم عظيم' }, desc: { fr: 'Terminer 50 quiz', en: 'Finish 50 quizzes', ar: 'أكمل 50 كويزات' }, test: p => p.quizPlayed >= 50 },
  { id: 'streak7', icon: '🔥', name: { fr: 'Fidèle', en: 'Loyal', ar: 'وفي' }, desc: { fr: 'Récompense quotidienne 7 jours de suite', en: '7-day daily reward streak', ar: 'مكافأة يومية 7 أيام' }, test: p => (p.streak || 0) >= 7 },
  { id: 'level15', icon: '\ud83c\udf1f', name: { fr: 'Niveau 15', en: 'Level 15', ar: '\u0627\u0644\u0645\u0633\u062a\u0648\u0649 15' }, desc: { fr: 'Atteindre le niveau 15', en: 'Reach level 15', ar: '\u0627\u0648\u0635\u0644 \u0644\u0644\u0645\u0633\u062a\u0648\u0649 15' }, test: p => levelFor(p.xp) >= 15 },
  { id: 'wins50', icon: '\ud83d\udc8e', name: { fr: 'Titan', en: 'Titan', ar: '\u0639\u0645\u0644\u0627\u0642' }, desc: { fr: 'Gagner 50 parties', en: 'Win 50 games', ar: '\u0627\u0641\u0632 50 \u0623\u0644\u0639\u0627\u0628' }, test: p => p.wins >= 50 },
  { id: 'allrounder', icon: '\ud83c\udfae', name: { fr: 'Polyvalent', en: 'All-Rounder', ar: '\u0645\u062a\u0639\u062f\u062f \u0627\u0644\u0645\u0648\u0627\u0647\u0628' }, desc: { fr: 'Jouer \u00e0 24 jeux diff\u00e9rents', en: 'Play 24 different games', ar: '\u0627\u0644\u0639\u0628 24 \u0644\u0639\u0628\u0629 \u0645\u062e\u062a\u0644\u0641\u0629' }, test: p => new Set((p.history || []).filter(h => !h.quiz).map(h => h.g)).size >= 24 },
  { id: 'tourney', icon: '\ud83c\udfc6', name: { fr: 'Troph\u00e9e', en: 'Trophy', ar: '\u0643\u0623\u0633' }, desc: { fr: 'Remporter un tournoi', en: 'Win a tournament', ar: '\u0627\u0641\u0632 \u0628\u0637\u0648\u0644\u0629' }, test: () => store.get('tourney_wins', 0) >= 1 },
  { id: 'played100', icon: '\ud83d\udca0', name: { fr: 'Centurion', en: 'Centurion', ar: '\u0642\u0646\u0637\u0648\u0631' }, desc: { fr: 'Jouer 100 parties', en: 'Play 100 games', ar: '\u0627\u0644\u0639\u0628 100 \u0644\u0639\u0628\u0629' }, test: p => p.played >= 100 },
];

function perfectQuiz() {
  return store.get('quiz_perfect', false);
}

export function markPerfectQuiz() { store.set('quiz_perfect', true); }

export function checkBadges() {
  const p = getProfile();
  const unlocked = store.get('badges', []);
  for (const b of BADGES) {
    if (!unlocked.includes(b.id) && b.test(p)) {
      unlocked.push(b.id);
      store.set('badges', unlocked);
      toast(t('toast.badgeUnlock', { name: tv(b.name) }), 'badge');
      sfx.win();
    }
  }
}

export function getUnlockedBadges() { return store.get('badges', []); }

export function claimDaily() {
  const last = store.get('daily_last', null);
  const today = todayKey();
  if (last === today) return { ok: false };
  const streak = last === yesterdayKey() ? (store.get('daily_streak', 0) + 1) : 1;
  const xp = 20 + Math.min(30, streak * 5);
  store.set('daily_last', today);
  store.set('daily_streak', streak);
  saveProfile({ ...getProfile(), streak });
  addXp(xp, true);
  checkBadges();
  return { ok: true, xp, streak };
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dailyInfo() {
  const today = todayKey();
  return {
    claimed: store.get('daily_last', null) === today,
    streak: store.get('daily_streak', 0),
  };
}
