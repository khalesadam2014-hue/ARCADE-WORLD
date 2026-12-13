import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import path from 'path';

const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..');

const ORDER = [
  'js/storage.js',
  'js/i18n.js',
  'js/audio.js',
  'js/ui.js',
  'js/qr.js',
  'js/settings.js',
  'js/profile.js',
  'js/games/shell.js',
  'js/games/games-a.js',
  'js/games/games-b.js',
  'js/games/games-c.js',
  'js/games/games-d.js',
  'js/games/games-e.js',
  'js/games/games-f.js',
  'js/games/index.js',
  'js/quiz/cats.js',
  'js/quiz/data-a.js',
  'js/quiz/data-b.js',
  'js/quiz/data-c.js',
  'js/quiz/data.js',
  'js/quiz/quiz.js',
  'js/home.js',
  'js/profile-view.js',
  'js/leaderboard.js',
  'js/duel.js',
  'js/main.js',
];

const DYNAMIC = [
  ["import('./ui.js').then(({ confirmModal }) => {", "Promise.resolve({ confirmModal }).then(({ confirmModal }) => {"],
  ["import('./audio.js').then(a => a.sfx.good())", "Promise.resolve({ sfx }).then(a => a.sfx.good())"],
  ["import('./settings.js').then(m => {\n    m.applySetting('set_theme', v);\n    document.dispatchEvent(new CustomEvent('settingschange'));\n  })", "Promise.resolve({ applySetting }).then(m => {\n    m.applySetting('set_theme', v);\n    document.dispatchEvent(new CustomEvent('settingschange'));\n  })"],
  ["import('./profile.js').then(m => m.addXp(50))", "Promise.resolve({ addXp }).then(m => m.addXp(50))"],
  ["import('./ui.js').then(({ toast }) => ", "Promise.resolve({ toast }).then(({ toast }) => "],
];

let out = '';
for (const rel of ORDER) {
  let src = readFileSync(path.join(ROOT, rel), 'utf8');
  src = src.replace(/^import[\s\S]*?from\s+'[^']+';\s*$/gm, '');
  src = src.replace(/^export\s+\{[^}]*\};\s*$/gm, '');
  src = src.replace(/^export\s+default\s+/gm, '');
  src = src.replace(/^export\s+/gm, '');
  for (const [from, to] of DYNAMIC) src = src.replaceAll(from, to);
  out += `\n/* ===== ${rel} ===== */\n` + src.trim() + '\n';
}

if (out.includes('import(') || /\bimport\s+[\s'"{]/.test(out.replace(/\/\/.*/g, ''))) {
  const lines = out.split('\n').map((l, i) => [i, l]).filter(([, l]) => /\bimport\b/.test(l) && !/Comment|comment/.test(l));
  console.log('WARNING: possible leftover imports:', lines.slice(0, 5));
}

const css1 = readFileSync(path.join(ROOT, 'css/themes.css'), 'utf8');
const css2 = readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
let html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
html = html.replace(
  /<link rel="stylesheet" href="css\/themes.css">\s*<link rel="stylesheet" href="css\/style.css">/,
  () => `<style>\n${css1}\n${css2}\n</style>`
);
html = html.replace(
  '<script type="module" src="js/main.js"></script>',
  () => `<script type="module">\n${out}\n</script>`
);
html = html.replace(
  '<link rel="icon" href="assets/icon.svg" type="image/svg+xml">',
  '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Ctext y=\'.9em\' font-size=\'90\'%3E%F0%9F%95%B9%EF%B8%8F%3C/text%3E%3C/svg%3E">'
);
html = html.replace(/<link rel="manifest"[^>]*>\s*/, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/, '');

mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
writeFileSync(path.join(ROOT, 'dist/index.html'), html);
console.log('dist/index.html written:', html.length, 'bytes');
