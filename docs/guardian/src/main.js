// Entry: wire the page, then bring up the 3D stage (or degrade to the CSS backdrop).
import { initI18n, onLang, lang } from './i18n.js';
import { initUI, initMotionToggle } from './ui.js';
import { createStage, canUseWebGL } from './stage.js';

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const still = params.has('still');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

initI18n();
let stage = null;
let lastProgress = 0;
const ui = initUI({ onProgress: p => { lastProgress = p; stage && stage.setProgress(p); } });

function fallback() {
  root.classList.add('gd-no-webgl');
  root.classList.remove('gd-webgl');
}

async function boot() {
  if (!canUseWebGL()) return fallback();
  // Label sprites are drawn to canvas; give the brand face a brief chance to load first.
  try {
    await Promise.race([document.fonts.load("500 64px 'CR Header Jost'"), new Promise(r => setTimeout(r, 900))]);
  } catch (_) { /* fonts optional */ }
  const canvas = document.getElementById('gd-canvas');
  try {
    const mobile = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
    stage = createStage(canvas, { quality: mobile ? 0.6 : 1 });
  } catch (err) {
    console.warn('[guardian] WebGL unavailable, using CSS backdrop.', err);
    return fallback();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  root.classList.add('gd-webgl');
  stage.setLang(lang());
  onLang(l => stage.setLang(l));
  stage.setProgress(lastProgress, true);
  ui.refresh();

  const startPaused = still || reduced.matches;
  stage.setPaused(startPaused);
  const toggle = initMotionToggle(startPaused, p => stage.setPaused(p));
  reduced.addEventListener?.('change', e => { if (e.matches) toggle.set(true); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
