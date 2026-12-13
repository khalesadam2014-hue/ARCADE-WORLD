import { CANVAS_GAMES } from './games-a.js';
import { DOM_GAMES } from './games-b.js';
import { REFLEX_GAMES } from './games-c.js';
import { CANVAS_GAMES_D } from './games-d.js';
import { DOM_GAMES_E } from './games-e.js';

export const GAMES = [...CANVAS_GAMES, ...DOM_GAMES, ...REFLEX_GAMES, ...CANVAS_GAMES_D, ...DOM_GAMES_E];

export function getGame(id) {
  return GAMES.find(g => g.id === id) || null;
}
