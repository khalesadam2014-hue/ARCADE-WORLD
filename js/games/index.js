import { CANVAS_GAMES } from './games-a.js';
import { DOM_GAMES } from './games-b.js';
import { REFLEX_GAMES } from './games-c.js';

export const GAMES = [...CANVAS_GAMES, ...DOM_GAMES, ...REFLEX_GAMES];

export function getGame(id) {
  return GAMES.find(g => g.id === id) || null;
}
