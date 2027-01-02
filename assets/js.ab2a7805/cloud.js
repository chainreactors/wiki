// 全部历史的名单，排成一整片：从新到旧，每天开头一个小日期，同一天里越重的越大、越靠前。名字后面只跟数字（金额、受影响数量），没有数字的就一个名字。
// 一行一行摆，左边和日期对齐，同一行里大大小小都站在一条线上。整片慢慢往上走，走完最早的，隔一条线又从最新一天接上。
// 一千多起全排好位置，页面里只放看得见的那一段，走出去就撤掉。一圈比窗口长得多，所以同一条不会同时出现两次。
// 先拿页面里写好的最近几天排出头几屏，马上接手；快走到底了再往后要一段（more），接着排，前面的位置不动。最早的也到手了才首尾相接
// 滚轮和手指上下滑都留给页面，这里只认停上来、按住、点开和方向键
import { short, words, esc, tier, digits } from './intel.js';

const plain = s => s.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// 字号只看轻重：每级一组，从这一级最高的量级往下一档一档变小，最后一档留给更低的量级和没公布人数的。[窄屏, 宽屏]。整张表从上到下只减不增
const SIZE = {
  critical: [9, [48, 104], [40, 82], [32, 60], [31, 56], [30, 53], [29.5, 51], [29, 49], [28, 46]],
  high: [7, [27.5, 45], [26, 42.5], [24.5, 40], [23.5, 38], [23, 36.5], [22.5, 35.5], [22, 34.5]],
  medium: [5, [20, 30.5], [19, 28.5], [18.5, 27.5], [18, 26.5], [17.5, 25.5]],
  low: [3, [16.2, 21.5], [15.8, 20.5], [15.5, 19.8], [15, 19]],
};
export const range = e => { if (e.px) return e.px; const [top, ...l] = SIZE[e.s], n = tier(e); return l[n < 0 ? l.length - 1 : clamp(top - n, 0, l.length - 1)]; }; // 没脚本时直出的那份也按这张表
const font = (e, k) => mix(...range(e), k);

// 一行最多 max 宽，拆成几行，每行差不多长。只在词的前面断
const flow = (bits, max) => {
  const go = lim => { const rows = []; let r; for (const b of bits) if (r && r.w + r.gap + b.w <= lim) { r.w += r.gap + b.w; r.gap = b.gap; r.t += b.t; } else rows.push(r = { ...b }); return rows; };
  const n = go(max).length; let lo = Math.max(...bits.map(b => b.w)), hi = Math.max(lo, max); if (n > 1) for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (go(mid).length <= n) hi = mid; else lo = mid; }
  const rows = go(hi); return { rows, w: Math.max(...rows.map(r => r.w)), html: rows.map(r => r.t.replaceAll('<wbr>', '').trimEnd()).join('<br>') };
};
// 一条摆成什么样：名字能一行放下就一行，放不下拆成差不多长的几行。数字和日期接在后面同一条线上，这一行没地方了就换到下一行，和名字左边对齐
// bits 是跟在名字后面的几样，每样按名字的字号 f 给出 { w 宽, px 字号, near 离前一样多远 }。只剩日期没地方的，那一行矮一点
const LINE = 1.14, BASE = .934; // 行高，和一行里字脚在哪儿（Inter 的）
const shape = (o, want, W) => {
  for (let f = want; ; f *= .94) {
    const lead = Math.max(6, f * .25) + f * .22, l = o.name(f), a = flow(l, (W - lead) / f); if (lead + a.w * f > W + 1 && f > 9) continue; // 一个词就比整行还宽，才缩小
    const at = [], line = f * LINE; let n = a.rows.length, x = lead + a.rows.at(-1).w * f, w = lead + a.w * f, h = n * line, y = h - line; for (const b of o.bits(f, W - lead)) { if (x + b.near + b.w > W) { n++; x = lead; const tall = b.px < f ? b.px * 1.5 : line; y = h - (f - b.px) * BASE; h += tall; } else x += b.near; at.push([x, y + (f - b.px) * BASE, b.px]); x += b.w; w = Math.max(w, x); }
    return { f, html: a.html, at, n, w, h };
  }
};

// root 是外框，list 是页面里现成的最近几天，total 是一共多少起。每起是 { id, s 等级, n 机构名, m 几个数字（见 intel.js 的 digits）, h 开头的小日期, y 跟在后面的日期, px 字号, press 只有媒体报道 }
// more(最后一条的编号, 要多少) 往后要一段；detail(编号) 要一条完整的，点开时才去。end 是接头处的话，tail 是后面没要来时接头处的话，lost 是点开没要来时的话，again 是重试按钮上的字
// cut 只有日文页给：把一句话切成几段，只在段和段之间换行
export function cloud(root, { list, total, still, names, press, brief, more, detail, cut, end, tail, lost, again }) {
  // 字宽在浏览器里量。Inter 小字号会自动放宽，所以 14 和 32 像素各量一次，中间的按比例取。中文和全角标点都是一格宽，不用量，也就不会为了量字先去下中文字体
  const FULL = /[\u2e80-\u9fff\uff00-\uff60]/g;
  const ctx = document.createElement('canvas').getContext('2d'), family = getComputedStyle(root).fontFamily, wide = new Map(), size = (s, thick) => { const k = thick + s; let v = wide.get(k); if (!v) { const rest = s.replace(FULL, ''), n = s.length - rest.length; wide.set(k, v = [14, 32].map(px => { if (!rest) return n; ctx.font = `${thick} ${px}px ${family}`; return n + ctx.measureText(rest).width / px; })); } return v; };
  const split = (s, thick, track) => (cut ? cut(s).map(esc) : words(s).split(/[\u4e00-\u9fff]/.test(s) ? /(?<=<wbr>|[，；、：]|(?<!\d) )(?!\d)/ : /(?<= )/).filter(Boolean)).map(t => { const p = plain(t), x = p.trimEnd(); return { t, w: size(x, thick).map(v => v + x.length * track), gap: x === p ? [0, 0] : size(' ', thick).map(v => v + track) }; });
  const fits = l => px => { const k = clamp((px - 14) / 18, 0, 1); return l.map(b => ({ t: b.t, w: mix(...b.w, k), gap: mix(...b.gap, k) })); };
  // 数字和名字一样大，手机上一整行都放不下的才缩；前后的限定词和单位小一号（样式里的 .in-num small 是同一个算法）。老事件的月日跟在最后，再小一号
  const wide1 = (w, px) => mix(...w, clamp((px - 14) / 18, 0, 1)) * px, follow = e => { const l = e.m.map(([a, b, c]) => [size(a, 400), size(b, 500), size(c, 400), b.length]), y = e.y && size(e.y, 400); return (f, max) => { const g = clamp(6.4 + f * .24, 12, 28), fit = ([a, b, c, n], i) => { for (let px = f; ; px *= .96) { const s = Math.max(12, px * .56), w = wide1(a, s) + wide1(b, px) - n * .02 * px + wide1(c, s); if (w <= max || px < 14) return { px, near: f * (i ? .5 : .32), w }; } }; return [...l.map(fit), ...(y ? [{ px: g, near: f * .2 + 6, w: wide1(y, g) }] : [])]; }; };
  const pane = document.createElement('div'), reel = document.createElement('div'), ol = document.createElement('ol'), slip = document.createElement('div'); pane.className = 'in-pane'; reel.className = 'in-reel'; slip.className = 'in-slip'; reel.append(ol); pane.append(reel);
  let items = list.map((e, i) => ({ e, i })), sure = false, lacking = false; // sure：最早的也到手了，后面没有了。lacking：后面还有，但没要来，先拿手头这些转
  let edge = list.at(-1)?.id, asking = null, due = null, idle = 0, held = 0; const known = new Set(list.map(e => e.id)); // edge：手头最早那条的编号。due：接上了，但名单已经首尾相接，等它动起来再换。held：排到手头的末尾了，最后一行还没满，等下一段到了再定
  const LEAD = 1200; // 离手头的末尾还有这么多像素就去要下一段，够走 40 秒

  // 排位置：先排够看的，剩下的趁空闲一行行排完。done 是排好几条，foot 是排到哪儿了，L 是一圈多高，全排完才知道
  const BIN = 480; let view = 0, H = 0, EDGE = 48, slim = false, W = 0, L = 0, done = 0, foot = 0, last = 0, bins = [], x0 = 0;
  const file = o => (bins[Math.floor(o.y / BIN)] ??= []).push(o);
  // 全排完了：隔一条线从头再来
  const seal = () => { const gap = slim ? 132 : 160; file({ mark: 'in-seam', y: foot + gap / 2 - 12, h: 24, html: sure ? end : `${tail}<button type="button" data-more>${again}</button>`, said: !sure }); L = foot + gap; };
  // 往后要一段。要来了接着排；没要来，手头这些先首尾相接，接头处说明白、给重试，走着走着自己也会隔一会儿再试
  const take = ({ list, done }) => { edge = list.at(-1)?.id ?? edge; for (const e of list) if (!known.has(e.id)) { known.add(e.id); items.push({ e, i: items.length }); } sure = done; };
  const pull = num => asking ??= more(edge, num).then(got => {
    if (L) { due = got; if (!near && !ask) draw(true); } else { take(got); if (sure && done === items.length) seal(); draw(true); queue(); } return true;
  }, () => { idle = performance.now() + 30000; lacking = true; if (!L) { if (done === items.length) seal(); draw(true); queue(); } return false; }).finally(() => { asking = null; });
  // 摆一行：能放几条放几条，遇到下一个日期就停。一行里最大的那条定线，别的都站在它那条线上
  const one = () => {
    if (done === items.length) return false; const day = items[done].e.h, row = []; let k = done, x = 0;
    for (; k < items.length && items[k].e.h === day; k++) { const o = items[k]; o.name ??= fits(split(short(o.e.n), o.e.s === 'critical' ? 600 : 500, -.02)); o.bits ??= follow(o.e); const s = shape(o, font(o.e, clamp((view - 375) / 900, 0, 1)), W), at = row.length ? x + Math.max(18, (s.f + row.at(-1).s.f) * .3) : 0; if (row.length && (at + s.w > W || s.n > 1 || row[0].s.n > 1)) break; row.push({ o, s, x: at }); x = at + s.w; }
    if (k === items.length && !sure && !lacking) { held = k; return false; } // 后面也许还有能放进这一行的
    if (!done || day !== items[done - 1].e.h) { const y = foot + (done ? slim ? 38 : 52 : 0); file({ mark: 'in-date', y, h: 24, html: day }); foot = y + 24 + (slim ? 8 : 12); last = 0; }
    const top = Math.max(...row.map(r => r.s.f)), y = foot + (last ? 4 + (last + top) * .15 : 0); last = top;
    for (const { o, s, x } of row) { Object.assign(o, { s, x, y: y + (top - s.f) * BASE, w: s.w, h: s.h }); file(o); foot = Math.max(foot, o.y + o.h); }
    done = k; if (done === items.length && (sure || lacking)) seal(); return true;
  };
  const whole = () => { while (!L && one()); return L; }, spare = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 60 }) : setTimeout(f, 12); let turn = 0; // Safari 没有 requestIdleCallback
  const queue = () => { const me = ++turn; let last = performance.now(); const go = left => { if (me !== turn || L) return; const t = performance.now(), most = raf ? 5 : left && !left.didTimeout ? Math.min(12, left.timeRemaining() - 2) : clamp((t - last) * .3, 8, 32); let more; do more = one(); while (more && !L && performance.now() - t < most); last = performance.now(); if (more && !L) spare(go); }; if (!L) spare(go); }; // 页面忙、好久才轮到一次，就一次多排一点；名单已经在走，就少排一点，不抢它的帧

  // off 是已经走上去多少。上下淡出各占一条，开头和停住时最新那天的日期正好在它下面
  const live = new Set(); let off = 0, glide = 0, pace = 0, near = null, tab = null, seen = NaN;
  const mount = (o, k) => {
    if (!o.li) {
      const li = o.li = document.createElement(o.mark ? 'p' : 'li'); li.o = o; live.add(o);
      if (o.mark) { li.className = o.mark; if (!o.said) li.setAttribute('aria-hidden', 'true'); li.innerHTML = `<span>${o.html}</span>`; } else {
        const { e, s } = o, tongue = e.en ? ' lang="en"' : '', spot = k => ` style="left:${s.at[k][0].toFixed(1)}px;top:${s.at[k][1].toFixed(1)}px;font-size:${s.at[k][2].toFixed(1)}px"`; li.className = `in-t-${e.s}${e.press ? ' in-press' : ''}`; li.setAttribute('aria-setsize', total); li.setAttribute('aria-posinset', o.i + 1); li.style.cssText = `left:${(x0 + o.x).toFixed(1)}px;width:${o.w.toFixed(1)}px;height:${o.h.toFixed(1)}px;--f:${s.f.toFixed(1)}px`;
        li.innerHTML = `<a href="?e=${encodeURIComponent(e.id)}#ledger" data-brief="${esc(e.id)}" tabindex="-1"><span class="sr">${e.h} ${names[e.s]} ${e.press ? `${press} ` : ''}</span><b${tongue}>${s.html}</b>${e.m.map((m, k) => ` ${digits(m, tongue + spot(k))}`).join('')}${e.y && ` <time${spot(e.m.length)}>${e.y}</time>`}</a>`; o.a = li.firstChild;
      }
    } else if (o.k === k) return;
    o.k = k; o.li.style.top = `${(o.y + k * L).toFixed(1)}px`; if (o.mark) { if (!o.li.parentNode) reel.append(o.li); return; }
    const rank = o => o.k * items.length + o.i; let next = null; for (const li of ol.children) if (li !== o.li && rank(li.o) > rank(o) && (!next || rank(li.o) < rank(next.o))) next = li; if (o.li.nextSibling !== next || !o.li.parentNode) { if (o.li.contains(document.activeElement)) return; ol.insertBefore(o.li, next); }
  };
  const drop1 = o => { if (o === near || o.li.contains(document.activeElement)) return; live.delete(o); o.li.remove(); o.li = o.a = o.k = undefined; if (o === tab) tab = null; };
  // 窗口上下各多留一截。走过几十像素才重新数一遍哪些该在
  const draw = force => {
    if (due) { const got = due; due = null; take(got); lacking = false; return build(); }
    if (L && (off >= L - EDGE - .3 || off < -EDGE - .5)) { off -= Math.floor((off + EDGE + .3) / L) * L; force = true; } while (!L && foot < off + H + 900 && one());
    if (!sure && !due && !why.has('away') && (lacking ? performance.now() > idle : (done === items.length || held === items.length) && foot < off + H + LEAD)) pull();
    if (!L) { const to = clamp(off, -EDGE, Math.max(-EDGE, foot - H + EDGE * 1.6)); if (to !== off) { off = to; glide = pace = 0; } } // 后面的还没到，先停在手头这些的末尾
    reel.style.transform = `translate3d(0,${(-off).toFixed(2)}px,0)`;
    if (!force && Math.abs(off - seen) < 60) return; seen = off; const want = new Map(), top = off - 90, end = off + H + 90;
    for (const k of L ? [-1, 0, 1] : [0]) for (let b = Math.max(0, Math.floor((top - k * L) / BIN) - 1), z = Math.floor((end - k * L) / BIN); b <= z && b < bins.length; b++) for (const o of bins[b] ?? []) if (o.y + k * L < end && o.y + o.h + k * L > top) want.set(o, k);
    for (const o of [...live]) if (!want.has(o)) drop1(o); for (const [o, k] of want) mount(o, k); usher();
  };
  // 某条现在（或滑完以后）在窗口里的高度，取离得最近的那个方向
  const seat = o => { const c = (H - o.h) / 2; let y = o.y - off - glide - c; if (L) y = ((y + L / 2) % L + L) % L - L / 2; return y + c; };
  // Tab 键进来先落在看得见的最上面一条
  const door = o => { if (!o || o === tab) return; if (tab?.a) tab.a.tabIndex = -1; o.a.tabIndex = 0; tab = o; };
  const usher = () => { if (why.has('focus')) return; let best; for (const o of live) { if (o.mark) continue; const y = o.y + o.k * L - off; if (y > EDGE - 8 && (!best || y < best.y)) best = { o, y }; } door(best?.o); };

  // 重排时，原来最上面那条留在原处
  const build = () => {
    shut(); const keep = L && tab && { o: tab, y: seat(tab) }; if (root.contains(document.activeElement)) { document.activeElement.blur(); push('focus', false); } glide = pace = 0; for (const o of [...live]) drop1(o); tab = null;
    view = root.clientWidth; slim = view < 720; EDGE = slim ? 34 : 52; H = slim ? clamp(innerHeight * .74, 460, 620) : clamp(innerHeight * .7, 500, 720); 
    root.style.setProperty('--h', `${Math.round(H)}px`); root.style.setProperty('--edge-y', `${EDGE}px`); L = done = foot = held = 0; { const p = document.createElement('p'); p.className = 'in-date'; reel.append(p); x0 = p.offsetLeft; W = view - x0 * 2; p.remove(); } bins = []; off = -EDGE; if (keep) { whole(); off = keep.o.y - keep.y; } draw(true); queue(); rest(2600);
  };

  // 动：很慢地往上走，起步和停下都缓一下。鼠标停上来、手指按着、键盘走进来、点开了、没露出一半、切走了，都停。
  // 一秒 30 像素：60 赫兹的高清屏上每一帧正好走一个像素，字不会一会儿清楚一会儿糊
  const why = new Set(['away']), SPEED = 30; let raf = 0, prev = 0, wait;
  const push = (k, v) => { why[v ? 'add' : 'delete'](k); wake(); }, rest = ms => { clearTimeout(wait); why.add('rest'); wait = setTimeout(() => push('rest', false), ms); }, drift = () => !still && !why.size, moving = () => glide || pace || drift();
  const wake = () => { if (!raf && moving()) { prev = 0; raf = requestAnimationFrame(tick); } };
  const tick = now => {
    const dt = prev ? Math.min(.4, (now - prev) / 1000) : .016; prev = now; raf = 0;
    if (glide) { const k = glide * (1 - Math.exp(-dt * 6)); off += k; glide -= k; if (Math.abs(glide) < .3) { off += glide; glide = 0; } } else { const to = drift() ? SPEED : 0; pace += (to - pace) * Math.min(1, dt * 8); if (Math.abs(to - pace) < .5) pace = to; off += pace * Math.min(.05, dt); }
    draw(); if (moving()) raf = requestAnimationFrame(tick); else usher();
  };
  // 把某条挪到看得清的地方，已经看得清就不动。远的不一路滑过去：直接到跟前，淡进来，再滑最后一小截
  const reveal = (o, ty) => {
    const y = seat(o), lo = EDGE + 4, to = ty ?? clamp(y, lo, Math.max(lo, H - EDGE * 1.5 - o.h)); pace = 0; if (still) { off += y - to; draw(); return to; } glide += y - to;
    if (Math.abs(glide) > H * 1.6) { const k = Math.sign(glide) * H * .4; off += glide - k; glide = k; draw(true); pane.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-out' }); } wake(); return to;
  };

  // 完整的一条点开时才去要：先把名字标出来、停住，到了就开（人走开了、按了 Esc、点了别处就算了）；没要来就在卡片里说一句、给重试
  let ask = null; const hush = () => { if (!ask) return; ask.li?.classList.remove('in-open'); ask = null; push('ask', false); };
  const hang = o => { ask = o; o.li.classList.add('in-open'); door(o); push('ask', true); const show = () => { if (ask !== o) return; hush(); if (o.li && !why.has('away')) open(o); }; detail(o.e.id).then(e => { o.full = e; show(); }, () => { o.bad = true; show(); o.bad = false; }); };
  // 点开：摘要卡片贴着名字放。卡片在淡出的那层外面，不会跟着变淡。焦点跟到名字上，Esc 和方向键才接得住：Safari 点链接不给焦点，点在旁边空白处的也不给
  const shut = focus => { if (!near) return; const o = near; near = null; o.li.classList.remove('in-open'); o.a.removeAttribute('aria-expanded'); slip.remove(); if (focus) o.a.focus({ preventScroll: true }); else if (document.activeElement === o.a) o.a.blur(); push('open', false); };
  const open = o => {
    if (near === o) return shut(true); shut(); hush(); if (!o.full && !o.bad) return hang(o); near = o; o.li.classList.add('in-open'); o.a.setAttribute('aria-expanded', 'true'); door(o); if (document.activeElement !== o.a) o.a.focus({ preventScroll: true }); slip.innerHTML = o.full ? brief(o.full) : `<div role="alert"><p>${lost}</p><button type="button" class="in-again">${again}</button></div>`; root.append(slip); push('open', true);
    const cw = slip.offsetWidth, ch = slip.offsetHeight, x = o.li.offsetLeft, lo = EDGE + 4; let y = clamp(seat(o), lo, Math.max(lo, H - EDGE * 1.5 - o.h)); if (y + o.h + 10 + ch > H + 40 && y - 10 - ch < -30) y = Math.max(lo, H + 40 - ch - 10 - o.h); y = reveal(o, y);
    const under = y + o.h + 10 + ch <= H + 40 || y - 10 - ch < -30; slip.style.left = `${clamp(x, 16, view - 16 - cw)}px`; slip.style.top = `${under ? y + o.h + 10 : y - 10 - ch}px`;
    const r = root.getBoundingClientRect(), foot = r.top + (under ? y + o.h + 10 + ch : y + o.h), top = r.top + (under ? y : y - 10 - ch); if (foot > innerHeight - 12) scrollBy({ top: Math.min(foot - innerHeight + 20, top - 80), behavior: still ? 'instant' : 'smooth' }); else if (top < 72) scrollBy({ top: top - 88, behavior: still ? 'instant' : 'smooth' });
  };
  const here = a => a?.closest('li')?.o;

  // 鼠标停上来就停，移开接着走；页面滚过来碰到不动的鼠标，不算停上来。手指按住也停，滑起来归页面，松开歇一会儿再走
  let mx = -1, my = -1;
  addEventListener('pointermove', e => { const went = e.clientX !== mx || e.clientY !== my; mx = e.clientX; my = e.clientY; if (went && e.pointerType === 'mouse' && !why.has('over') && root.contains(e.target)) push('over', true); });
  root.addEventListener('pointerleave', () => push('over', false)); addEventListener('scroll', () => { if (why.has('over') && !near) push('over', false); }, { passive: true });
  root.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') push('press', true); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (why.has('press')) { rest(1600); push('press', false); } });
  root.addEventListener('click', e => {
    if (e.target.closest('.in-again')) { const o = near; shut(true); return open(o); } if (e.target.closest('[data-more]')) return void pull();
    if (e.target.closest('.in-slip') || e.metaKey || e.ctrlKey) return;
    let o = here(e.target.closest('[data-brief]')); if (!o) { let far = 16; for (const c of live) if (c.a) for (const b of c.a.querySelectorAll('b, i, time')) { const r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < far) { far = d; o = c; } } } // 没点准的，算最近的那个
    if (o) { e.preventDefault(); open(o); } else { shut(); hush(); }
  });
  document.addEventListener('pointerdown', e => { if ((near || ask) && !root.contains(e.target)) { hush(); shut(); } });
  // 键盘：整份名单只占一个 Tab 位，方向键从新到旧一条条走，走到哪条就把哪条挪到看得清的地方
  const land = o => { door(o); const y = reveal(o), t = root.getBoundingClientRect().top + y; if (t < 80 || t + o.h > innerHeight - 16) scrollBy({ top: t < 80 ? t - 100 : t + o.h - innerHeight + 40, behavior: 'instant' }); };
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (near || ask)) { e.stopPropagation(); hush(); shut(true); return; } if (e.target.closest('.in-slip')) return; const i = here(e.target)?.i; if (i == null) return;
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); shut(); hush(); const from = e.target, step = k => { const n = whole() ? (k + items.length) % items.length : clamp(k, 0, items.length - 1), o = items[n]; if (!o.li) mount(o, 0); o.a.focus({ preventScroll: true }); land(o); };
    // 要去的那条还没到手，或者到了手还没排定：往下走一步的，等下一段；去最早那条的（End，或从最新那条再往上），把剩下的都要来。等的时候人走开了就算了
    const end1 = e.key === 'End' || to < 0, set = () => { while (to >= done && one()); return to < done; }; if (sure || lacking || !end1 && set()) return step(to);
    (async () => { do if (!await pull(end1 ? 300 : undefined)) break; while (!sure && (end1 || !set())); if (document.activeElement === from || !from.isConnected && root.contains(document.activeElement)) step(end1 ? items.length - 1 : to); })();
  });
  root.addEventListener('focusin', e => { push('focus', true); const o = here(e.target); if (o?.a.matches(':focus-visible')) land(o); });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) push('focus', false); });
  new IntersectionObserver(l => { const e = l.at(-1), seen = e.isIntersecting && (e.intersectionRatio > .5 || e.intersectionRect.height > innerHeight * .5); if (seen && why.has('away')) rest(2600); push('away', !seen); }, { threshold: [0, .2, .4, .51, .7, 1] }).observe(root); document.addEventListener('visibilitychange', () => push('hidden', document.hidden));

  // 宽度变了才重排，手机上地址栏收起来不算
  // 接手：人还没看到这里就直接换；正看着页面里那份，就让每个名字从原来的地方滑到新位置，危害那行淡进来
  const box = root.getBoundingClientRect(), eyed = !still && box.bottom > 0 && box.top < innerHeight, was = eyed ? [...root.querySelectorAll('.in-flow b')].map(b => b.getBoundingClientRect()).filter(r => r.top < box.bottom) : [];
  let later; root.classList.add('in-run'); root.replaceChildren(pane); build();
  if (eyed) { root.classList.remove('in-far'); for (const o of live) if (o.a) { const r = was[o.i], b = o.a.querySelector('b').getBoundingClientRect(); if (r) o.li.animate({ transform: [`translate(${r.left - b.left}px, ${r.top - b.top}px)`, 'none'] }, { duration: 700, easing: 'cubic-bezier(.3, 0, .1, 1)' }); for (const x of r ? o.a.querySelectorAll('i') : [o.li]) x.animate({ opacity: [0, 0, r ? getComputedStyle(x).opacity : 1] }, { duration: 700 }); } }
  new ResizeObserver(() => { if (!root.clientWidth || root.clientWidth === view) return; clearTimeout(later); later = setTimeout(build, 120); }).observe(root);
  return { freeze(v) { push('held', v); } };
}
