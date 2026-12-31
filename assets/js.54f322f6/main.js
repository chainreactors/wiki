import { arc } from './arc.js';
import { pills } from './pills.js';
import { blog } from './blog.js';
import { swarm } from './swarm.js';
import { reel } from './reel.js';
import { cy } from './cy.js';
import { cg } from './cg.js';
import { intel } from './intel.js';
import { stone } from './stone.js';
import { join } from './fission.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// 导航
const burger = $('.burger'), menu = $('#menu'), closers = []; // closers：收起下拉的办法，产品和语言各一个
const setMenu = v => { burger.setAttribute('aria-expanded', v); document.documentElement.classList.toggle('menu-open', v); };
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
const hover = matchMedia('(hover: hover) and (min-width: 960px)');
for (const drop of $$('.drop')) {
  const btn = $('button', drop), setDrop = v => btn.setAttribute('aria-expanded', v); closers.push(() => setDrop(false));
  drop.addEventListener('pointerenter', e => { if (hover.matches && e.pointerType === 'mouse') setDrop(true); });
  drop.addEventListener('pointerleave', e => { if (hover.matches && e.pointerType === 'mouse') setDrop(false); });
  btn.addEventListener('click', e => { if (hover.matches && e.detail) return setDrop(true); setDrop(btn.getAttribute('aria-expanded') !== 'true'); });
  drop.addEventListener('focusout', e => { if (!drop.contains(e.relatedTarget)) setDrop(false); });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closers.forEach(f => f()); if (burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); } } });
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

// 页脚图标的弹出框：开关是原生 popover，位置由 CSS 锚点定。这里补上鼠标悬停、小尖角，以及不支持锚点的浏览器的定位
const anchored = CSS.supports('top: anchor(bottom)') && CSS.supports('position-try-fallbacks: flip-block'), GAP = 14; // GAP 和 .pop 的内边距一致
for (const btn of $$('.soc[popovertarget]')) {
  const pop = btn.nextElementSibling, open = () => pop.matches(':popover-open'), hide = () => { if (open()) pop.hidePopover(); };
  if (!pop.showPopover) break;
  let pinned = false, mouse = false, timer;
  const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms); };
  const place = () => {
    if (!open()) return;
    const b = btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, w = pop.offsetWidth, h = pop.offsetHeight;
    if (!anchored) {
      const below = b.bottom + h <= innerHeight, above = b.top >= h;
      pop.style.position = 'fixed'; pop.style.margin = 0;
      pop.style.left = `${below || above ? Math.max(btn.parentNode.getBoundingClientRect().left - GAP, x - w / 2) : b.right}px`;
      pop.style.top = `${below ? b.bottom : above ? b.top - h : (innerHeight - h) / 2}px`;
    }
    const p = pop.getBoundingClientRect(), on = (v, max) => `${Math.min(Math.max(v - GAP, 0), max - 2 * GAP)}px`; // 尖角落在卡片朝向图标的那条边上
    pop.style.setProperty('--ax', on(x - p.left, w)); pop.style.setProperty('--ay', on(y - p.top, h));
  };
  pop.addEventListener('beforetoggle', e => { if (e.newState === 'open') requestAnimationFrame(place); else pinned = false; }); // 赶在第一帧画出来之前
  pop.addEventListener('toggle', place); // 页面在后台时上面那次不会执行
  // 滚动时，锚点的新位置要到这一帧画完才量得到，所以隔一帧再量一次
  const follow = () => { if (open()) { place(); requestAnimationFrame(() => requestAnimationFrame(place)); } };
  addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow);
  btn.addEventListener('pointerdown', e => { mouse = e.pointerType === 'mouse'; });
  btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') later(() => { if (!open()) pop.showPopover(); }, 70); });
  pop.addEventListener('pointerenter', () => clearTimeout(timer));
  for (const el of [btn, pop]) el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(() => { if (!pinned) hide(); }, 180); });
  // 鼠标悬停已经打开了，点一下是固定住，再点一下才收起；触屏和键盘走原生的开关
  btn.addEventListener('click', e => { if (!mouse || !e.detail) return; e.preventDefault(); clearTimeout(timer); if (pinned) return hide(); if (!open()) pop.showPopover(); pinned = true; });
  document.addEventListener('pointerup', e => { if (!btn.contains(e.target) && !pop.contains(e.target)) hide(); }); // iOS 18.3 以前点别处不会自动收起
}

// 光弧
for (const h of $$('[data-arc]')) arc(h);
$$('.story').forEach(swarm);
// 首页的 Logo：滚到眼前时光沿弧扫一遍，约 4 秒后停下
const orbit = $('.or');
if (orbit && !$('.hero.no-gl')) orbit.classList.add('or-lit');
if (orbit) new IntersectionObserver(([e]) => { if (e.intersectionRatio >= .25) orbit.classList.add('or-go'); else if (!e.isIntersecting) orbit.classList.remove('or-go'); }, { threshold: [0, .25] }).observe(orbit);
$$('.reel-play').forEach(reel);
$$('canvas[data-pills]').forEach(pills);
cy();
if ($('.in-hero')) intel();
if ($('.gw')) stone($('.gw'));
if ($('.jr-hero')) join($('.jr-hero'));
if ($('.bl, .po')) blog();

if ($('.cg')) cg($('.cg'));

// 复制与邮件
const say = (b, ok, form) => { const s = b.querySelector('span') || b, old = b.dataset.old ??= s.textContent; s.textContent = ok ? form.dataset.ok : form.dataset.fail; setTimeout(() => { s.textContent = old; }, 1800); };
const mailer = $('.mailer');
if (mailer) {
  const text = () => [...mailer.elements].filter(i => i.name).map(i => `${i.closest('label').firstChild.textContent.trim()}：${i.value.trim()}`).join('\n');
  const copy = async (b, s) => { try { await navigator.clipboard.writeText(s); say(b, true, mailer); } catch { say(b, false, mailer); } };
  $('[data-copy]', mailer).addEventListener('click', e => copy(e.currentTarget, e.currentTarget.dataset.copy));
  $('[data-copy-form]', mailer).addEventListener('click', e => copy(e.currentTarget, text()));
  mailer.addEventListener('submit', e => { e.preventDefault(); location.href = `mailto:${mailer.dataset.mail}?subject=${encodeURIComponent(mailer.dataset.subject)}&body=${encodeURIComponent(text())}`; });
}

// 文章目录高亮
const toc = $$('.toc a');
if (toc.length) {
  const map = new Map(toc.map(a => [document.getElementById(decodeURIComponent(a.hash.slice(1))), a]).filter(([h]) => h)), heads = [...map.keys()];
  const mark = () => { let cur = heads[0]; for (const h of heads) if (h.getBoundingClientRect().top < 140) cur = h; toc.forEach(a => a.classList.toggle('on', a === map.get(cur))); };
  let q; addEventListener('scroll', () => { q ??= requestAnimationFrame(() => { q = null; mark(); }); }, { passive: true }); mark();
}
