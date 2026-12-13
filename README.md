# NEON ARCADE WORLD 🕹️

Plateforme de mini-jeux et de quiz 100 % hors-ligne.

- **32 mini-jeux jouables** : Snake, Flappy Bird, Memory, Tic-Tac-Toe (IA), 2048, Minesweeper, Breakout, Pong, Reaction Test, Number Guessing, Color Challenge, Simon Says, Tetris, Space Invaders, Asteroids, Jumper, Road Crosser, Racer, Cannon, Basket Shot, Stacker, Dodge, Whack-a-Mole, Balloon Pop, Archery, Connect Four, Sliding Puzzle, Lights Out, Pierre-Feuille-Ciseaux, Higher/Lower, Blackjack 21, Math Blitz
- **Quiz World** : 300 questions originales, 10 catégories, 3 difficultés, mode défi, jokers (50/50, passer) et bilan détaillé de fin
- **Mode multijoueur** : ⚔️ Duel — réflexes, Tic-Tac-Toe, Puissance 4 et calcul mental sur le même écran
- **4 thèmes** : Neon Dark, White Clean, Arcade Classic, Cyberpunk
- **Interface** FR / EN / AR (RTL), sauvegarde locale + export/import JSON, profil XP + 19 badges, classement local, écran d'accueil arcade "INSERT COIN", confettis et animations

## 🎮 Jouer

Le jeu complet est dans **`dist/index.html`** — un seul fichier autonome.

### Option A : GitHub Pages (recommandé)
1. Settings → Pages → Source : *Deploy from a branch*
2. Branche : `main`, dossier : `/dist`
3. Ouvrir `https://khalesadam2014-hue.github.io/ARCADE-WORLD/`

### Option B : en local
Télécharger `dist/index.html` et l'ouvrir dans Chrome / Firefox / Edge.

## 🛠️ Développement

- Sources modulaires dans `js/`, `css/`, `index.html`
- Régénérer le fichier unique : `node tools/build-singlefile.mjs`
