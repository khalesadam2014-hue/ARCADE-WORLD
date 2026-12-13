import { store } from './storage.js';
import { applyLang, t } from './i18n.js';
import { setVolume, refreshMusic, ensureAudio, sfx } from './audio.js';
import { particles } from './ui.js';
import { qrCanvas, MOBILE_URL } from './qr.js';

export const settings = {
  get theme() { return store.get('set_theme', 'neon-dark'); },
  get animSpeed() { return store.get('set_anim_speed', 1); },
  get defaultDiff() { return store.get('set_default_diff', 'normal'); },
  get quizTime() { return store.get('set_quiz_time', 25); },
  get showScores() { return store.get('set_show_scores', true); },
  get speedrun() { return store.get('set_speedrun', false); },
  get autonight() { return store.get('set_autonight', false); },
};

export function effectiveTheme() {
  const saved = store.get('set_theme', 'neon-dark');
  if (!store.get('set_autonight', false)) return saved;
  const h = new Date().getHours();
  return (h >= 20 || h < 7) ? 'neon-dark' : 'white-clean';
}

let nightTimer = null;
export function watchAutonight() {
  if (nightTimer) return;
  nightTimer = setInterval(() => {
    if (!store.get('set_autonight', false)) return;
    const th = effectiveTheme();
    const root = document.documentElement;
    if (root.dataset.theme !== th) applySetting('set_theme', th);
  }, 60000);
}

export function applySetting(key, value) {
  store.set(key, value);
  const root = document.documentElement;
  switch (key) {
    case 'set_theme':
      root.dataset.theme = value;
      if (document.getElementById('theme-btn')) {
        document.getElementById('theme-btn').textContent = { 'neon-dark': '🎨', 'white-clean': '🤍', 'arcade-classic': '🕹️', 'cyberpunk': '🌆' }[value] || '🎨';
      }
      break;
    case 'set_lang':
      applyLang();
      document.dispatchEvent(new CustomEvent('langchange'));
      break;
    case 'set_animations':
      root.classList.toggle('no-anim', !value);
      break;
    case 'set_fx':
      root.classList.toggle('no-fx', !value);
      if (value) particles.start(); else particles.stop();
      break;
    case 'set_text':
      root.dataset.text = value;
      break;
    case 'set_volume':
      setVolume(value);
      break;
    case 'set_music':
      ensureAudio(); refreshMusic();
      break;
    case 'set_sfx':
      break;
    case 'set_autonight':
      applySetting('set_theme', effectiveTheme());
      break;
    case 'set_fullscreen':
      if (value) { document.documentElement.requestFullscreen?.().catch(() => {}); }
      else if (document.fullscreenElement) { document.exitFullscreen?.().catch(() => {}); }
      break;
  }
}

document.addEventListener('fullscreenchange', () => {
  const cb = document.querySelector('.set-row input[type="checkbox"]');
  if (cb) cb.checked = !!document.fullscreenElement;
});

export function applyAllSettings() {
  const defaults = {
    set_theme: 'neon-dark', set_lang: 'fr', set_animations: true, set_fx: true, set_text: 'normal',
    set_music: false, set_sfx: true, set_volume: 0.6, set_scheme: 'default',
    set_default_diff: 'normal', set_anim_speed: 1, set_quiz_time: 25, set_show_scores: true,
  };
  for (const [k, v] of Object.entries(defaults)) {
    const cur = store.get(k, null);
    applySetting(k, cur === null ? v : cur);
  }
  if (store.get('set_autonight', false)) applySetting('set_theme', effectiveTheme());
  applyLang();
  watchAutonight();
}

export function buildSettingsView(root, rerender) {
  root.innerHTML = '';
  const view = document.createElement('div');
  view.className = 'view';
  const h = document.createElement('h2');
  h.className = 'view-title';
  h.textContent = '⚙️ ' + t('set.title');
  const sub = document.createElement('p');
  sub.className = 'view-sub';
  sub.textContent = t('set.sub');
  view.append(h, sub);
  const grid = document.createElement('div');
  grid.className = 'settings-grid';

  const S = (labelKey, descKey) => {
    const r = document.createElement('div');
    r.className = 'set-row';
    const l = document.createElement('label');
    l.innerHTML = t(labelKey) + (descKey ? `<span class="desc">${t(descKey)}</span>` : '');
    r.appendChild(l);
    return r;
  };
  const toggle = (key, cur) => {
    const sw = document.createElement('label');
    sw.className = 'switch';
    sw.innerHTML = `<input type="checkbox" ${cur ? 'checked' : ''}><span class="slider"></span>`;
    sw.querySelector('input').addEventListener('change', e => {
      ensureAudio();
      applySetting(key, e.target.checked);
      document.dispatchEvent(new CustomEvent('settingschange'));
    });
    return sw;
  };
  const select = (key, cur, options) => {
    const s = document.createElement('select');
    for (const [val, label] of options) {
      const o = document.createElement('option');
      o.value = val; o.textContent = label;
      if (String(val) === String(cur)) o.selected = true;
      s.appendChild(o);
    }
    s.addEventListener('change', e => { ensureAudio(); applySetting(key, e.target.value); document.dispatchEvent(new CustomEvent('settingschange')); });
    return s;
  };

  const card = (titleKey, icon) => {
    const c = document.createElement('div');
    c.className = 'card set-card';
    const h = document.createElement('h3');
    h.textContent = `${icon} ${t(titleKey)}`;
    c.appendChild(h);
    grid.appendChild(c);
    return c;
  };

  const cur = k => store.get(k, null);

  const cApp = card('set.appearance', '');
  let r = S('set.theme'); r.appendChild(select('set_theme', cur('set_theme') ?? 'neon-dark',
    [['neon-dark', t('theme.neonDark')], ['white-clean', t('theme.whiteClean')], ['arcade-classic', t('theme.arcadeClassic')], ['cyberpunk', t('theme.cyberpunk')]]));
  cApp.appendChild(r);
  r = S('set.fullscreen'); r.appendChild(toggle('set_fullscreen', !!document.fullscreenElement));
  cApp.appendChild(r);
  r = S('set.animations'); r.appendChild(toggle('set_animations', cur('set_animations') ?? true));
  cApp.appendChild(r);
  r = S('set.fx'); r.appendChild(toggle('set_fx', cur('set_fx') ?? true));
  cApp.appendChild(r);
  r = S('set.textSize'); r.appendChild(select('set_text', cur('set_text') ?? 'normal',
    [['small', t('set.text.small')], ['normal', t('set.text.normal')], ['large', t('set.text.large')]]));
  r = S('set.autonight'); r.appendChild(toggle('set_autonight', cur('set_autonight') ?? false));
  cApp.appendChild(r);
  cApp.appendChild(r);

  const cSnd = card('set.sound', '');
  r = S('set.music'); r.appendChild(toggle('set_music', cur('set_music') ?? false));
  cSnd.appendChild(r);
  r = S('set.sfx'); r.appendChild(toggle('set_sfx', cur('set_sfx') ?? true));
  cSnd.appendChild(r);
  r = S('set.volume');
  const vol = document.createElement('input');
  vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = cur('set_volume') ?? 0.6;
  vol.addEventListener('input', () => { ensureAudio(); applySetting('set_volume', parseFloat(vol.value)); });
  vol.addEventListener('change', () => { ensureAudio(); import('./audio.js').then(a => a.sfx.good()); });
  r.appendChild(vol);
  cSnd.appendChild(r);
  r = S('set.soundScheme'); r.appendChild(select('set_scheme', cur('set_scheme') ?? 'default',
    [['default', t('set.scheme.default')], ['retro', t('set.scheme.retro')], ['soft', t('set.scheme.soft')]]));
  cSnd.appendChild(r);

  const cGp = card('set.gameplay', '');
  r = S('set.defaultDiff'); r.appendChild(select('set_default_diff', cur('set_default_diff') ?? 'normal',
    [['easy', t('diff.easy')], ['normal', t('diff.normal')], ['hard', t('diff.hard')]]));
  cGp.appendChild(r);
  r = S('set.animSpeed'); r.appendChild(select('set_anim_speed', cur('set_anim_speed') ?? 1,
    [[0.7, t('set.speed.slow')], [1, t('set.speed.normal')], [1.5, t('set.speed.fast')]]));
  cGp.appendChild(r);
  r = S('set.quizTime');
  const qt = document.createElement('input');
  qt.type = 'number'; qt.min = 5; qt.max = 90; qt.value = cur('set_quiz_time') ?? 25;
  qt.addEventListener('change', () => applySetting('set_quiz_time', Math.max(5, Math.min(90, parseInt(qt.value) || 25))));
  r.appendChild(qt);
  cGp.appendChild(r);
  r = S('set.showScores'); r.appendChild(toggle('set_show_scores', cur('set_show_scores') ?? true));
  cGp.appendChild(r);
  r = S('set.speedrun'); r.appendChild(toggle('set_speedrun', cur('set_speedrun') ?? false));
  cGp.appendChild(r);
  cGp.appendChild(S('set.keyboard', 'set.keyboardDesc'));

  const cLang = card('set.lang', '');
  r = S('set.language'); r.appendChild(select('set_lang', cur('set_lang') ?? 'fr',
    [['fr', 'Français'], ['en', 'English'], ['ar', 'العربية']]));
  cLang.appendChild(r);

  const cData = card('set.data', '');
  const dataRow = document.createElement('div');
  dataRow.className = 'btn-row';
  dataRow.style.justifyContent = 'flex-start';
  const expBtn = document.createElement('button');
  expBtn.className = 'btn ghost';
  expBtn.textContent = '⬇️ ' + t('set.export');
  expBtn.addEventListener('click', () => {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('naw_')) data[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neon-arcade-world-sauvegarde.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    import('./ui.js').then(({ toast }) => toast(t('set.exportOk')));
  });
  const impBtn = document.createElement('button');
  impBtn.className = 'btn ghost';
  impBtn.textContent = '⬆️ ' + t('set.import');
  const impInput = document.createElement('input');
  impInput.type = 'file';
  impInput.accept = 'application/json,.json';
  impInput.style.display = 'none';
  impBtn.addEventListener('click', () => { sfx.click(); impInput.click(); });
  impInput.addEventListener('change', () => {
    const f = impInput.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(rd.result);
        let n = 0;
        for (const [k, v] of Object.entries(data)) {
          if (k.startsWith('naw_') && typeof v === 'string') { localStorage.setItem(k, v); n++; }
        }
        if (!n) throw new Error('empty');
        import('./ui.js').then(({ toast }) => toast(t('set.importOk', { n })));
        setTimeout(() => location.reload(), 900);
      } catch (e) {
        import('./ui.js').then(({ toast }) => toast(t('set.importBad')));
      }
    };
    rd.readAsText(f);
  });
  dataRow.append(expBtn, impBtn, impInput);
  cData.appendChild(dataRow);

  const cMobile = card('set.mobile', 'set.mobileSub');
  const qrWrap = document.createElement('div');
  qrWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:10px;padding:8px 0;';
  qrWrap.appendChild(qrCanvas(200));
  const urlLabel = document.createElement('code');
  urlLabel.textContent = MOBILE_URL;
  urlLabel.style.cssText = 'font-size:.85rem;color:var(--muted);word-break:break-all;text-align:center;max-width:100%;';
  qrWrap.appendChild(urlLabel);
  cMobile.appendChild(qrWrap);

  const danger = document.createElement('div');
  danger.className = 'card set-card';
  danger.style.gridColumn = '1/-1';
  const resetBtn = document.createElement('button');
  resetBtn.className = 'btn danger';
  resetBtn.textContent = '🗑️ ' + t('set.reset');
  resetBtn.addEventListener('click', () => {
    import('./ui.js').then(({ confirmModal }) => {
      confirmModal(t('set.resetConfirm'), () => {
        try { Object.keys(localStorage).filter(k => k.startsWith('naw_')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
        location.reload();
      });
    });
  });
  danger.appendChild(resetBtn);
  grid.appendChild(danger);

  view.appendChild(grid);
  root.appendChild(view);
}
