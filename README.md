# NEON ARCADE WORLD 🕹️

Plateforme de mini-jeux et de quiz 100 % hors-ligne.

- **12 mini-jeux jouables** : Snake, Flappy Bird, Memory, Tic-Tac-Toe (IA), 2048, Minesweeper, Breakout, Pong, Reaction Test, Number Guessing, Color Challenge, Simon Says
- **Quiz World** : 200 questions originales, 10 catégories, 3 difficultés + mode défi
- **4 thèmes** : Neon Dark, White Clean, Arcade Classic, Cyberpunk
- **Interface** FR / EN / AR (RTL), sauvegarde locale, profil XP + badges, classement local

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
