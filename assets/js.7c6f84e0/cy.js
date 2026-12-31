// CYBER 页的动态：首屏动画的标签和时钟（画面由 src/cyber/stage.mjs 画）、四个模块的圆环和录像，还有下面功能卡里的小界面。小界面的画面只由时钟决定：每个元素在 HTML 里写明自己何时出现（见 src/cyber/ui.mjs），
// 这里按当前毫秒数把整个场景摆到位。所以暂停、切后台都不会乱。
const still = matchMedia('(prefers-reduced-motion: reduce)');
const all = (r, s) => [...r.querySelectorAll(s)];
let held = false; const wake = new Set();
// 暂停是整页一起停：首屏动画、录像、小界面共用一个开关，页面上的几个按钮跟着变
const word = (b, off) => { b.querySelector('span').textContent = off ? b.dataset.off : b.dataset.on; b.classList.toggle('is-held', off); };
const pause = x => { held = x; if (!still.matches) all(document, '.cy-hold').forEach(b => word(b, held)); wake.forEach(f => f()); };

// 一个场景：render(ms) 摆出那一刻的画面，render(END) 就是完成状态。END 是有限的大数，才能小于「永不消失」的 Infinity
const END = 1e9;
function scene(root) {
  const set = [], last = new Map();
  const put = (k, v, f) => { if (last.get(k) !== v) { last.set(k, v); f(v); } };
  for (const e of all(root, '[data-in], [data-out]')) {
    const a = +(e.dataset.in ?? 0), b = +(e.dataset.out ?? Infinity), k = {};
    set.push(ms => put(k, ms >= a && ms < b, v => { e.classList.toggle('off', !v); e.classList.toggle('here', v); }));
  }
  for (const e of all(root, '[data-mark]')) for (const m of e.dataset.mark.split(' ')) {
    const [name, when] = m.split('@'), [a, b = Infinity] = when.split('-').map(Number), k = {};
    set.push(ms => put(k, ms >= a && ms < b, v => e.classList.toggle(name, v)));
  }
  for (const e of all(root, '[data-num]')) {
    const s = e.dataset.num.split(';').map(x => { const i = x.indexOf('|'); return [+x.slice(0, i), x.slice(i + 1)]; }), k = {};
    set.push(ms => put(k, s.findLast(x => x[0] <= ms)?.[1] ?? s[0][1], v => { e.textContent = v; }));
  }
  for (const e of all(root, '[data-type]')) {
    const [a, b] = e.dataset.type.split('-').map(Number), c = Array.from(e.textContent), rest = document.createElement('span'), k = {}, h = {};
    rest.className = 'cy-rest'; e.textContent = ''; const live = e.appendChild(document.createTextNode('')); e.append(rest);
    set.push(ms => {
      put(k, Math.round(Math.min(1, Math.max(0, (ms - a) / (b - a))) * c.length), i => { live.data = c.slice(0, i).join(''); rest.textContent = c.slice(i).join(''); e.classList.toggle('empty', !i); });
      put(h, ms >= a - 300 && ms < b + 500, v => e.classList.toggle('typing', v));
    });
  }
  for (const e of all(root, '[data-bar]')) {
    const [a, b] = e.dataset.bar.split('-').map(Number), k = {};
    set.push(ms => put(k, Math.round(Math.min(1, Math.max(0, (ms - a) / (b - a))) * 500) / 500, v => e.style.setProperty('--p', v)));
  }
  // 会用到尺寸的两样：跟随滚动、光标
  const follow = root.querySelector('[data-follow]'), cur = root.querySelector('[data-cur]');
  const box = cur?.parentElement;
  const curAt = cur?.dataset.cur.split(';').map(x => { const [ms, to] = x.split('|'); return [+ms, to]; });
  const layout = ms => {
    if (follow) follow.firstElementChild.style.transform = `translateY(${-Math.max(0, all(follow, '.cy-row:not(.off)').reduce((h, r) => h + r.firstElementChild.scrollHeight, 0) - follow.clientHeight + 20)}px)`;
    if (cur) {
      const to = curAt.findLast(p => p[0] <= ms)[1], name = to.replace('!', ''), pc = name.match(/^(\d+)% (\d+)%$/), b = box.getBoundingClientRect();
      let x, y; if (pc) { x = b.width * pc[1] / 100; y = b.height * pc[2] / 100; } else { const r = box.querySelector(`[data-t="${name}"]`).getBoundingClientRect(); x = r.left - b.left + Math.min(r.width * .5, 220); y = r.top - b.top + r.height * .55; }
      cur.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; cur.classList.toggle('tap', to.endsWith('!'));
    }
  };
  const marks = [...new Set([0, ...(curAt ?? []).map(p => p[0]), ...(follow ? all(follow, '[data-in], [data-out]').flatMap(e => [e.dataset.in, e.dataset.out].filter(Boolean).map(Number)) : [])])].sort((a, b) => a - b), at = {};
  const render = ms => { for (const f of set) f(ms); if (follow || cur) put(at, marks.findLast(m => m <= ms) ?? 0, () => layout(ms)); };
  return { root, render, resize: ms => { layout(ms); }, dur: +root.dataset.cyLoop,
    rewind() { root.classList.add('snap'); render(0); void root.offsetWidth; requestAnimationFrame(() => root.classList.remove('snap')); } };
}

// 时钟：只在看得见、没暂停时走
function clock(host, tick) {
  let seen = false, last = 0, raf = 0;
  const go = now => { raf = 0; if (!on()) return; tick(Math.min(now - last, 120) * (+host.dataset.rate || 1)); last = now; raf = requestAnimationFrame(go); };
  const on = () => seen && !held && !document.hidden && !still.matches;
  const kick = () => { if (on() && !raf) { last = performance.now(); raf = requestAnimationFrame(go); } };
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; kick(); }, { threshold: .15 }).observe(host);
  document.addEventListener('visibilitychange', kick); wake.add(kick);
}

function loop(root) {
  const s = scene(root); let ms = 0;
  const start = () => { ms = 0; still.matches ? s.render(END) : s.rewind(); };
  new ResizeObserver(() => s.resize(still.matches ? END : ms)).observe(root);
  still.addEventListener('change', start); start();
  clock(root, d => { ms += d; if (ms >= s.dur) { ms = 0; s.rewind(); } else s.render(ms); });
}

// 首屏：五个标签和一段动画。看得见、没暂停时才走；默认五段轮着演，点了标签就只循环那一段
function show(root) {
  const tabs = all(root, '[role=tab]'), panel = root.querySelector('[role=tabpanel]'), caps = all(root, '.cy-cap [data-n]'), btn = root.querySelector('.cy-hold');
  let i = 0, own = false, seen = false, raf = 0, last = 0, fresh = true; // fresh：这一段还没开始演
  const on = () => root.stage && seen && !held && !document.hidden && !still.matches;
  const bar = p => tabs[i].style.setProperty('--p', p.toFixed(4));
  const go = now => {
    raf = 0; if (!on()) return; if (fresh) { fresh = false; root.stage.play(i); }
    const end = root.stage.step(Math.min(Math.max(now - last, 0), 100)); last = now; bar(root.stage.at);
    if (end) own ? root.stage.play(i) : pick((i + 1) % tabs.length); raf ||= requestAnimationFrame(go);
  };
  // 停着的时候换标签，直接摆出那一段的完整画面
  const run = () => { if (on()) { if (!raf) { last = performance.now(); raf = requestAnimationFrame(go); } } else if (root.stage && fresh && (held || still.matches)) { root.stage.hold(i); bar(1); fresh = still.matches; } };
  const pick = (n, focus) => {
    i = n; fresh = true; panel.setAttribute('aria-labelledby', tabs[n].id); caps.forEach((p, k) => { p.hidden = k !== n; });
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === n); t.tabIndex = k === n ? 0 : -1; t.style.setProperty('--p', root.stage ? 0 : 1); }); if (focus) tabs[n].focus({ preventScroll: true }); run();
  };
  const choose = (n, focus) => { own = true; pick(n, focus); history.replaceState(null, '', `#${tabs[n].dataset.mod}`); };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => choose(k));
    t.addEventListener('keydown', e => { const n = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n != null) { e.preventDefault(); choose((n + tabs.length) % tabs.length, true); } });
  });
  // 直达链接：/cyber/#bot 打开就切到 Bot。早先的 #attack、#cy-t-board 这类锚点都算 AI Swarm，#ctem 算资产梳理，#soon 是还不能用的后渗透。刷新或后退时浏览器会回到原来的位置，只切标签，不再滚动
  const jump = stay => {
    const h = location.hash.slice(1), old = /^cy-[tp]-/.test(h), q = h.replace(/^cy-[tp]-/, ''), k = tabs.findIndex(t => t.dataset.mod === ({ attack: 'swarm', ctem: 'assets' }[q] ?? q)), n = k < 0 && old ? 0 : k; if (n < 0) return;
    own = true; pick(n); if (!stay) root.scrollIntoView({ behavior: 'instant', block: 'start' });
  };
  addEventListener('hashchange', () => jump());
  btn.addEventListener('click', () => pause(!held));
  const reset = () => { btn.hidden = !root.stage || still.matches; if (still.matches) fresh = true; run(); };
  root.addEventListener('stage', () => { tabs[i].style.setProperty('--p', 0); reset(); });
  still.addEventListener('change', reset); document.addEventListener('visibilitychange', run); wake.add(run);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; run(); }, { threshold: .15 }).observe(root); reset();
  jump(performance.getEntriesByType('navigation')[0]?.type !== 'navigate');
}

// 循环里的录像：进画面才下载和播放，播起来之前露着封面图。要求减少动态时不自动播，按钮由用户自己点。
// 手动翻页（点画面、点按钮、左右滑、方向键）：先把眼前的画面拍进画布盖在上面，新一页解出来了才掀开，所以没下载完也不会白屏或闪黑。暂停时停在那一页演完的样子，再播就从那一页开头走
function clip(fig) {
  const q = s => fig.querySelector(s), shot = q('.cy-shot'), v = q('video'), img = q('img'), btn = q('.cy-hold'), next = q('.cy-next'), say = q('[aria-live]'), bars = all(fig, '.cy-pages i');
  const nums = s => s.split(' ').map(Number), at = nums(v.dataset.at), rest = nums(v.dataset.rest), cover = nums(v.dataset.cover), n = at.length, tall = matchMedia('(max-width: 820px)');
  const old = document.createElement('canvas'), edge = document.createElement('i'); old.hidden = true; edge.className = 'cy-edge'; shot.append(old, edge);
  let seen = false, asked = false, page = -1, to = 0, turn = 0, parked = false, raf = 0, slow = 0, moves = []; // turn：正在翻，1 往后、-1 往前；parked：暂停时翻过来停着的
  const live = () => (still.matches ? asked : !held);

  const label = () => next.setAttribute('aria-label', next.dataset.say.replace('#', (page + 1) % n + 1));
  const mark = (k, p = 1) => { // 现在第几页、这一页走了多少。按钮正聚焦时不跟着自动播放改名字，免得读屏软件一直念
    if (k !== page) { page = k; bars.forEach((b, i) => b.classList.toggle('now', i === k)); if (document.activeElement !== next) label(); }
    bars[k].style.setProperty('--p', p.toFixed(3));
  };
  const front = () => { parked = false; v.classList.remove('on'); mark(cover[+tall.matches]); }; // 露出封面图
  const load = () => { const src = tall.matches ? v.dataset.tall : v.dataset.wide; if (v.getAttribute('src') !== src) { if (!turn) front(); v.preload = 'auto'; v.src = src; } };
  const aim = () => { if (v.readyState) v.currentTime = to; };
  const run = () => {
    if (!seen || document.hidden || !live()) return v.pause();
    load(); if (parked) { parked = false; to = at[page]; aim(); }
    v.play().catch(e => { if (e.name === 'NotAllowedError') still.matches ? 0 : pause(true); }); // 手机省电模式不许自动播放，留给用户自己点
  };
  const tick = () => {
    raf = 0; if (v.paused) return;
    if (!turn) { const t = v.currentTime, end = v.duration || at[n - 1] + 2, k = at.findLastIndex(a => t >= a - .2); t > end - .2 ? mark(0, 0) : mark(k, Math.min(1, Math.max(0, (t - at[k]) / ((at[k + 1] ?? end) - at[k])))); } // 首尾也是淡入淡出，最后 0.2 秒已经是第一页
    raf = requestAnimationFrame(tick);
  };

  const freeze = () => {
    moves.forEach(m => m.cancel()); const src = v.classList.contains('on') ? v : img, b = shot.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (src === img && !img.naturalWidth) return; old.width = b.width * d; old.height = b.height * d; old.getContext('2d').drawImage(src, 0, 0, old.width, old.height); old.hidden = false;
  };
  const jump = (k, dir) => {
    if (!turn) freeze(); turn = dir; k = (k + n) % n; parked = !live(); to = (parked ? rest : at)[k];
    v.style.transition = 'none'; load(); mark(k, +parked); label(); say.textContent = say.dataset.say.replace('#', k + 1) + bars[k].dataset.name;
    clearTimeout(slow); slow = setTimeout(() => fig.classList.add('wait'), 160); aim(); run();
  };
  const settle = () => { turn = 0; clearTimeout(slow); fig.classList.remove('wait'); };
  const open = () => {
    if (!turn || v.seeking) return; const on = turn > 0, o = { duration: 460, easing: 'cubic-bezier(.3, 0, .1, 1)' }; settle(); v.classList.add('on'); if (old.hidden) return; if (still.matches) { old.hidden = true; return; }
    const m = moves = [old.animate({ clipPath: ['inset(0)', on ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)'] }, { ...o, fill: 'forwards' }), edge.animate({ transform: on ? ['translateX(100%)', 'translateX(0)'] : ['translateX(0)', 'translateX(100%)'], opacity: [1, 1, 0] }, o), v.animate({ transform: [`translateX(${on ? 3 : -3}%)`, 'none'] }, o)];
    const end = () => { if (m === moves && !turn) old.hidden = true; }; m[0].finished.then(end, () => {}); setTimeout(end, 700); // 页面被挡住时动画会停，到点也要收走
  };
  v.addEventListener('loadedmetadata', () => { if (turn) aim(); });
  v.addEventListener('seeked', () => { if (!turn) return; let done = false; const f = () => { if (!done) { done = true; open(); } }; v.requestVideoFrameCallback?.(f); setTimeout(f, 90); }); // 跳到了还要等这一帧真的画出来
  v.addEventListener('playing', () => { v.classList.add('on'); raf ||= requestAnimationFrame(tick); });
  v.addEventListener('error', () => { settle(); old.hidden = true; v.removeAttribute('src'); front(); }); // 没下载成：回到封面图，下次点再试

  let x = null, y = 0, slid = false;
  shot.addEventListener('pointerdown', e => { slid = false; x = e.pointerType === 'mouse' ? null : e.clientX; y = e.clientY; });
  shot.addEventListener('pointerup', e => { if (x == null) return; const dx = e.clientX - x, dir = dx < 0 ? 1 : -1; x = null; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - y) * 1.5) { slid = true; jump(page + dir, dir); } });
  shot.addEventListener('click', () => { if (!slid) jump(page + 1, 1); slid = false; });
  next.addEventListener('click', () => jump(page + 1, 1)); next.addEventListener('focus', label);
  fig.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); jump(page + d, d); } });

  const reset = () => { asked = false; btn.hidden = false; word(btn, still.matches || held); if (still.matches || page < 0) front(); run(); };
  btn.addEventListener('click', () => { if (!still.matches) return pause(!held); asked = !asked; word(btn, !asked); run(); });
  tall.addEventListener('change', () => { settle(); old.hidden = true; if (v.hasAttribute('src')) { v.removeAttribute('src'); v.load(); } front(); run(); }); // 换了版式就换一个文件，从封面重新来
  still.addEventListener('change', reset); document.addEventListener('visibilitychange', run); wake.add(run);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; run(); }, { threshold: .35 }).observe(fig);
  next.hidden = bars[0].parentElement.hidden = false; shot.classList.add('can'); reset();
}

// 四个模块的圆环：滚到哪一站，光就走到哪一段。减少动态时整圈亮着
function ring(root) {
  const legs = all(root, '.cy-leg'), face = root.querySelector('.cy-ring'); let raf = 0;
  const draw = () => {
    raf = 0; if (still.matches) { delete root.dataset.at; face.style.removeProperty('--a'); return; }
    const r = legs.map(l => l.getBoundingClientRect()), f = face.getBoundingClientRect(), stacked = f.bottom <= r[0].top, mid = innerHeight * .56; let k, p;
    if (stacked) { const x = Math.min(4, Math.max(0, (innerHeight * .82 - f.top) / (innerHeight * .66) * 4)); k = Math.min(3, Math.floor(x)); p = x - k; } // 手机上圆环排在文字上面，跟着自己进入屏幕的位置转
    else { k = Math.max(0, r.findLastIndex(x => x.top <= mid)); p = Math.min(1, Math.max(0, (mid - r[k].top) / r[k].height / .86)); }
    face.style.setProperty('--a', `${Math.max(20, (k + p) * 90).toFixed(1)}deg`);
    const at = k === legs.length - 1 && p >= 1 ? 'all' : String(k); if (root.dataset.at !== at) root.dataset.at = at;
  };
  const ask = () => { raf ||= requestAnimationFrame(draw); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); still.addEventListener('change', ask); draw();
}

export function cy() {
  all(document, '[data-cy-show]').forEach(show);
  all(document, '[data-cy-ring]').forEach(ring);
  all(document, '[data-cy-clip]').forEach(clip);
  all(document, '[data-cy-loop]').forEach(loop);
}
