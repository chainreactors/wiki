// CyberGuard 页的动态：首屏的真实录像，和下面的原理示意。示意图在 HTML 里已经是完成状态，这里把它拨回开头再按步骤演一遍
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const all = (r, s) => [...(r.matches(s) ? [r] : []), ...r.querySelectorAll(s)];
const spans = s => s.split(',').map(p => { const [a, b] = p.split('-'); return [+a, b ? +b : Infinity]; });
const within = (r, n) => r.some(([a, b]) => n >= a && n < b);

// 一个场景：data-steps 是每一步的时长，元素按 data-at / data-cls 出现和变化
function scene(el) {
  const ms = el.dataset.steps.split(',').map(Number), end = ms.length - 1, total = ms.reduce((a, b) => a + b, 0);
  const shown = all(el, '[data-at]').map(e => [e, spans(e.dataset.at)]);
  const marks = all(el, '[data-cls]').flatMap(e => e.dataset.cls.split(' ').filter(Boolean).map(p => { const i = p.lastIndexOf(':'); return [e, p.slice(i + 1), spans(p.slice(0, i))]; }));
  let n = -1, t = 0;
  const go = k => { n = k; for (const [e, r] of shown) e.classList.toggle('cg-off', !within(r, k)); for (const [e, c, r] of marks) e.classList.toggle(c, within(r, k)); };
  const cut = k => { el.classList.add('cg-cut'); go(k); void el.offsetWidth; el.classList.remove('cg-cut'); }; // 不带过渡地跳过去
  return {
    reset() { t = 0; cut(0); }, finish() { t = total; cut(end); },
    tick(dt) { t += dt; let k = 0, s = t; while (k < end && s >= ms[k]) s -= ms[k++]; if (k !== n) go(k); return t >= total; },
  };
}

// 录像上方的一排标签：点选、方向键、把选中的滚到中间。pick(k, mine) 里的 mine 表示是用户自己选的
function strip(box, pick) {
  const list = box.querySelector('[role=tablist]'), tabs = [...list.querySelectorAll('[role=tab]')]; let i = 0;
  const go = (k, mine) => {
    tabs[i].lastElementChild.style.transform = ''; i = k;
    tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === k); b.tabIndex = j === k ? 0 : -1; });
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tabs[k].offsetLeft - (list.clientWidth - tabs[k].offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
    pick(k, mine);
  };
  tabs.forEach((b, k) => b.addEventListener('click', () => go(k, true)));
  list.addEventListener('keydown', e => {
    const k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (k === undefined) return;
    e.preventDefault(); go((k + tabs.length) % tabs.length, true); tabs[i].focus();
  });
  return { tabs, panels: tabs.map(b => document.getElementById(b.getAttribute('aria-controls'))), next: () => go((i + 1) % tabs.length), bar: v => { tabs[i].lastElementChild.style.transform = `scaleX(${v})`; } };
}

// 首屏的录像。只有当前标签、看得见、没暂停时才下载和播放；播起来之前露着封面图。窄屏换竖版，减少动态时只有封面
function film(box, held, pause) {
  const tall = matchMedia('(max-width: 820px)'); let i = 0, mine = false, seen = false, raf = 0;
  const { tabs, panels, next, bar } = strip(box, (k, own) => {
    mine ||= own; if (k !== i) { const v = vids[i]; v.pause(); v.classList.remove('is-on'); if (v.currentSrc) v.currentTime = 0; }
    i = k; panels.forEach((p, j) => { p.hidden = j !== k; }); for (const c of caps) c.hidden = c.dataset.for !== tabs[k].id; run();
  });
  const vids = panels.map(p => p.querySelector('video')), caps = [...box.querySelectorAll('[data-for]')];
  const run = () => {
    const v = vids[i], src = tall.matches ? v.dataset.tall : v.dataset.wide;
    if (!seen || held() || document.hidden || calm.matches) { v.pause(); return; }
    if (v.getAttribute('src') !== src) { v.classList.remove('is-on'); v.src = src; }
    v.play().catch(e => { if (e.name === 'NotAllowedError') pause(true); }); // 手机省电模式不许自动播放，留给用户自己点
  };
  const step = () => { const v = vids[i]; raf = 0; bar(v.currentTime / v.duration || 0); if (!v.paused) raf = requestAnimationFrame(step); };
  vids.forEach((v, k) => {
    v.addEventListener('playing', () => { v.classList.add('is-on'); raf ||= requestAnimationFrame(step); });
    v.addEventListener('ended', () => { if (k !== i) return; if (mine) { v.currentTime = 0; run(); } else next(); }); // 用户自己选过标签以后只重播当前这段
  });
  const reset = () => { for (const v of vids) v.classList.remove('is-on'); bar(0); run(); };
  calm.addEventListener('change', reset); tall.addEventListener('change', reset); document.addEventListener('visibilitychange', run);
  new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }, { threshold: 0.15 }).observe(panels[0].parentElement);
  return run;
}

export function cg(root) {
  // 原理示意共用一个时钟。标签页切到后台时 rAF 停住，回来后单帧最多补 80 毫秒，不会跳步
  const seen = new Set(); let raf = 0, last = 0, paused = false;
  const idle = () => !seen.size || paused || calm.matches;
  const loop = now => { if (idle()) { raf = 0; return; } const dt = Math.min(now - last, 80); last = now; for (const p of seen) p.tick(dt); raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf && !idle()) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const players = new Map(), eye = new IntersectionObserver(list => { for (const e of list) { const p = players.get(e.target); e.isIntersecting ? seen.add(p) : seen.delete(p); } wake(); }, { threshold: 0.2 });
  const watch = (el, p) => { players.set(el, p); calm.matches ? p.finish() : p.reset(); eye.observe(el); };

  for (const el of root.querySelectorAll('[data-cg-loop]')) { const s = scene(el); watch(el, { ...s, tick: dt => { if (s.tick(dt)) s.reset(); } }); }

  // 暂停按钮在录像下面，管全页的录像和示意图
  const btn = root.querySelector('[data-cg-pause]');
  const pause = x => { paused = x; root.classList.toggle('is-paused', x); btn.setAttribute('aria-pressed', x); wake(); run(); };
  const run = film(root.querySelector('[data-cg-film]'), () => paused, pause);
  btn.addEventListener('click', () => pause(!paused));
  calm.addEventListener('change', () => { for (const p of players.values()) calm.matches ? p.finish() : p.reset(); wake(); });

  // 放行门槛
  const seg = [...root.querySelectorAll('.cg-seg button')];
  for (const b of seg) b.addEventListener('click', () => { for (const x of seg) { const on = x === b; x.setAttribute('aria-pressed', on); document.getElementById(x.getAttribute('aria-controls')).hidden = !on; } });

  // 判定耗时：进度条按真实毫秒数走
  const race = root.querySelector('[data-cg-race]'), again = race.querySelector('.cg-replay');
  const rerun = () => { race.classList.add('is-ready'); void race.offsetWidth; race.classList.remove('is-ready'); };
  if (!calm.matches) {
    race.classList.add('is-ready'); again.hidden = false; again.addEventListener('click', rerun);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(rerun, 350); } }, { threshold: 0.3 }).observe(race);
  }
}
