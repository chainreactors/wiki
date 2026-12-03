// DOM side: scroll progress, rail / HUD, header backing, reveals, motion toggle, apply desk.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
import { t, onLang } from './i18n.js';
const MAIL = 'opensource@chainreactors.ai';

export function initUI({ onProgress }) {
  const root = document.documentElement;
  const sections = $$('[data-chapter]');
  const railLinks = $$('.gd-rail a');
  const hud = $('.gd-hud'), hudIdx = $('.gd-hud-idx b'), hudName = $('.gd-hud-name'), hudBar = $('.gd-hud-bar i');
  const footer = $('.site-foot');
  let active = -1, queued = false;

  // Chapter i holds while its section fills the view, then flies to i+1 over the last 40% of it,
  // so the camera has arrived by the time the next section's heading reaches the reading line.
  function storyProgress() {
    const ref = innerHeight * 0.5;
    for (let i = sections.length - 1; i >= 0; i--) {
      const r = sections[i].getBoundingClientRect();
      if (r.top <= ref || i === 0) {
        if (i === sections.length - 1) return i;
        const f = Math.min(1, Math.max(0, (ref - r.top) / r.height));
        const k = Math.min(1, Math.max(0, (f - 0.6) / 0.4));
        return i + k;
      }
    }
    return 0;
  }

  function update() {
    queued = false;
    root.classList.toggle('gd-scrolled', scrollY > 24);
    onProgress(storyProgress());
    let a = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.45) a = i; });
    if (a !== active) {
      active = a;
      railLinks.forEach((l, i) => l.setAttribute('aria-current', String(i === a)));
      hudIdx.textContent = String(a + 1).padStart(2, '0');
      hudName.textContent = t('hud')[a];
    }
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    hudBar.style.width = (Math.min(1, scrollY / max) * 100).toFixed(1) + '%';
    const footVisible = footer.getBoundingClientRect().top < innerHeight;
    hud.classList.toggle('off', a === 4 || footVisible);
    dockCheck();
  }
  // Fade the fixed bottom-left dock (motion toggle + HUD) whenever copy scrolls underneath it.
  const motion = $('.gd-motion');
  const COPY = '.card, .panel, .perks, .sec-head, .hero-copy, .manifesto, .pledge, .belief, .steps, .channels, .foot-grid, .foot-bar, p, h1, h2, h3, li';
  function dockCheck() {
    const m = motion.getBoundingClientRect();
    const h = hud.getBoundingClientRect();
    const right = h.width && !hud.classList.contains('off') ? h.right : m.right;
    const ys = [m.top + 2, m.top + m.height / 2, m.bottom - 2];
    let hit = false;
    for (let x = m.left + 2; x <= right && !hit; x += 36) {
      for (const y of ys) {
        if (document.elementsFromPoint(x, y).some(el => !el.closest('.gd-motion, .gd-hud, .gd-stage') && el.closest(COPY) && el.closest('main, footer'))) { hit = true; break; }
      }
    }
    root.classList.toggle('gd-dock-dim', hit);
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();

  // Reveal on view
  const still = root.classList.contains('gd-still');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rv = $$('.rv');
  if (still || reduced || !('IntersectionObserver' in window)) rv.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(el => io.observe(el));
  }

  // QR: only inserted once it actually loads — never a broken-image icon.
  const qr = $('.qr');
  if (qr) {
    const img = new Image();
    img.alt = t('qrAlt');
    onLang(() => { img.alt = t('qrAlt'); });
    img.decoding = 'async';
    img.onload = () => { qr.appendChild(img); qr.classList.add('has-img'); };
    img.src = qr.dataset.src;
  }

  // Apply desk: local-only text assembly
  const toast = $('.toast');
  let toastTimer;
  const say = msg => { toast.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.textContent = ''; }, 2800); };
  async function copy(text, okMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const ta = Object.assign(document.createElement('textarea'), { value: text });
        ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove();
        if (!ok) throw new Error('copy');
      }
      say(okMsg);
    } catch (_) { say(t('copyFail')); }
  }
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b.dataset.copy, t('copiedMail')(b.dataset.copy))));

  const form = $('.apply-form'), mailto = $('#mailto');
  const field = n => form.elements[n].value.trim();
  function compose() {
    const name = field('name');
    const labels = t('fields'), empty = t('empty');
    const text = [
      t('mailHead'),
      '',
      ...['name', 'url', 'desc', 'contact'].map((k, i) => labels[i] + (field(k) || empty)),
    ].join('\n');
    const subject = t('subject')(name);
    mailto.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    return text;
  }
  form.addEventListener('input', compose);
  form.addEventListener('submit', e => e.preventDefault());
  $('#copy-app').addEventListener('click', () => copy(compose(), t('copiedApp')(MAIL)));
  compose();
  onLang(() => { compose(); toast.textContent = ''; active = -1; update(); });

  return { refresh: update };
}

export function initMotionToggle(initialPaused, onChange) {
  const btn = $('.gd-motion'), label = $('span', btn);
  let paused = initialPaused;
  const sync = () => {
    btn.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? t('resume') : t('pause');
  };
  btn.addEventListener('click', () => { paused = !paused; sync(); onChange(paused); });
  onLang(sync);
  sync();
  return { set(v) { paused = v; sync(); onChange(v); } };
}
