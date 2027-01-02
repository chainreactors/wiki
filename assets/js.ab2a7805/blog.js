import { seek } from './arc.js';
import { pace, compiled, later } from './pace.js';

// 文章列表：分类和搜索，状态写进地址栏，方便分享和后退；指到哪一行，右边的黑里就亮出哪一篇的题图
export function blog() { if (document.querySelector('.bl')) index(); if (document.querySelector('.po')) post(); const live = document.querySelector('.bl-lead [data-live]'); if (live) lead(live); }

function index() {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const box = $('.bl'), items = $$('.bl-index li'), tabs = $$('.bl-bar a'), years = $$('.bl-year'), none = $('.bl-none'), field = $('.bl-find input'), say = $('.bl [role=status]');
  const read = () => { const q = new URLSearchParams(location.search); return { cat: q.get('cat') || '', q: (q.get('q') || '').trim() }; };
  const url = ({ cat, q }) => { const s = new URLSearchParams(); if (cat) s.set('cat', cat); if (q) s.set('q', q); return location.pathname + (s.size ? '?' + s : ''); };
  const show = ({ cat, q }) => {
    const word = q.toLowerCase().split(/\s+/).filter(Boolean), known = !cat || tabs.some(a => a.dataset.cat === cat); let n = 0;
    for (const li of items) { const ok = (!cat || li.dataset.cat === cat) && word.every(w => li.dataset.k.includes(w)); li.hidden = !ok; n += ok; }
    box.classList.toggle('is-cut', !!(cat || q)); // 没有筛选时，头条已经在上面，清单里不重复
    for (const y of years) y.hidden = !y.querySelector('li:not([hidden])');
    for (const a of tabs) a.dataset.cat === cat ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    none.hidden = n > 0; const text = known ? say.dataset.none.replace('#', q) : say.dataset.nocat; none.querySelector('b').textContent = text; say.textContent = n ? say.dataset.say.replace('#', n) : text;
    if (field.value.trim() !== q) field.value = q; dark();
  };
  const dock = smooth => { const y = box.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav')); if (smooth ? Math.abs(scrollY - y) > 2 : scrollY < y) scrollTo({ top: y, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' }); };
  const plain = e => e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
  box.addEventListener('click', e => { const a = e.target.closest('a[data-cat]'); if (!a || plain(e)) return; e.preventDefault(); const s = { cat: a.dataset.cat, q: a.closest('.bl-none') ? '' : field.value.trim() }; if (url(s) !== location.pathname + location.search) history.pushState(null, '', url(s)); show(s); dock(true); if (a.closest('.bl-none')) tabs[0].focus({ preventScroll: true }); else a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  field.addEventListener('input', () => { const s = { cat: read().cat, q: field.value.trim() }; history.replaceState(null, '', url(s)); show(s); dock(false); });
  field.form.addEventListener('submit', e => { e.preventDefault(); field.blur(); });
  addEventListener('popstate', () => show(read()));

  // 题图：两张图轮流淡入
  const pics = $$('.bl-stage img'), cap = $('.bl-stage figcaption'), wide = matchMedia('(min-width: 960px)'); let cur = 0, want = null, on = null;
  function dark() { want = null; on?.classList.remove('on'); on = null; box.classList.remove('is-lit'); pics.forEach(p => p.classList.remove('on')); }
  const lit = async row => {
    if (row === on || !row.dataset.art || !wide.matches) return; on?.classList.remove('on'); on = row; row.classList.add('on'); want = row.dataset.art; box.classList.add('is-lit'); cap.textContent = row.dataset.note;
    const next = pics[1 - cur], src = want; if (pics[cur].getAttribute('src') === src) { pics[cur].classList.add('on'); next.classList.remove('on'); return; }
    if (next.getAttribute('src') !== src) next.src = src; try { await next.decode(); } catch { return; } if (want !== src) return; pics[cur].classList.remove('on'); next.classList.add('on'); cur = 1 - cur;
  };
  const list = $('.bl-index');
  list.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const r = e.target.closest('.bl-row'); r ? lit(r) : dark(); });
  list.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') dark(); });
  list.addEventListener('focusin', e => { const r = e.target.closest('.bl-row'); if (r?.matches(':focus-visible')) lit(r); }); list.addEventListener('focusout', e => { if (!list.contains(e.relatedTarget)) dark(); });

  show(read()); if (location.search && performance.getEntriesByType('navigation')[0]?.type === 'navigate' && box.classList.contains('is-cut')) dock(false);
}

// 剪贴板接口不让用时（旧浏览器、非 https），退回到选中再复制
async function copy(pre) {
  try { await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, '')); return true; } catch { const s = getSelection(); s.selectAllChildren(pre); const ok = document.execCommand('copy'); s.removeAllRanges(); return ok; }
}

// 文章页：手机目录、代码复制、图片放大。目录高亮在 main.js 里
function post() {
  const po = document.querySelector('.po'), $$ = s => [...po.querySelectorAll(s)], fold = po.querySelector('.po-fold');
  if (fold) {
    const map = $$('.po-fold li a').map(a => [document.getElementById(decodeURIComponent(a.hash.slice(1))), a]).filter(([h]) => h), now = fold.querySelector('summary span'); let q;
    const mark = () => { let cur = null; for (const m of map) if (m[0].getBoundingClientRect().top < 150) cur = m; now.textContent = cur ? cur[1].textContent : ''; for (const [, a] of map) a.classList.toggle('on', a === cur?.[1]); };
    addEventListener('scroll', () => { q ??= requestAnimationFrame(() => { q = null; mark(); }); }, { passive: true }); mark();
    fold.addEventListener('click', e => { if (e.target.closest('li a')) fold.open = false; }); document.addEventListener('click', e => { if (!fold.contains(e.target)) fold.open = false; });
    fold.addEventListener('keydown', e => { if (e.key === 'Escape' && fold.open) { fold.open = false; fold.querySelector('summary').focus(); } });
  }
  for (const box of $$('.highlight')) {
    const pre = box.querySelector('pre'), b = document.createElement('button'); b.className = 'po-copy'; b.type = 'button'; b.textContent = '复制';
    b.addEventListener('click', async () => { b.textContent = await copy(pre) ? '已复制' : '复制失败'; setTimeout(() => { b.textContent = '复制'; }, 1600); }); box.append(b);
    if (pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0; // 能横向滚动的代码块，键盘也要能滚
  }
  // 比版面宽的图可以点开看原尺寸
  const big = document.createElement('dialog'), close = document.createElement('button'), full = new Image(); big.className = 'po-zoomed'; close.type = 'button'; close.setAttribute('aria-label', '关闭大图'); close.append(full); big.append(close); po.append(big); close.addEventListener('click', () => big.close()); big.addEventListener('close', () => full.removeAttribute('src'));
  for (const img of $$('.prose img')) { if (img.closest('a') || +img.getAttribute('width') <= 800) continue; const b = document.createElement('button'); b.type = 'button'; b.className = 'po-zoom'; b.setAttribute('aria-label', '放大图片' + (img.alt ? '：' + img.alt : '')); img.replaceWith(b); b.append(img); b.addEventListener('click', () => { full.src = img.currentSrc || img.src; full.alt = img.alt; big.showModal(); }); }
}

// 头条的图动起来：光柱从地平线上由左到右升起，停在静止图的样子，然后缓慢起伏；偶尔有光点顺着某一根走上去。
// 不另画一套：地平线以上按高度拉伸原图，所以每一帧都和静止图接得上。光柱的位置来自 tools/art/motion.json
const LIFT = `
uniform highp vec4 H; uniform highp float G, W, T; uniform highp vec2 P, L;
highp float lean(highp float x) { return L.x + L.y * (x - .5); }
highp float hz(highp float x) { x -= .5; return H.x + x * (H.y + x * (H.z + x * x * H.w)); }
highp float lift(highp float x) { highp float k = clamp((G - .1 - x * .9 - .1 * sin(x * 9. + 1.)) / 1.5, 0., 1.), d = (x - P.x) * 8.; k = 1. - pow(1. - k, 3.2);
  return mix(.1, 1., k) * (1. + W * (.055 * sin(x * 6.5 - T * .62) + .035 * sin(x * 15. + T * .47 + 1.7)) + P.y * .06 * exp(-d * d)); }`;
const PIC = [`#version 300 es
in vec2 q; out vec2 v; void main() { v = vec2(q.x * .5 + .5, .5 - q.y * .5); gl_Position = vec4(q, 0., 1.); }`, `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D I; ${LIFT}
const vec3 INK = vec3(17., 18., 20.) / 255.;
float bell(float x) { return exp(-x * x); }
void main() {
  float y0 = hz(v.x), h = y0 - v.y, s = lift(v.x), up = step(0., h); vec3 c = vec3(0.);
  if (h > 0.) {
    float px = fwidth(v.y) / s, x = v.x + lean(v.x) * (h / s - h); // 补偿倾斜
     int n = s < .8 ? 6 : 1; for (int i = 0; i < n; i++) { float y = y0 - h / s + (float(i) - float(n - 1) * .5) / float(n) * px; c += max(textureLod(I, vec2(x, y), 0.).rgb - INK, 0.) * smoothstep(-.001, .09 * clamp((1. - s) * 6., 0., 1.), y); } c *= smoothstep(0., .02 * clamp((1. - s) * 6., 0., 1.) + 1e-4, min(x, 1. - x)) / float(n); // 图外面没有内容，靠边淡出
    c *= mix(vec3(1., .46, .16), vec3(1.), smoothstep(.15, .85, s)); // 刚冒出来是烧红的，长高才变白
    c *= 1. + W * (.20 * sin(v.x * 5.3 - T * .8) + .12 * sin(v.x * 12. + T * .55)) + P.y * .5 * bell((v.x - P.x) * 8.);
  } else c = max(textureLod(I, vec2(v.x + W * .0012 * sin(v.y * 160. + T * 1.3) * clamp(-h * 14., 0., 1.), v.y), 0.).rgb - INK, 0.) * (1. + W * .22 * sin(v.x * 7. - v.y * 9. - T * .6));
  float front = (G - .1) / .9, run = .5 + .62 * sin(T * .21 - 1.1), near = bell(h / .0055) + .22 * bell(h / .03);
  vec3 hot = vec3(1., .60, .38) * near * (.7 * bell((v.x - front) / .09) + .42 * W * bell((v.x - run) / .11));
  o = vec4(1. - (1. - min(INK + c, 1.)) * (1. - min(hot, 1.)), 1.);
}`];
const DOT = [`#version 300 es
in vec4 a; in vec3 b; out vec2 k; uniform highp vec2 S; ${LIFT}
void main() {
  float len = a.y - a.w, rise = 1.5 + 2.2 * len, u = fract(T / b.y + b.x) * b.y / rise - b.z * .0035 / len, e = 1. - pow(1. - clamp(u, 0., 1.), 1.7), x = mix(a.x, a.z, e), y0 = hz(x), y1 = y0 - mix(a.y, a.w, e), s = y1 > 0. ? lift(x) : 1., y = y0 - y1 * s; x -= lean(x) * y1 * (1. - s);
  float on = step(0., u) * smoothstep(0., .12, u) * (b.z < .5 ? u < 1. ? 1. : 1.5 * exp(-(u - 1.) * 5.) : step(u, 1.) * .24 * pow(1. - b.z / 18., 1.6));
  k = vec2(on * W, b.z / 18.); gl_PointSize = on > .004 ? S.y * (b.z < .5 ? .024 : .012) : 0.; gl_Position = vec4(x * 2. - 1., 1. - y * 2., 0., 1.);
}`, `#version 300 es
precision highp float; in vec2 k; out vec4 o; void main() { vec2 d = gl_PointCoord * 2. - 1.; float r = dot(d, d), a = (exp(-r * (k.y > 0. ? 9. : 22.)) + .28 * exp(-r * 4.) * (1. - r)) * k.x; o = vec4(mix(vec3(1., .90, .74), vec3(1., .52, .16), min(1., k.y * 1.6 + r * .8)) * max(a, 0.), 1.); }`];

function lead(pic) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), img = pic.querySelector('img'), host = pic.parentElement, data = JSON.parse(pic.dataset.live), still = () => { img.style.animation = 'none'; }; if (calm.matches) return still(); // still：不动了，把静止的图亮出来
  // 页面先露面再碰显卡；着色器交出去就走，编好了再接着往下
  later(() => {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false }); cv.setAttribute('aria-hidden', 'true'); if (!gl) return still();
    const khr = gl.getExtension('KHR_parallel_shader_compile'), make = ([vs, fs], at) => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, hs }; };
    const A = make(PIC, ['q']), B = make(DOT, ['a', 'b']), t0 = performance.now(); gl.flush();
    const look = () => {
      if (gl.isContextLost() || performance.now() - t0 > 15000) return still(); if (!compiled(gl, khr, A.p) || !compiled(gl, khr, B.p)) return setTimeout(look, 16);
      for (const m of [A, B]) { if (!gl.getProgramParameter(m.p, gl.LINK_STATUS)) { for (const h of m.hs) if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); return still(); } m.u = Object.fromEntries(['H', 'G', 'W', 'T', 'P', 'L', 'S'].map(k => [k, gl.getUniformLocation(m.p, k)])); }
      play({ pic, img, host, data, still, calm, cv, gl, A, B });
    }; setTimeout(look);
  });
}

function play({ pic, img, host, data, still, calm, cv, gl, A, B }) {
  const quad = gl.createBuffer(), rods = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.blendFunc(gl.ONE, gl.ONE);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  let hz = null, lean = null, count = 0, T = 0, G = 0, last = 0, raf = 0, seen = false, cap = 1, on = false, dead = false; const ptr = { x: .5, k: 0, want: 0 };

  // 画布和图一样大小、一样裁切，所以位置天然对齐；屏幕用不到那么细时画小一点
  const size = () => { const r = cv.getBoundingClientRect(), w = img.naturalWidth, h = img.naturalHeight; if (!w || !r.width) return; const k = Math.min(1, Math.max(r.width / w, r.height / h) * Math.min(devicePixelRatio || 1, 2)) * cap, W = Math.round(w * k), H = Math.round(h * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); };
  const load = () => {
    const d = data[/-lead-m\.webp/.test(img.currentSrc) ? 'tall' : 'wide']; if (!d || !img.naturalWidth) return false;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); /* 别改成先 createImageBitmap 再传：能省十几毫秒，但 Safari 忙的时候偶尔给一张空图，柱子就全没了 */ hz = d.hz; lean = d.lean; const v = [], q = 4096; let n = 0;
    for (let i = 0; i < d.rods.length; i += 4) { const at = (i / 4 * .618034) % 1, every = 9 + (i / 4 * .7548) % 1 * 9; for (let j = 0; j < 18; j++, n++) v.push(d.rods[i] / q, d.rods[i + 1] / q, d.rods[i + 2] / q, d.rods[i + 3] / q, at, every, j); }
    gl.bindBuffer(gl.ARRAY_BUFFER, rods); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); count = n; size(); return true;
  };
  const set = ({ p, u }) => { gl.useProgram(p); gl.uniform4fv(u.H, hz); gl.uniform2fv(u.L, lean); gl.uniform1f(u.G, G); gl.uniform1f(u.W, Math.min(1, Math.max(0, (G - 1.7) / 2.4))); gl.uniform1f(u.T, T); gl.uniform2f(u.P, ptr.x, ptr.k); gl.uniform2f(u.S, cv.width, cv.height); };
  const draw = () => {
    set(A); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.disableVertexAttribArray(1); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    set(B); gl.enable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, rods); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); gl.drawArrays(gl.POINTS, 0, count);
  };
  // 慢了就降清晰度，顺了几秒再升回去，升了又慢就等更久；降到底还是每秒不到十五帧，就停在静止的图上
  const meter = pace(); let ease = 0, need = 5000, rose = false, sunk = 0; const grade = c => { cap = c; size(); meter.reset(); };
  const tune = m => {
    if (m > meter.beat * 1.4) { ease = 0; if (rose) need = Math.min(need * 2, 80000); rose = false; if (meter.thrift(m)) return grade(1); if (cap > .5) return grade(m > 110 ? .5 : Math.max(.5, cap * .75)); sunk = m > 66 ? sunk + meter.span : 0; if (sunk > 2500) stop(); }
    else { sunk = 0; meter.smooth(); ease = m < meter.beat * 1.07 ? ease + meter.span : 0; if (ease > need && cap < 1) { ease = 0; rose = true; grade(Math.min(1, cap / .75)); } }
  };
  const tick = now => {
    raf = 0; if (!seen || !on || document.hidden) return; const ms = now - last, dt = Math.min(.25, ms / 1000); last = now; G += dt; T += dt; ptr.k += (ptr.want - ptr.k) * Math.min(1, dt * 3);
    const m = meter.frame(ms); if (m) tune(m); if (dead) return;
    draw(); raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf && on && seen && !document.hidden) { last = performance.now(); meter.reset(); raf = requestAnimationFrame(tick); } };
  const stop = () => { on = false; dead = true; still(); host.classList.remove('is-live'); cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  const start = () => {
    if (calm.matches || dead || !load()) return; // 图已经亮出来了（网慢）或者人已经滚过去了，就不从头升起，直接接着起伏
    const fresh = getComputedStyle(img).opacity === '0' && scrollY < innerHeight * .5; G = seek || (fresh ? 0 : 1.7); T = seek; on = true; pic.append(cv); size(); draw(); host.classList.add('is-live'); run();
  };
  img.decode().then(start, () => {}); img.addEventListener('load', () => { if (dead) return; if (on) load() || stop(); else if (!hz) start(); });
  new ResizeObserver(() => { if (on) { size(); draw(); } }).observe(pic); new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }).observe(host); document.addEventListener('visibilitychange', run);
  cv.addEventListener('webglcontextlost', stop); calm.addEventListener('change', stop);
  host.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || !on) return; const r = cv.getBoundingClientRect(), k = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight) * img.naturalWidth; const x = .5 + (e.clientX - r.left - r.width / 2) / k; ptr.x = ptr.k < .05 ? x : ptr.x + (x - ptr.x) * .25; ptr.want = 1; });
  host.addEventListener('pointerleave', () => { ptr.want = 0; });
}
