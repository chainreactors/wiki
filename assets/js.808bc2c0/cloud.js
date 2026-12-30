// 全部历史的名单，排成一整片：越重的越大、越靠上，越往下越轻、越小。整片慢慢往上走，走完最轻的，隔一条线又从最重的接上。
// 一千多起全排好位置，页面里只放看得见的那一段，走出去就撤掉。一圈比窗口长得多，所以同一条不会同时出现两次。
// 滚轮和手指上下滑都留给页面，这里只认鼠标拖、按钮和方向键。位置由事件编号算出来，每次打开都一样
import { LV, short, words, esc, tier } from './intel.js';

const dice = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; };
const plain = s => s.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// 字号跟着排序走：每级一组，从这一级最高的量级往下一档一档变小，最后一档留给更低的量级和没公布人数的。[窄屏, 宽屏]。整张表从上到下只减不增
const SIZE = {
  critical: [9, [48, 104], [40, 82], [32, 60], [31, 56], [30, 53], [29.5, 51], [29, 49], [28, 46]],
  high: [7, [27.5, 45], [26, 42.5], [24.5, 40], [23.5, 38], [23, 36.5], [22.5, 35.5], [22, 34.5]],
  medium: [5, [20, 30.5], [19, 28.5], [18.5, 27.5], [18, 26.5], [17.5, 25.5]],
  low: [3, [16.2, 21.5], [15.8, 20.5], [15.5, 19.8], [15, 19]],
};
const font = (e, k) => { const [top, ...l] = SIZE[e.s], n = tier(e), [a, b] = l[n < 0 ? l.length - 1 : clamp(top - n, 0, l.length - 1)]; return mix(a, b, k); };

// 一行最多 max 宽，拆成几行，每行差不多长。只在词的前面断
const flow = (bits, max) => {
  const go = lim => { const rows = []; let r; for (const b of bits) if (r && r.w + r.gap + b.w <= lim) { r.w += r.gap + b.w; r.gap = b.gap; r.t += b.t; } else rows.push(r = { ...b }); return rows; };
  const n = go(max).length; let lo = Math.max(...bits.map(b => b.w)), hi = Math.max(lo, max); if (n > 1) for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (go(mid).length <= n) hi = mid; else lo = mid; }
  const rows = go(hi); return { rows, w: Math.max(...rows.map(r => r.w)), html: rows.map(r => r.t.replaceAll('<wbr>', '').trimEnd()).join('<br>') };
};
// 一条能摆成的几种样子：名字一到四行，危害和年份在下面（一到三行）或者跟在右边。like 越小越优先，每条的偏好不一样，排出来才不会像一行行字
const shapes = (o, f, g, W, odd) => {
  const name = o.name(f), harm = o.harm(g), full = name.reduce((s, b) => s + b.w + b.gap, 0), one = harm.reduce((s, b) => s + b.w + b.gap, 0), lead = Math.max(6, f * .25) + f * .22, out = [], seen = new Set();
  for (const lim of [.9 * W / f, 9, 6, 4]) {
    const a = flow(name, Math.min(lim, (W - lead) / f)), n = a.rows.length; if (seen.has(n) || n > 4 || a.w * f + lead > W + 1 || n > 1 && full < 8 && full * f + lead < W * .9) continue; seen.add(n);
    const nw = a.w * f, w = lead + nw, h = n * f * 1.14, used = new Set();
    for (const m of [nw / g, 8, 12, 24]) { const b = flow(harm, clamp(m, 6.5, (W - lead) / g)), k = b.rows.length; if (used.has(k) || k > 3 || k > 1 && one < 8.5 || k > 2 && Math.min(...b.rows.map(r => r.w)) < b.w * .45) continue; used.add(k); const bw = b.w * g, hh = k * g * 1.3; if (lead + bw > W + 1) continue; out.push({ a, b, hx: lead, hy: h - f * .02, w: Math.max(w, lead + bw), h: h + hh, like: Math.max(0, bw - nw) * .16 + (n - 1) * f * .3 + (k - 1) ** 1.8 * g * .8, boxes: [[0, 0, w, h], [lead, h - f * .02, bw, hh + f * .02]] }); }
    if (n === 1) for (const k of f > 2.1 * g ? [2, 1] : [1]) { const b = flow(harm, k === 1 ? one : one * .62), bw = b.w * g, hh = k * g * 1.3; if (b.rows.length !== k || w + g * .7 + bw > W) continue; const hy = k === 1 ? f * .9 - g * .98 : Math.max(0, (h - hh) / 2); out.push({ a, b, hx: w + g * .7, hy, w: w + g * .7 + bw, h: Math.max(h, hy + hh), like: 16 + odd * 40, boxes: [[0, 0, w, h], [w, hy, g * .7 + bw, hh]] }); }
  }
  return out.sort((a, b) => a.like - b.like);
};
// 从重到轻一条条往里放：横着试几十处，哪处能摆得最靠上就放哪。字小的不能摆到字大的上面去，所以换字号时，起点不高于前面任何一条
const packer = W => {
  let put = [], batch = [], roof = 0, crest = 0, foot = 0, size = Infinity;
  const lift = y => { if (y <= roof) return; roof = y; put = put.filter(p => p.y + p.h > roof); };
  return {
    get foot() { return foot; },
    // 两级之间空出一条，放小标题
    rule(before, h, after) { const y = foot + before; foot = crest = y + h + after; put = []; roof = foot; batch = []; return y; },
    add(o, want) {
      let f = Math.min(want, size), g, all; const r = dice(o.e.id + Math.round(W)), in1 = r() ** 2 * .12 * W, in2 = r() ** 2 * .12 * W, odd = r(); let best;
      for (;;) { g = clamp(6.4 + f * .24, 12, 28); all = shapes(o, f, g, W, odd); if (all.length || f < 9) break; f *= .94; } // 一个词就比整行还宽，才缩小
      if (f < size) lift(crest); else if (batch.length > 11) lift(batch.reduce((s, p) => s + p.y + p.h * .3, 0) / batch.length); if (f < size || batch.length > 11) batch = []; size = f;
      const gx = 8 + f * .14, gy = 4 + f * .06, tries = f > 40 ? 48 : 22; for (const s of f > 40 ? all : all.slice(0, 4)) { // 小字又多又好摆，少试几处
        const room = Math.max(0, W - s.w), from = Math.min(in1, room / 2), to = Math.max(room - in2, from), xs = [from, to]; for (let k = 0; k < 6; k++) xs.push(mix(from, to, r())); for (const p of put) { const x = p.x + p.w + .1; if (x < to) xs.push(x); const l = p.x - s.w - gx - .1; if (l > from) xs.push(l); }
        const most = xs.length > tries ? tries / xs.length : 1;
        for (const x of xs) {
          if (most < 1 && r() > most) continue; let y = roof + r() * f * .4, hit = true; const cost = s.h * .4 + s.like + r() * 12 + (foot ? 0 : Math.abs(x - room * .3) * .2), lim = best ? best.score - cost : Infinity; if (y >= lim) continue; // 已经比不过手头最好的，就不往下算了
          const x2 = x + s.w + gx; while (hit && y < lim) { hit = false; for (const p of put) if (p.x < x2 && p.x + p.w > x && p.y + p.h > y) for (const [bx, dy, bw, bh] of s.boxes) if (x + bx < p.x + p.w && x + bx + bw + gx > p.x && y + dy < p.y + p.h && y + dy + bh + gy > p.y) { y = p.y + p.h - dy + .1; hit = true; } }
          if (y < lim) best = { s, x, y, score: y + cost };
        }
      }
      const { s, x, y } = best; for (const [bx, by, bw, bh] of s.boxes) put.push({ x: x + bx, y: y + by, w: bw + gx, h: bh + gy });
      Object.assign(o, { f, g, s, x, y, w: s.w, h: s.h }); batch.push(o); crest = Math.max(crest, y); foot = Math.max(foot, y + s.h);
    },
  };
};

// root 是外框，list 是排好先后的全部事件，when 是每起的年份。end 写接头那句话，head 写每一级开头的小标题，onlevel 告诉外面走到哪一级了
export function cloud(root, { list, when, still, names, end, head, brief, onlevel }) {
  // 字宽在浏览器里量。Inter 小字号会自动放宽，所以 14 和 32 像素各量一次，中间的按比例取
  const ctx = document.createElement('canvas').getContext('2d'), family = getComputedStyle(root).fontFamily, wide = new Map(), size = (s, thick) => { const k = thick + s; let v = wide.get(k); if (!v) wide.set(k, v = [14, 32].map(px => { ctx.font = `${thick} ${px}px ${family}`; return ctx.measureText(s).width / px; })); return v; };
  const split = (s, thick, track) => words(s).split(/[\u4e00-\u9fff]/.test(s) ? /(?<=<wbr>|[，；、：]|(?<!\d) )(?!\d)/ : /(?<= )/).filter(Boolean).map(t => { const p = plain(t), x = p.trimEnd(); return { t, w: size(x, thick).map(v => v + x.length * track), gap: x === p ? [0, 0] : size(' ', thick).map(v => v + track) }; });
  const fits = l => px => { const k = clamp((px - 14) / 18, 0, 1); return l.map(b => ({ t: b.t, w: mix(...b.w, k), gap: mix(...b.gap, k) })); };
  const SP = '\u2002', dated = e => { const l = split(e.m, 400, 0), z = l.at(-1), y = when.get(e.id); z.t += SP; z.gap = size(SP, 400); return [...l, { t: `<time>${y}</time>`, w: size(y, 400), gap: [0, 0] }]; }; // 年份不拆开，跟在危害后面
  const pane = document.createElement('div'), reel = document.createElement('div'), ol = document.createElement('ol'), slip = document.createElement('div'); pane.className = 'in-pane'; reel.className = 'in-reel'; slip.className = 'in-slip'; reel.append(ol); pane.append(reel);
  const items = list.map((e, i) => ({ e, i })), count = Object.fromEntries(LV.map(s => [s, list.filter(e => e.s === s).length]));

  // 排位置：先排够看的，剩下的趁空闲一批批排完。done 是排好几条，L 是一圈多高，全排完才知道
  const BIN = 480; let view = 0, H = 0, EDGE = 48, slim = false, L = 0, done = 0, pack, bins = [], marks = [], starts = {}, x0 = 0;
  const file = o => (bins[Math.floor(o.y / BIN)] ??= []).push(o);
  const one = () => {
    const o = items[done], s = o.e.s; if (s !== items[done - 1]?.e.s) { const y = done ? pack.rule(slim ? 44 : 66, 24, slim ? 22 : 34) : 0; starts[s] = y; if (done) { const m = { mark: true, y, h: 24, html: head(s, count[s]) }; marks.push(m); file(m); } }
    o.name ??= fits(split(short(o.e.n), s === 'critical' ? 600 : 500, -.02)); o.harm ??= fits(dated(o.e)); pack.add(o, font(o.e, clamp((view - 375) / 900, 0, 1))); file(o); if (++done < items.length) return;
    const gap = slim ? 132 : 160, m = { mark: true, y: pack.foot + gap / 2 - 12, h: 24, html: end }; marks.push(m); file(m); L = pack.foot + gap;
  };
  const whole = () => { while (!L) one(); }, spare = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 200 }) : setTimeout(f, 30); let turn = 0; // Safari 没有 requestIdleCallback
  const queue = () => { const me = ++turn, go = left => { if (me !== turn || L) return; const t = performance.now(), most = left && !left.didTimeout ? Math.min(12, left.timeRemaining() - 2) : 8; do one(); while (!L && performance.now() - t < most); if (!L) spare(go); }; if (!L) spare(go); };

  // off 是已经走上去多少。上下淡出各占一条，开头和停住时最重的那条正好在它下面
  const live = new Set(); let off = 0, glide = 0, vel = 0, near = null, tab = null, seen = NaN, level;
  const mount = (o, k) => {
    if (!o.li) {
      const li = o.li = document.createElement(o.mark ? 'p' : 'li'); li.o = o; live.add(o);
      if (o.mark) { li.className = 'in-seam'; li.setAttribute('aria-hidden', 'true'); li.innerHTML = `<span>${o.html}</span>`; } else {
        const { e, f, g, s } = o; li.className = `in-t-${e.s}`; li.setAttribute('aria-setsize', items.length); li.setAttribute('aria-posinset', o.i + 1); li.style.cssText = `left:${(x0 + o.x).toFixed(1)}px;width:${o.w.toFixed(1)}px;height:${o.h.toFixed(1)}px;--f:${f.toFixed(1)}px`;
        li.innerHTML = `<a href="?e=${encodeURIComponent(e.id)}#ledger" data-brief="${esc(e.id)}" tabindex="-1"><span class="sr">${names[e.s]} </span><b>${s.a.html}</b><i style="left:${s.hx.toFixed(1)}px;top:${s.hy.toFixed(1)}px;font-size:${g.toFixed(1)}px">${s.b.html}</i></a>`; o.a = li.firstChild;
      }
    } else if (o.k === k) return;
    o.k = k; o.li.style.top = `${(o.y + k * L).toFixed(1)}px`; if (o.mark) { if (!o.li.parentNode) reel.append(o.li); return; }
    const rank = o => o.k * items.length + o.i; let next = null; for (const li of ol.children) if (li !== o.li && rank(li.o) > rank(o) && (!next || rank(li.o) < rank(next.o))) next = li; if (o.li.nextSibling !== next || !o.li.parentNode) { if (o.li.contains(document.activeElement)) return; ol.insertBefore(o.li, next); }
  };
  const drop1 = o => { if (o === near || o.li.contains(document.activeElement)) return; live.delete(o); o.li.remove(); o.li = o.a = o.k = undefined; if (o === tab) tab = null; };
  // 窗口上下各多留一截。走过几十像素才重新数一遍哪些该在
  const draw = force => {
    if (L && (off >= L - EDGE || off < -EDGE - .5)) { off -= Math.floor((off + EDGE) / L) * L; force = true; } while (!L && pack.foot < off + H + 900) one();
    reel.style.transform = `translate3d(0,${(-off).toFixed(2)}px,0)`; const now = LV.findLast(s => starts[s] <= off + H * .45) ?? LV[0]; if (now !== level) onlevel(level = now);
    if (!force && Math.abs(off - seen) < 60) return; seen = off; const want = new Map(), top = off - 90, foot = off + H + 90;
    for (const k of L ? [-1, 0, 1] : [0]) for (let b = Math.max(0, Math.floor((top - k * L) / BIN) - 1), z = Math.floor((foot - k * L) / BIN); b <= z && b < bins.length; b++) for (const o of bins[b] ?? []) if (o.y + k * L < foot && o.y + o.h + k * L > top) want.set(o, k);
    for (const o of [...live]) if (!want.has(o)) drop1(o); for (const [o, k] of want) mount(o, k); if (!tab) usher();
  };
  // 某条现在（或滑完以后）在窗口里的高度，取离得最近的那个方向
  const seat = o => { const c = (H - o.h) / 2; let y = o.y - off - glide - c; if (L) y = ((y + L / 2) % L + L) % L - L / 2; return y + c; };
  // Tab 键进来先落在看得见的最上面一条
  const door = o => { if (!o || o === tab) return; if (tab?.a) tab.a.tabIndex = -1; o.a.tabIndex = 0; tab = o; };
  const usher = () => { if (why.has('focus')) return; let best; for (const o of live) { if (o.mark) continue; const y = o.y + o.k * L - off; if (y > EDGE - 8 && (!best || y < best.y)) best = { o, y }; } door(best?.o); };

  // 重排时，原来最上面那条留在原处
  const build = () => {
    shut(); const keep = L && tab && { o: tab, y: seat(tab) }; if (root.contains(document.activeElement)) { document.activeElement.blur(); push('focus', false); } glide = vel = 0; for (const o of [...live]) drop1(o); tab = null;
    view = root.clientWidth; slim = view < 720; EDGE = slim ? 34 : 52; H = slim ? clamp(innerHeight * .74, 460, 620) : clamp(innerHeight * .7, 500, 720); const W = slim ? view - 28 : Math.min(view * .88, 1400); x0 = (view - W) / 2;
    root.style.setProperty('--h', `${Math.round(H)}px`); root.style.setProperty('--edge-y', `${EDGE}px`); L = done = 0; pack = packer(W); bins = []; marks = []; starts = {}; off = -EDGE; if (keep) { whole(); off = keep.o.y - keep.y; } draw(true); usher(); queue(); rest(2600);
  };

  // 动：很慢地往上走。鼠标停上来、键盘走进来、点开了、按着、没露出一半、切走了，都停
  const why = new Set(['away']), SPEED = 24; let raf = 0, prev = 0, wait, look = 0;
  const push = (k, v) => { why[v ? 'add' : 'delete'](k); wake(); }, rest = ms => { clearTimeout(wait); why.add('rest'); wait = setTimeout(() => push('rest', false), ms); }, drift = () => !still && !why.size, moving = () => glide || vel || drift();
  const wake = () => { if (!raf && moving()) { prev = 0; raf = requestAnimationFrame(tick); } };
  const tick = now => {
    const real = prev ? Math.min(.4, (now - prev) / 1000) : .016, dt = Math.min(.05, real); prev = now; raf = 0; const drove = drift();
    if (glide) { const k = glide * (1 - Math.exp(-real * 6)); off += k; glide -= k; if (Math.abs(glide) < .3) { off += glide; glide = 0; } } else if (vel) { off += vel * dt; vel *= Math.exp(-dt * 3.2); if (Math.abs(vel) < 5) vel = 0; } else if (drove) off += SPEED * dt;
    draw(); if (now - look > 400) { look = now; usher(); } if (moving()) raf = requestAnimationFrame(tick); else usher();
  };
  // 挪一段。远的不一路滑过去：直接到跟前，淡进来，再滑最后一小截
  const slide = (d, far) => {
    vel = 0; if (!d) return; if (still) { off += d; glide = 0; draw(); usher(); return; } glide += d;
    if (far && Math.abs(glide) > H * 1.6) { const k = Math.sign(glide) * H * .4; off += glide - k; glide = k; draw(true); pane.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-out' }); } wake();
  };
  // 把某条挪到看得清的地方，已经看得清就不动
  const reveal = (o, ty) => { const y = seat(o), lo = EDGE + 4, to = ty ?? clamp(y, lo, Math.max(lo, H - EDGE * 1.5 - o.h)); slide(y - to, true); return to; };

  // 点开：摘要卡片贴着名字放。卡片在淡出的那层外面，不会跟着变淡
  const shut = focus => { if (!near) return; const o = near; near = null; o.li.classList.remove('in-open'); o.a.removeAttribute('aria-expanded'); slip.remove(); if (focus) o.a.focus({ preventScroll: true }); push('open', false); };
  const open = o => {
    if (near === o) return shut(true); shut(); near = o; o.li.classList.add('in-open'); o.a.setAttribute('aria-expanded', 'true'); door(o); slip.innerHTML = brief(o.e); root.append(slip); push('open', true);
    const cw = slip.offsetWidth, ch = slip.offsetHeight, x = o.li.offsetLeft, lo = EDGE + 4; let y = clamp(seat(o), lo, Math.max(lo, H - EDGE * 1.5 - o.h)); if (y + o.h + 10 + ch > H + 40 && y - 10 - ch < -30) y = Math.max(lo, H + 40 - ch - 10 - o.h); y = reveal(o, y);
    const under = y + o.h + 10 + ch <= H + 40 || y - 10 - ch < -30; slip.style.left = `${clamp(x, 16, view - 16 - cw)}px`; slip.style.top = `${under ? y + o.h + 10 : y - 10 - ch}px`;
    const r = root.getBoundingClientRect(), foot = r.top + (under ? y + o.h + 10 + ch : y + o.h), top = r.top + (under ? y : y - 10 - ch); if (foot > innerHeight - 12) scrollBy({ top: Math.min(foot - innerHeight + 20, top - 80), behavior: still ? 'instant' : 'smooth' }); else if (top < 72) scrollBy({ top: top - 88, behavior: still ? 'instant' : 'smooth' });
  };
  const here = a => a?.closest('li')?.o;

  // 鼠标拖。手指按住只是先停下，滑起来归页面
  let grab = null, slid = 0, mx = -1, my = -1;
  root.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.in-slip')) return; grab = { id: e.pointerId, y: e.clientY, sy: e.clientY, t: performance.now(), v: 0, on: false, mouse: e.pointerType === 'mouse' }; if (grab.mouse) glide = vel = 0; push('grab', true); });
  addEventListener('pointermove', e => {
    const went = e.clientX !== mx || e.clientY !== my; mx = e.clientX; my = e.clientY; if (went && e.pointerType === 'mouse' && !why.has('over') && root.contains(e.target)) push('over', true); // 页面滚过来碰到不动的鼠标，不算停上来
    if (!grab?.mouse || e.pointerId !== grab.id) return; if (!grab.on) { if (Math.abs(e.clientY - grab.sy) < 6) return; grab.on = true; grab.y = e.clientY; whole(); shut(); root.classList.add('in-drag'); }
    const d = e.clientY - grab.y, now = performance.now(), dt = Math.max(8, now - grab.t); grab.v = grab.v * .7 - d / dt * 300; grab.y = e.clientY; grab.t = now; off -= d; draw();
  });
  const drop = e => { if (!grab || e.pointerId !== grab.id) return; const o = grab; grab = null; root.classList.remove('in-drag'); if (o.on) { slid = performance.now(); vel = still || slid - o.t > 90 ? 0 : clamp(o.v, -2200, 2200); rest(1600); usher(); } push('grab', false); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  root.addEventListener('dragstart', e => e.preventDefault()); root.addEventListener('pointerleave', () => push('over', false)); addEventListener('scroll', () => { if (why.has('over') && !near) push('over', false); }, { passive: true });
  root.addEventListener('click', e => {
    if (e.target.closest('.in-slip')) return; if (performance.now() - slid < 60) { e.preventDefault(); return; } if (e.metaKey || e.ctrlKey) return;
    let o = here(e.target.closest('[data-brief]')); if (!o) { let far = 16; for (const c of live) if (c.a) for (const b of c.a.querySelectorAll('b, i')) { const r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < far) { far = d; o = c; } } } // 没点准的，算最近的那个
    if (o) { e.preventDefault(); open(o); } else shut();
  });
  document.addEventListener('pointerdown', e => { if (near && !root.contains(e.target)) shut(); });
  // 键盘：整份名单只占一个 Tab 位，方向键从重到轻一条条走，走到哪条就把哪条挪到看得清的地方
  const land = o => { door(o); const y = reveal(o), t = root.getBoundingClientRect().top + y; if (t < 80 || t + o.h > innerHeight - 16) scrollBy({ top: t < 80 ? t - 100 : t + o.h - innerHeight + 40, behavior: 'instant' }); };
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && near) { e.stopPropagation(); shut(true); return; } if (e.target.closest('.in-slip')) return; const i = here(e.target)?.i; if (i == null) return;
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); whole(); shut(); const o = items[(to + items.length) % items.length]; if (!o.li) mount(o, 0); o.a.focus({ preventScroll: true }); land(o);
  });
  root.addEventListener('focusin', e => { push('focus', true); const o = here(e.target); if (o?.a.matches(':focus-visible')) land(o); });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) push('focus', false); });
  new IntersectionObserver(l => { const e = l.at(-1), seen = e.isIntersecting && (e.intersectionRatio > .5 || e.intersectionRect.height > innerHeight * .5); if (seen && why.has('away')) rest(2600); push('away', !seen); }, { threshold: [0, .2, .4, .51, .7, 1] }).observe(root); document.addEventListener('visibilitychange', () => push('hidden', document.hidden));

  // 宽度变了才重排，手机上地址栏收起来不算
  let later; root.classList.add('in-run'); root.replaceChildren(pane); build(); if (!still) pane.animate({ opacity: [0, 1] }, { duration: 600, easing: 'ease-out' }); new ResizeObserver(() => { if (!root.clientWidth || root.clientWidth === view) return; clearTimeout(later); later = setTimeout(build, 120); }).observe(root);
  return {
    step(n) { whole(); shut(); rest(3000); slide(n * H * .7); }, freeze(v) { push('held', v); },
    // 跳到某一级的开头：小标题在最上面，第一条跟在下面
    jump(s) { whole(); shut(); rest(3000); glide = vel = 0; const d = starts[s] - EDGE - (s === LV[0] ? 0 : 6) - off; slide(((d + L / 2) % L + L) % L - L / 2, true); },
    get state() { return { off, glide, H, L, view, items, marks, starts, live, done, level, whole, why: [...why] }; },
  };
}
