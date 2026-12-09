(() => {
'use strict';
/* ═══ setup ═══ */
const Q = new URLSearchParams(location.search);
const TEST = Q.has('test');
const FROZEN = Q.has('t');
const HOLD = TEST && Q.has('hold') ? +Q.get('hold') : 0;   // test stills: stop redrawing once the frame is settled
const MOTION = matchMedia('(prefers-reduced-motion: reduce)'), RM = MOTION.matches;
const MOBILE = matchMedia('(max-width: 760px)').matches || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820);
const root = document.documentElement;
root.classList.remove('nojs');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(r) { const a = Math.max(r(), 1e-12); return Math.sqrt(-2 * Math.log(a)) * Math.cos(6.283185307 * r()); }
/* monotone cubic through keys: no overshoot, so a held value stays held */
function pchip(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), h = [], dl = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = X[i + 1] - X[i]; dl[i] = (Y[i + 1] - Y[i]) / h[i]; }
  for (let i = 1; i < n - 1; i++) if (dl[i - 1] * dl[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]); }
  return x => {
    if (x <= X[0]) return Y[0];
    if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const t = (x - X[i]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

/* ═══ copy ═══
   Seven acts: prologue, offense, critical mass, emergence, chain reaction,
   control, and the final declaration. */
const grp = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const metaDescription = $('meta[name="description"]');
const I18N = {
  zh: {
    title: document.title,
    description: metaDescription.content,
    hint: '向下',
    crit: '临界',
    unatt: '失控',
    ctrl: '受控',
    sys: '探索',
    go: '启动',
    cyberTrial: '预约演示',
    pnIom: '恶联网 · 敬请期待',
    pnGuard: '面壁者 · 敬请期待',
    pnIomShort: '恶联网',
    pnGuardShort: '面壁者',
    pnOs: '开源生态',
    pnGuardian: '开源守护计划',
    pnJoin: '加入我们',
    b0: ['致力于创造能攻破', '全球所有系统的*AI黑客*'],
    b1: ['过去、现在、未来，', '*进攻*始终是*最好的防御*。'],
    b3: ['具有真实攻击能力的 *AI Hacker* ^正在泛滥，', '赛博空间^即将到达*临界质量*。'],
    b5: ['AI 时代的攻防形态^将不同往日，', '*机器无休止*，^*成群结队*，^*泛滥成灾*。'],
    c6: ['从第一次攻击成功开始^就触发了*链式反应*，', '而我们^比黑客*更懂黑客*。'],
    c11: ['我们通过^更加强大的*攻击能力*，', '去*保护*赛博空间中的企业。'],
    tag: ['未来的攻击者^正在到来，', '而我们*此刻*^就能解决您的安全问题。'],
    sub: '',
    fdesc: '专注 AI 与进攻性安全。从实战出发，做开源工具、Agent 与安全产品。',
    fexp: '探索',
    fmos: '开源生态',
    fmgu: '开源守护计划',
    fmpt: '产品总览',
    fmnx: 'Wiki ↗',
    fcnt: '联系我们',
    fjoin: '加入我们',
    fjoinp: '实习与全职长期开放，欢迎一起来做有意思的事。',
    fjoina: '查看在招岗位',
    fcopy: '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
    ftop: '返回顶部',
    sc: {
      cmd: '单次指令', mind: '1 个智能体', minds: n => `${grp(n)} 个智能体`, star: '1 颗恒星',
      stars: n => n < 1e4 ? `${grp(n)} 颗恒星` : n < 1e8 ? `${grp(Math.round(n / 1e4))} 万颗恒星` : `${grp(Math.round(n / 1e8))} 亿颗恒星`,
      years: e => `10<sup>${e}</sup> 年后`, now: '此刻 · 真实世界',
      brk: n => n < 1e5 ? `${grp(n)} 次突破` : `10<sup>${Math.round(Math.log10(n))}</sup> 次突破`,
    },
  },
  en: {
    title: 'ChainReactors | AI Security Research and Open Source Tools',
    description: 'ChainReactors researches AI and offensive security. Explore Cyber, IoM and CyberGuard, along with our open source tools, documentation and research articles.',
    hint: 'SCROLL',
    crit: 'critical',
    unatt: 'runaway',
    ctrl: 'controlled',
    sys: 'Explore',
    go: 'Launch',
    cyberTrial: 'Book a Demo',
    pnIom: 'Coming Soon',
    pnGuard: 'Coming Soon',
    pnIomShort: 'Malice Network',
    pnGuardShort: 'Wallfacer',
    pnOs: 'Open Source',
    pnGuardian: 'Guardian Program',
    pnJoin: 'Join Us',
    b0: ['Building an *AI hacker* capable of breaching', 'every system in the world'],
    b1: ['Past, present, future —', '*offense* is always *the best defense*.'],
    b3: ['*AI Hackers* with real offensive capability are spreading —', 'cyberspace is approaching *critical mass*.'],
    b5: ['Engagement in the AI era is unlike anything before —', '*relentless machines*, *moving in swarms*, *spreading at scale*.'],
    c6: ['The first successful breach triggers a *chain reaction* —', 'and we *know hackers better than hackers*.'],
    c11: ['We *protect* enterprises in cyberspace', 'through even *stronger offensive capability*.'],
    tag: ['Future attackers are coming —', 'and we can solve your security problems *right now*.'],
    sub: '',
    fdesc: 'Focused on AI and offensive security. Building open-source tools, agents, and security products from real-world combat.',
    fexp: 'Explore',
    fmos: 'Open Source',
    fmgu: 'Guardian Program',
    fmpt: 'Product Overview',
    fmnx: 'Wiki ↗',
    fcnt: 'Contact',
    fjoin: 'Join Us',
    fjoinp: 'Internships and full-time roles open year-round.',
    fjoina: 'Open Roles',
    fcopy: '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
    ftop: 'Back to top',
    sc: {
      cmd: '1 command', mind: '1 mind', minds: n => `${grp(n)} minds`, star: '1 star',
      stars: n => n < 1e9 ? `${grp(n)} stars` : `${grp(Math.round(n / 1e9))} billion stars`,
      years: e => `10<sup>${e}</sup> years on`, now: 'now · linear',
      brk: n => n < 1e5 ? `${grp(n)} breakthroughs` : `10<sup>${Math.round(Math.log10(n))}</sup> breakthroughs`,
    },
  },
  ja: {
    title: 'ChainReactors｜AIセキュリティ研究とオープンソースツール',
    description: 'ChainReactorsはAIとオフェンシブセキュリティ研究に特化した技術チームです。Cyber、IoM、CyberGuardをはじめ、オープンソースツール、技術ドキュメント、研究記事を公開しています。',
    hint: '下にスクロール',
    crit: '臨界',
    unatt: '暴走',
    ctrl: '制御',
    sys: '探索',
    go: '起動',
    cyberTrial: 'デモを予約',
    pnIom: '近日公開',
    pnGuard: '近日公開',
    pnIomShort: '近日公開',
    pnGuardShort: '近日公開',
    pnOs: 'オープンソース',
    pnGuardian: 'OSS守護プログラム',
    pnJoin: '採用情報',
    b0: ['世界中のあらゆるシステムを^突破できる', '*AIハッカー*の創造に挑む'],
    b1: ['過去も、現在も、未来も――', '*攻撃*こそが常に*最大の防御*である。'],
    b3: ['実戦的な攻撃力を持つ *AI Hacker* が^拡散し始め、', 'サイバー空間は今、^*臨界質量*に達しようとしている。'],
    b5: ['AI時代の攻防は^これまでとは一線を画す――', '*眠らぬ機械*、^*群れを成す知能*、^*制御不能な拡散*。'],
    c6: ['最初の突破が成功した瞬間、^*連鎖反応*が始まる。', 'そして私たちは、^ハッカー以上に*ハッカーを知り尽くしている*。'],
    c11: ['より強大な*攻撃能力*によって、', 'サイバー空間の企業を^*守り抜く*。'],
    tag: ['未来の攻撃者は^すでに迫っている――', '私たちは*今この瞬間*から、^あなたのセキュリティ課題を解決する。'],
    sub: '',
    fdesc: 'AIとオフェンシブセキュリティに特化。実戦を起点に、オープンソースツール、自律エージェント、セキュリティ製品を開発しています。',
    fexp: '探索',
    fmos: 'オープンソース',
    fmgu: 'OSS守護プログラム',
    fmpt: '製品一覧',
    fmnx: 'Wiki ↗',
    fcnt: 'お問い合わせ',
    fjoin: '採用情報',
    fjoinp: 'インターン・正社員ともに通年募集中。面白い挑戦を共に形にしましょう。',
    fjoina: '募集職種を見る',
    fcopy: '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
    ftop: 'ページ上部へ',
    sc: {
      cmd: '1回のコマンド', mind: '1体のエージェント', minds: n => `${grp(n)}体のエージェント`, star: '1個の恒星',
      stars: n => n < 1e4 ? `${grp(n)}個の恒星` : n < 1e8 ? `${grp(Math.round(n / 1e4))}万個の恒星` : `${grp(Math.round(n / 1e8))}億個の恒星`,
      years: e => `10<sup>${e}</sup>年後`, now: '現在・実世界',
      brk: n => n < 1e5 ? `${grp(n)}回の突破` : `10<sup>${Math.round(Math.log10(n))}</sup>回の突破`,
    },
  },
};
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\*([^*]+)\*/g, '<strong class="kw">$1</strong>');
const chunks = s => s.includes('^') ? s.split('^').map(c => `<span class="nw">${esc(c)}</span>`).join('') : esc(s);   // ^ marks where a CJK line may break; *...* highlights keywords in brand red
const KEM = $('.gauge .kv em'), TAG = $('.fin .tg'), SUB = $('.fin .sub');
let LANG = 'zh', kLab = 'crit', scLast = null;
function setLang(l) {
  LANG = I18N[l] ? l : 'zh';
  const D = I18N[LANG];
  root.dataset.lang = LANG; root.lang = LANG === 'en' ? 'en' : LANG === 'ja' ? 'ja' : 'zh-CN';
  document.title = D.title;
  metaDescription.content = D.description;
  for (const el of $$('[data-i18n]')) el.textContent = D[el.dataset.i18n];
  for (const el of $$('.beat')) {
    const k = el.dataset.k;
    let h = D[k].map(x => `<span class="l">${chunks(x)}</span>`).join('');
    if (D[k + 's']) h += `<span class="s">${D[k + 's'].map(x => `<span>${chunks(x)}</span>`).join('')}</span>`;
    (el.querySelector('.hero-title') || el).innerHTML = h;
  }
  KEM.textContent = D[kLab];
  TAG.innerHTML = Array.isArray(D.tag) ? D.tag.map(x => `<span class="l">${chunks(x)}</span>`).join('') : chunks(D.tag);
  if (SUB) { SUB.innerHTML = chunks(D.sub || ''); SUB.hidden = !D.sub; }
  scLast = null;
  for (const b of $$('.lang button')) b.setAttribute('aria-pressed', String(b.dataset.set === LANG));
}
function detectPreferredLang() {
  const q = (Q.get('lang') || '').trim().toLowerCase();
  if (q === 'zh' || q === 'en' || q === 'ja') return q;
  try {
    const s = (localStorage.getItem('cr-lang') || localStorage.getItem('cr-sustain-lang') || '').trim().toLowerCase();
    if (s === 'zh' || s === 'en' || s === 'ja') return s;
  } catch (e) { /* storage blocked */ }
  try {
    const list = (Array.isArray(navigator.languages) && navigator.languages.length)
      ? navigator.languages
      : (navigator.language ? [navigator.language] : []);
    if (!list.length) return 'zh';
    for (const item of list) {
      const c = String(item || '').trim().toLowerCase();
      if (!c) continue;
      if (c === 'ja' || c.startsWith('ja-') || c.startsWith('ja_')) return 'ja';
      if (c === 'zh' || c.startsWith('zh-') || c.startsWith('zh_')) return 'zh';
      if (c === 'en' || c.startsWith('en-') || c.startsWith('en_')) return 'en';
    }
    return 'en';
  } catch (e) { /* ignore */ }
  return 'zh';
}
setLang(detectPreferredLang());
for (const b of $$('.lang button')) b.addEventListener('click', (e) => { setLang(b.dataset.set); if (e && e.isTrusted) { try { localStorage.setItem('cr-lang', LANG); localStorage.setItem('cr-sustain-lang', LANG); } catch (_) { /* ignore */ } } });
/* the products, from the corner: a small menu (the end card has the same four as buttons) */
{
  const SB = $('.sysb'), SM = $('#sysm'), TB = $('#topBtn');
  const open = o => { SB.setAttribute('aria-expanded', String(o)); SM.hidden = !o; };
  SB.addEventListener('click', e => { e.stopPropagation(); open(SM.hidden); });
  addEventListener('click', e => { if (!SM.hidden && !e.target.closest('.sys')) open(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !SM.hidden) { open(false); SB.focus(); } });
  if (TB) TB.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ═══ scroll → u (one unit per chapter) ═══
   0–9.5 the cosmic arc (:8115, unchanged) · 9.5 the cut · 9.66–10.32 此刻 (k reads 0.380: it is still only a fire) ·
   then :8119's second half: the camera looks down, the fire is a spark at the tip of humanity's line · 人类的进步是一条线 · it goes
   critical, leaves the line, a chain reaction makes it a star · 不对等 · 已经来了 (its streamers lash at the line) · 还没建好 ·
   还没准备好 (flares, unattended) · 取决于我们 (face-on) · then :8120's ending: 我们为此而来, a reactor is built in the gap, the star
   drains into it, the line charges · FIRE_U: the shot (a clip in real seconds) → the logo → the slogan → the product buttons */
const EO = .68;                                // :8120's ending, played .68 u later than it is on :8120
const CUT = 9.5, HOME_U = 9.3;                 // CUT: from the end of the stars back to the first fire
const U_MAX = 14.95 + EO, FIRE_U = 14.42 + EO; // FIRE_U: one neutron leaves the line
// Editorial time is independent of scroll distance. Scale changes, the return to
// the spark, and the chain reaction each get room to read before the next move.
// One reading stop per paragraph, followed by the final card. The offense
// statement has its own pause as the first spark rises, before critical mass.
// Control lands after the last particle reaches the nucleus (drain ends at
// 15.02), with a little room before the neutron fires at 15.10.
const STORY_STOPS = [0, 1.6, 2.75, 8.45, 11.65, 15.04, U_MAX];
const STORY_PACE = [ // [seconds, scene position]
  // Six advances total 43.2 s (2.82 + 2.58 + 14.0 + 8.4 + 12.6 + 2.8 s), with reading time at each of the seven stops.
  [0, 0], [1.23, .65], [2.82, 1.6], [5.4, 2.75],
  // The 14 s pullback sweeps from the sphere through the swarm onto the galaxy.
  [6.9, 3.6], [8.77, 4.55], [11.2, 5.5], [12.84, 6.35],
  [14.54, 7.3], [18.19, 7.95], [19.4, 8.45],
  [20.62, 9.1], [21.37, 9.46], [21.6, 9.5], [22.53, 9.8],
  [23.98, 10.34], [24.27, 10.5], [25.31, 10.9], [25.71, 10.94],
  [27.8, 11.65], [30.34, 12.3], [33.2, 13.35],
  [34.35, 13.66], [36.56, 14.3], [38.93, 14.78], [40.4, 15.04],
  [41.15, 15.1], [42.1, 15.32], [43.2, U_MAX],
];
const sceneAtTime = pchip(STORY_PACE);
function timeAtScene(u) {
  let lo = 0, hi = STORY_PACE.at(-1)[0];
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (sceneAtTime(mid) < u) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
const A2 = { tilt: [9.92, 10.34], tremble: [10.76, 10.92], leap: 10.92, grow: [10.92, 11.5], lash: [12.1, 12.4], wild: [12.94, 13.22] };   // after 此刻
const UNATT = 13.24;                           // the label under the needle: 临界 → 无人值守 (→ 受控 once the reactor holds it)
let CH = innerHeight * 1.0, lastW = 0, lastH = 0;
function layout() {
  const w = innerWidth, h = innerHeight;
  if (w === lastW && Math.abs(h - lastH) < 140) return;   // ignore mobile URL-bar jitter
  lastW = w; lastH = h;
  CH = h * (MOBILE ? .9 : 1.0);
  $('#track').style.height = Math.round(U_MAX * CH + h) + 'px';
}
layout();
const uFor = y => clamp(y / CH, 0, U_MAX);

/* beats: [in-start, in-end, out-start, out-end] in u; one paragraph per reading stop */
const BEATS = [
  ['b0', -2, -1, .75, 1.0],
  ['b1', 1.2, 1.48, 1.9, 2.1],
  ['b3', 2.2, 2.48, 4.62, 4.9],
  ['b5', 4.98, 5.26, 8.88, 9.22],
  ['c6', 9.78, 10.06, 12.88, 13.18],
  ['c11', 13.36, 13.68, FIRE_U + .25, FIRE_U + .42],
].map(([k, a, b, c, d]) => ({ k, el: $(`.beat[data-k=${k}]`), a, b, c, d, o: -1 }));
/* the second half, in u */
const TC = {
  xf: [14.2, 14.4],                         // face-on, :8119's line hands over to the reactor's line (the same line, the same place)
  swing: [12.98 + EO, 13.62 + EO],          // face-on to the gap, then a slow push in until the shot
  gauge: [FIRE_U - .1, FIRE_U - .02], corner: [13.55 + EO, 13.85 + EO],
  rods: [13.76 + EO, 14.1 + EO],            // the reactor: four rods and one channel round the empty centre
  drain: [13.86 + EO, 14.34 + EO],          // the star pours itself into it
  charge: [13.9 + EO, 14.38 + EO],          // the relay along the line runs faster and faster
};
const CTRL_U = TC.drain[0] + .22;           // the label under the needle: 受控, the reactor holds it
/* the shot, in real seconds after FIRE_U is crossed (scrolling back above it rewinds it); then the slogan and the buttons */
const CL = { hit: .4, boom: .66, c0: 1.3, cs: .55, cd: .8, lock: 2.55, svg: [2.75, 3.1], text: [3.0, 3.5], ax: [3.85, 5.0], tag: [3.95, 4.75], btn: [4.8, 5.4], end: 5.45 };
const GAUGE = $('.gauge'), NEEDLE = $('.gauge .nd'), KV = $('.gauge .kv'), KN = $('.gauge .kn'), HINT = $('.hint'), SC = $('.gauge .sc');

/* ═══ the mind: sites in a unit sphere, neutrons hop between them ═══ */
const N = MOBILE ? 4200 : 9000;
const SPACING = Math.cbrt(4.18879 / N);              // mean distance between sites
const LAMBDA = SPACING * 1.9, MAXD = SPACING * 1.05; // neutron mean free path, snap radius
const VN = .3, REFR = .9;                            // visual neutron speed (units/s), refractory time (s)
const SP = new Float32Array(N * 3), SD = new Float32Array(N * 2), SF = new Float32Array(N).fill(-1e4);
{
  const r = mulberry32(19421202);
  for (let i = 0; i < N;) {
    const x = r() * 2 - 1, y = r() * 2 - 1, z = r() * 2 - 1;
    if (x * x + y * y + z * z > 1) continue;
    SP[i * 3] = x; SP[i * 3 + 1] = y; SP[i * 3 + 2] = z; SD[i * 2] = r(); SD[i * 2 + 1] = r(); i++;
  }
}
const GN = Math.max(8, Math.floor(2 / MAXD)), GS = 2 / GN;
const GH = new Int32Array(GN * GN * GN).fill(-1), GX = new Int32Array(N);
const cellOf = x => Math.min(GN - 1, Math.max(0, Math.floor((x + 1) / GS)));
for (let i = 0; i < N; i++) { const c = (cellOf(SP[i * 3]) * GN + cellOf(SP[i * 3 + 1])) * GN + cellOf(SP[i * 3 + 2]); GX[i] = GH[c]; GH[c] = i; }
function nearest(x, y, z, maxD) {
  const cx = cellOf(x), cy = cellOf(y), cz = cellOf(z);
  let best = -1, bd = maxD * maxD;
  for (let a = Math.max(0, cx - 1); a <= Math.min(GN - 1, cx + 1); a++)
    for (let b = Math.max(0, cy - 1); b <= Math.min(GN - 1, cy + 1); b++)
      for (let c = Math.max(0, cz - 1); c <= Math.min(GN - 1, cz + 1); c++)
        for (let i = GH[(a * GN + b) * GN + c]; i >= 0; i = GX[i]) {
          const dx = SP[i * 3] - x, dy = SP[i * 3 + 1] - y, dz = SP[i * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
          if (d < bd) { bd = d; best = i; }
        }
  return best;
}
const FIRE = [.08, -.76, -.5];          // the first fire: low in the frame, far ahead
const PLUME = [];                     // sites where risen sparks can light the first stars
for (let i = 0; i < N; i++) {
  const x = SP[i * 3], y = SP[i * 3 + 1], z = SP[i * 3 + 2];
  if (Math.hypot(x - FIRE[0], z - FIRE[2]) < .4 && y > FIRE[1] + .6 && y < FIRE[1] + 1.55) PLUME.push(i);
}

/* flights: ring buffer of instanced segments [ax ay az t0 bx by bz dur kind]
   kind 0 hop · 1 leak · 2 absorbed · 3 corona flare (还没准备好) · 4 long link between distant sites (after the second cut) */
const TC_N = MOBILE ? 2048 : 4096;
const TH = new Float32Array(TC_N * 9); let thW = 0, thDirty = true;
function addThread(ax, ay, az, bx, by, bz, t0, dur, kind) {
  const o = thW * 9;
  TH[o] = ax; TH[o + 1] = ay; TH[o + 2] = az; TH[o + 3] = t0; TH[o + 4] = bx; TH[o + 5] = by; TH[o + 6] = bz; TH[o + 7] = dur; TH[o + 8] = kind;
  thW = (thW + 1) % TC_N; thDirty = true;
}
const PCAP = 8192, PJ = new Int32Array(PCAP), PT = new Float64Array(PCAP); let PN = 0;
const NPF = .6;   // neutrons in flight per (fission / s) at the critical state
const rng = mulberry32(1942);
const SIM = { t: 0, m: .45, rate: 0, inst: 0, seedAcc: 0, bgAcc: 0, corAcc: 0, fis: 0, p: null, em: 0, hit: 0, emE: 1, hitE: .8, critT: 0 };

const QUIET = { wave: 0, link: 0, corona: 0 };
const HOME = { reveal: .2, base: .6, emberH: .44, emberI: 1, fire: 1, seed: 0, m: .55, ctrl: false, target: 12, bg: 0, core: 0, leak: 0, home: true, ...QUIET };
const DARK = { ...HOME, emberI: 0, fire: 0 };   // between the reset and the cut: the camera is still out among the stars
function params(u) {
  if (u >= HOME_U) return u >= CUT ? HOME : DARK;   // from the cut on, the sky is the first fire's, and it stays sub-critical
  return {
    reveal: lerp(.2, 1, ss(.5, 2.3, u)),            // how much of the sky is lit by past reactions
    base: lerp(.6, 1, ss(.5, 2.4, u)),
    emberH: lerp(.44, 1.3, ss(.75, 1.75, u)),          // sparks die halfway, then rise into the sky
    emberI: 1 - ss(2.0, 2.5, u),
    fire: lerp(1, .16, ss(2.0, 2.65, u)) * (1 - ss(3.05, 3.45, u)),   // the first fire is no longer needed
    seed: 4.2 * ss(1.02, 1.45, u) * (1 - ss(2.3, 2.6, u)),
    m: lerp(.55, 1.02, ss(1.15, 1.95, u)),            // sub-critical: every chain dies
    ctrl: u > 2.02,                                   // critical: held at k = 1
    target: (MOBILE ? 160 : 320) * ss(2.05, 2.72, u) + 12,
    bg: 7 * ss(2.05, 2.4, u),
    core: .12 * ss(1.1, 2.0, u) + .88 * ss(2.08, 2.75, u),
    leak: ss(3.2, 3.9, u),                            // seen from outside: escaping neutrons make a corona
    home: false, ...QUIET,
  };
}
function kShown(u, t) {
  if (u >= CUT) {
    let k = .38 + .004 * Math.sin(t * 1.7);                  // 此刻: still only a fire, still in our hands
    if (u >= A2.leap && S.la >= 0) {                         // the chain reaction runs away (k > 1), it's unstable, then the reactor holds it at exactly 1.000
      const calm = ss(TC.rods[0], CTRL_U, u);
      k = lerp(k, 1.13 + .012 * Math.sin(t * 1.3), ss(.3, 2.2, S.la));
      k += ss(A2.wild[0], A2.wild[1], u) * (1 - calm) * (.075 + .065 * Math.sin(t * 2.9) * Math.sin(t * 1.3 + 1.1));
      k = lerp(k, 1, calm);
    }
    return k;
  }
  if (u >= 2) return lerp(.93, 1, ss(2.08, 2.38, u));
  return lerp(0, .38, ss(.08, .95, u)) + lerp(0, .55, ss(1.0, 1.98, u)) + .006 * Math.sin(t * 1.7) * ss(1, 1.2, u);
}
function fluxSite() {   // fundamental mode of a bare sphere: sin(πr)/(πr)
  for (let n = 0; n < 24; n++) {
    const i = (rng() * N) | 0, r = Math.hypot(SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2]), w = r < 1e-3 ? 1 : Math.sin(Math.PI * r) / (Math.PI * r);
    if (rng() < w) return i;
  }
  return (rng() * N) | 0;
}
function ignite(j, t, hop) {
  if (j < 0 || t - SF[j] < REFR) return;
  SF[j] = t; SIM.inst++; SIM.fis++; if (hop) SIM.hit++;
  const n = Math.floor(SIM.m + rng()); SIM.em += n;
  const x = SP[j * 3], y = SP[j * 3 + 1], z = SP[j * 3 + 2], p = SIM.p, leak = p ? p.leak : 0;
  for (let k = 0; k < n; k++) {
    const cz = rng() * 2 - 1, a = rng() * 6.2831853, sr = Math.sqrt(1 - cz * cz);
    const dx = Math.cos(a) * sr, dy = cz, dz = Math.sin(a) * sr;
    const l = Math.min(.5, Math.max(.02, -LAMBDA * Math.log(1 - rng())));
    const px = x + dx * l, py = y + dy * l, pz = z + dz * l, t0 = t + .025 + rng() * .09;
    if (px * px + py * py + pz * pz > 1) {                                                                                         // leaks out
      if (p && p.corona > 0 && rng() < p.corona * .6) { const L = l + .35 + 2.7 * rng() * rng(); addThread(x, y, z, x + dx * L, y + dy * L, z + dz * L, t0, L / 1.15, 3); }
      else { const L = l + .45 + 1.1 * leak; addThread(x, y, z, x + dx * L, y + dy * L, z + dz * L, t0, L / VN, 1); }
      continue;
    }
    const i = nearest(px, py, pz, MAXD);
    if (i < 0 || i === j) { addThread(x, y, z, px, py, pz, t0, l / VN, 2); continue; }                                            // absorbed
    const L = Math.hypot(SP[i * 3] - x, SP[i * 3 + 1] - y, SP[i * 3 + 2] - z), dur = Math.max(.05, L / VN);
    addThread(x, y, z, SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2], t0, dur, 0);
    if (PN < PCAP) { PJ[PN] = i; PT[PN] = t0 + dur; PN++; }
  }
  if (p && p.link > 0 && rng() < .022 * p.link) {    // a far site answers: one fast link across the sphere
    for (let a = 0; a < 6; a++) {
      const i = (rng() * N) | 0, L = Math.hypot(SP[i * 3] - x, SP[i * 3 + 1] - y, SP[i * 3 + 2] - z);
      if (L < .7) continue;
      const t0 = t + .03, dur = L / 2.2;
      addThread(x, y, z, SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2], t0, dur, 4);
      if (PN < PCAP) { PJ[PN] = i; PT[PN] = t0 + dur; PN++; }
      break;
    }
  }
}
/* thinking: up to three wavefronts, each spreading from a site where a thought starts (shared with the site shader) */
const WV = [0, 1, 2].map(() => ({ o: [0, 0, 0], t0: -99, T: 3.4 }));
const WU = new Float32Array(12).fill(-9), WA = new Float32Array(3);
let wvNext = 0;
function waves(t, amt) {
  if (amt > .02 && t >= wvNext) {
    let w = WV[0]; for (const x of WV) if (x.t0 < w.t0) w = x;
    const i = fluxSite(); w.o = [SP[i * 3], SP[i * 3 + 1], SP[i * 3 + 2]]; w.t0 = t; w.T = 3 + rng() * 1.4;
    wvNext = t + 1.1 + rng() * .9;
  }
  for (let k = 0; k < 3; k++) {
    const w = WV[k], ph = (t - w.t0) / w.T, live = ph >= 0 && ph < 1;
    WU[k * 4] = w.o[0]; WU[k * 4 + 1] = w.o[1]; WU[k * 4 + 2] = w.o[2]; WU[k * 4 + 3] = live ? 1.8 * ph : -9;
    WA[k] = live ? amt * ss(0, .06, ph) * Math.pow(1 - ph, 1.3) : 0;
  }
}
function simStep(dt, u) {
  const p = params(u); SIM.p = p;
  SIM.t += dt; const t = SIM.t;
  SIM.seedAcc += p.seed * dt;
  while (SIM.seedAcc >= 1) { SIM.seedAcc -= 1; if (PLUME.length) ignite(PLUME[(rng() * PLUME.length) | 0], t); }
  SIM.bgAcc += p.bg * dt;
  while (SIM.bgAcc >= 1) { SIM.bgAcc -= 1; ignite(fluxSite(), t); }
  waves(t, p.wave);
  SIM.corAcc += p.corona * (MOBILE ? 40 : 80) * dt;   // 还没准备好: light thrown out in every direction
  while (SIM.corAcc >= 1) {
    SIM.corAcc -= 1;
    const i = (rng() * N) | 0, x = SP[i * 3], y = SP[i * 3 + 1], z = SP[i * 3 + 2], r = Math.hypot(x, y, z);
    if (r < .72) continue;
    let dx = x / r + (rng() - .5) * .7, dy = y / r + (rng() - .5) * .7, dz = z / r + (rng() - .5) * .7; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
    const L = .8 + 2.6 * rng() * rng(), t0 = t + rng() * .05;
    addThread(x, y, z, x + dx * L, y + dy * L, z + dz * L, t0, L / (1.1 + .7 * rng()), 3);
  }
  const ns = Math.round(14 * dt * 60);
  for (let k = 0; k < 3; k++) if (WA[k] > .04) {        // sites on a wavefront flash
    const ox = WU[k * 4], oy = WU[k * 4 + 1], oz = WU[k * 4 + 2], R = WU[k * 4 + 3];
    for (let n = 0; n < ns; n++) {
      const i = (rng() * N) | 0, dd = Math.hypot(SP[i * 3] - ox, SP[i * 3 + 1] - oy, SP[i * 3 + 2] - oz) - R;
      if (dd * dd < .0036 && rng() < WA[k] * .6) ignite(i, t);
    }
  }
  for (let i = 0; i < PN;) {
    if (PT[i] <= t) { const j = PJ[i], at = PT[i]; PN--; PJ[i] = PJ[PN]; PT[i] = PT[PN]; ignite(j, at, 1); }
    else i++;
  }
  const inst = SIM.inst / dt; SIM.inst = 0;
  SIM.rate += (inst - SIM.rate) * (1 - Math.exp(-dt / .35));
  const ke = 1 - Math.exp(-dt / 2.5);
  SIM.emE += (SIM.em / dt - SIM.emE) * ke; SIM.hitE += (SIM.hit / dt - SIM.hitE) * ke; SIM.em = 0; SIM.hit = 0;
  const ps = clamp(SIM.hitE / Math.max(SIM.emE, 1), .25, 1);  // share of neutrons that find a fresh nucleus (slow)
  if (p.ctrl) {
    SIM.critT += dt;
    // hold the neutrons in flight, not the flash rate: that count answers instantly, so k = 1 without boom-bust
    const tgt = p.target * NPF * (1 + .16 * Math.sin(t * 2 * Math.PI / 7.5));   // it breathes
    const k = clamp(Math.sqrt(tgt / Math.max(PN, 1)), .6, 1.8);
    SIM.m = clamp(k / ps, .3, 3);
  } else SIM.m += (p.m - SIM.m) * (1 - Math.exp(-dt * 1.2));
}
function resetReaction() {   // behind the cut: the cosmos is gone, only the first fire is left
  SF.fill(-1e4); PN = 0;
  for (let i = 0; i < TC_N; i++) TH[i * 9 + 3] = -1e4;
  for (const w of WV) w.t0 = -99;
  thDirty = true; SIM.m = .55; SIM.rate = 0; SIM.emE = 1; SIM.hitE = .8; SIM.critT = 0; SIM.corAcc = 0;
}

/* embers: GPU-side motion from four seeds each */
const NE = MOBILE ? 200 : 380;
const ES = new Float32Array(NE * 4);
{ const r = mulberry32(1000000); for (let i = 0; i < NE * 4; i++) ES[i] = r(); }

/* ═══ chain growth over a point set: k nearest neighbours, then shortest paths from one source ═══ */
function knnChain(P, n, src, K, cell) {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const nx = Math.floor((x1 - x0) / cell) + 1, ny = Math.floor((y1 - y0) / cell) + 1, nz = Math.floor((z1 - z0) / cell) + 1;
  const head = new Int32Array(nx * ny * nz).fill(-1), next = new Int32Array(n), CX = new Int32Array(n), CY = new Int32Array(n), CZ = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor((P[i * 3] - x0) / cell), b = Math.floor((P[i * 3 + 1] - y0) / cell), c = Math.floor((P[i * 3 + 2] - z0) / cell);
    CX[i] = a; CY[i] = b; CZ[i] = c; const k = (a * ny + b) * nz + c; next[i] = head[k]; head[k] = i;
  }
  const scan = (i, rad, test) => {
    for (let a = Math.max(0, CX[i] - rad); a <= Math.min(nx - 1, CX[i] + rad); a++)
      for (let b = Math.max(0, CY[i] - rad); b <= Math.min(ny - 1, CY[i] + rad); b++)
        for (let c = Math.max(0, CZ[i] - rad); c <= Math.min(nz - 1, CZ[i] + rad); c++)
          for (let j = head[(a * ny + b) * nz + c]; j >= 0; j = next[j]) if (j !== i) test(j);
  };
  const full = (i, rad) => CX[i] - rad <= 0 && CY[i] - rad <= 0 && CZ[i] - rad <= 0 && CX[i] + rad >= nx - 1 && CY[i] + rad >= ny - 1 && CZ[i] + rad >= nz - 1;
  const NB = new Int32Array(n * K), ND = new Float64Array(n * K);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], o = i * K;
    for (let rad = 1; ; rad++) {
      for (let k = 0; k < K; k++) { NB[o + k] = -1; ND[o + k] = Infinity; }
      scan(i, rad, j => {
        const dx = P[j * 3] - x, dy = P[j * 3 + 1] - y, dz = P[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d >= ND[o + K - 1]) return;
        let k = K - 1; while (k > 0 && ND[o + k - 1] > d) { ND[o + k] = ND[o + k - 1]; NB[o + k] = NB[o + k - 1]; k--; }
        ND[o + k] = d; NB[o + k] = j;
      });
      if ((NB[o + K - 1] >= 0 && ND[o + K - 1] <= rad * rad * cell * cell) || full(i, rad)) break;
    }
  }
  const deg = new Int32Array(n);
  for (let i = 0; i < n * K; i++) if (NB[i] >= 0) { deg[(i / K) | 0]++; deg[NB[i]]++; }
  const off = new Int32Array(n + 1); for (let i = 0; i < n; i++) off[i + 1] = off[i] + deg[i];
  const adj = new Int32Array(off[n]), aw = new Float64Array(off[n]), fill = off.slice(0, n);
  for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) {
    const j = NB[i * K + k]; if (j < 0) continue;
    const w = Math.sqrt(ND[i * K + k]); adj[fill[i]] = j; aw[fill[i]++] = w; adj[fill[j]] = i; aw[fill[j]++] = w;
  }
  const dist = new Float64Array(n).fill(Infinity), par = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const cap = off[n] + 2 * n + 8, hv = new Int32Array(cap), hd = new Float64Array(cap); let hs = 0;
  const push = (d, v) => { let i = hs++; while (i > 0) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hv[i] = hv[p]; i = p; } hd[i] = d; hv[i] = v; };
  const pop = () => {
    const v = hv[0]; hs--;
    if (hs > 0) { const ld = hd[hs], lv = hv[hs]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hs) break; if (c + 1 < hs && hd[c + 1] < hd[c]) c++; if (hd[c] >= ld) break; hd[i] = hd[c]; hv[i] = hv[c]; i = c; } hd[i] = ld; hv[i] = lv; }
    return v;
  };
  const run = () => {
    while (hs > 0) {
      const v = pop(); if (done[v]) continue; done[v] = 1;
      for (let e = off[v]; e < off[v + 1]; e++) { const j = adj[e], nd = dist[v] + aw[e]; if (!done[j] && nd < dist[j]) { dist[j] = nd; par[j] = v; push(nd, j); } }
    }
  };
  dist[src] = 0; push(0, src); run();
  for (let i = 0; i < n; i++) {   // islands: hop to the nearest lit point, then keep spreading
    if (done[i]) continue;
    let best = -1, bd = Infinity;
    for (let rad = 1; best < 0 || rad < 3; rad++) {
      scan(i, rad, j => { if (!done[j]) return; const dx = P[j * 3] - P[i * 3], dy = P[j * 3 + 1] - P[i * 3 + 1], dz = P[j * 3 + 2] - P[i * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = j; } });
      if (full(i, rad)) break;
    }
    if (best < 0) best = src;
    dist[i] = dist[best] + Math.sqrt(bd === Infinity ? 0 : bd); par[i] = best; push(dist[i], i); run();
  }
  let mx = 0; for (let i = 0; i < n; i++) if (dist[i] > mx) mx = dist[i];
  const g = new Float32Array(n), sp = new Float32Array(n);
  for (let i = 0; i < n; i++) { g[i] = dist[i] / (mx || 1); sp[i] = Math.sqrt(ND[i * K + K - 1]); }
  return { g, par, sp };
}
function links(P, A, n, par, seedOf) {   // instanced segments [ax ay az bx by bz gA gB seed 0], parent → child
  const L = new Float32Array((n - 1) * 10);
  for (let i = 1, o = 0; i < n; i++, o += 10) {
    const j = par[i] < 0 ? 0 : par[i];
    L[o] = P[j * 3]; L[o + 1] = P[j * 3 + 1]; L[o + 2] = P[j * 3 + 2]; L[o + 3] = P[i * 3]; L[o + 4] = P[i * 3 + 1]; L[o + 5] = P[i * 3 + 2];
    L[o + 6] = A[j * 4]; L[o + 7] = A[i * 4]; L[o + 8] = seedOf(i); L[o + 9] = 0;
  }
  return L;
}

/* ═══ the copies: a river of minds on a ring around a star (our mind is node 0, at the origin) ═══ */
const M1 = MOBILE ? 2600 : 5200, RING = 400, S2 = [RING, 0, 0];   // S2: the white star at the ring's centre
const SWP = new Float32Array(M1 * 3), SWG = new Float32Array(M1 * 4);
let SWL = null;
{
  const r = mulberry32(20231130), P = new Float64Array(M1 * 3), cell = 3, H = new Map();
  const key = (a, b, c) => a + ',' + b + ',' + c;
  const free = (x, y, z) => {
    const a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (let k = c - 1; k <= c + 1; k++) {
      const L = H.get(key(i, j, k)); if (!L) continue;
      for (const q of L) { const dx = P[q * 3] - x, dy = P[q * 3 + 1] - y, dz = P[q * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < (q === 0 ? 3.4 * 3.4 : 2.7 * 2.7)) return false; }
    }
    return true;
  };
  const put = (i, x, y, z) => { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; const k = key(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell)); (H.get(k) || H.set(k, []).get(k)).push(i); };
  put(0, 0, 0, 0);
  for (let i = 1; i < M1;) {
    const th = r() * 6.2831853, dr = clamp(gauss(r) * 8.5, -22, 22), dy = clamp(gauss(r) * 2.6, -7, 7), R = RING + dr;
    const x = S2[0] - R * Math.cos(th), z = R * Math.sin(th);
    if (!free(x, dy, z)) continue;
    put(i, x, dy, z); i++;
  }
  const ch = knnChain(P, M1, 0, 7, 8);
  for (let i = 0; i < M1; i++) { SWP[i * 3] = P[i * 3]; SWP[i * 3 + 1] = P[i * 3 + 1]; SWP[i * 3 + 2] = P[i * 3 + 2]; SWG[i * 4] = ch.g[i]; SWG[i * 4 + 2] = r(); SWG[i * 4 + 3] = r(); }
  SWL = links(SWP, SWG, M1, ch.par, i => SWG[i * 4 + 2]);
}

/* ═══ the galaxy: our star is one point on an arm (built after the first frames) ═══ */
const NG = MOBILE ? 15000 : 36000, RG = 2.5e5, PITCH = Math.tan(14 * Math.PI / 180), R0 = .08 * RG;
const RS = .58 * RG, TS = Math.log(RS / R0) / PITCH, LS = [RS * Math.cos(TS), 0, RS * Math.sin(TS)];
const S3 = [S2[0] - LS[0], S2[1] - LS[1], S2[2] - LS[2]];   // galaxy centre, placed so that our star sits at S2
let GAL = null, galPending = false;
function buildGalaxy() {   // pure: runs in a worker when it can (it takes ~0.8 s), or inline for test stills
  const t0 = Date.now(), r = mulberry32(19500101);
  const L = new Float64Array(NG * 3), A = new Float32Array(NG * 4);
  for (let i = 0; i < NG; i++) {
    let x, y, z, tp = r();
    const br = .22 + .78 * Math.pow(r(), 6), c = r();
    if (i === 0) { x = LS[0]; y = 0; z = LS[2]; tp = .6; }
    else if (c < .16) {   // bulge: oblate and warm
      const rr = Math.min(.3, .05 * -Math.log(1 - r() * .999)) * RG, cz = r() * 2 - 1, a = r() * 6.2831853, s = Math.sqrt(1 - cz * cz);
      x = rr * s * Math.cos(a); z = rr * s * Math.sin(a); y = rr * cz * .55; tp *= .4;
    } else if (c < .82) {   // arms: two strong, two faint, logarithmic
      const arm = r() < .75 ? (r() < .5 ? 0 : 1) : (r() < .5 ? 2 : 3), ph = arm * Math.PI * (arm < 2 ? 1 : .5) + (arm === 3 ? Math.PI : 0);
      const rr = (.1 + Math.min(.95, .3 * -Math.log(1 - r() * .99))) * RG;
      const th = ph + Math.log(rr / R0) / PITCH + gauss(r) * (.12 + .12 * rr / RG), rj = rr * (1 + gauss(r) * .04);
      x = rj * Math.cos(th); z = rj * Math.sin(th); y = gauss(r) * .012 * RG * (1.3 - rr / RG); tp = .3 + .7 * tp;
    } else {   // thin disk between the arms
      const rr = (.05 + Math.min(1.05, .33 * -Math.log(1 - r() * .99))) * RG, th = r() * 6.2831853;
      x = rr * Math.cos(th); z = rr * Math.sin(th); y = gauss(r) * .018 * RG;
    }
    L[i * 3] = x; L[i * 3 + 1] = y; L[i * 3 + 2] = z;
    A[i * 4 + 1] = r(); A[i * 4 + 2] = i === 0 ? .9 : br; A[i * 4 + 3] = tp;
  }
  const ch = knnChain(L, NG, 0, 7, .02 * RG);
  // surface density in the disk plane: crowded stars give less light each, so no patch of sky outshines the rest
  const cs = .012 * RG, gn = Math.ceil(2.5 * RG / cs), cnt = new Int32Array(gn * gn), cid = new Int32Array(NG), dens = new Float32Array(NG);
  const gi = v => Math.min(gn - 1, Math.max(0, Math.floor((v + 1.25 * RG) / cs)));
  for (let i = 0; i < NG; i++) { cid[i] = gi(L[i * 3]) * gn + gi(L[i * 3 + 2]); cnt[cid[i]]++; }
  for (let i = 0; i < NG; i++) {
    const a = (cid[i] / gn) | 0, b = cid[i] % gn; let n = 0;
    for (let x = Math.max(0, a - 1); x <= Math.min(gn - 1, a + 1); x++) for (let z = Math.max(0, b - 1); z <= Math.min(gn - 1, b + 1); z++) n += cnt[x * gn + z];
    dens[i] = n;
  }
  const ref = Float32Array.from(dens).sort()[(NG * .3) | 0];
  const P = new Float32Array(NG * 3), E = new Float32Array(NG);
  for (let i = 0; i < NG; i++) {
    P[i * 3] = L[i * 3] + S3[0]; P[i * 3 + 1] = L[i * 3 + 1] + S3[1]; P[i * 3 + 2] = L[i * 3 + 2] + S3[2]; A[i * 4] = ch.g[i];
    E[i] = clamp(ref / dens[i], .012, 1);
  }
  return { P, A, E, LK: links(P, A, NG, ch.par, i => E[i]), ms: Date.now() - t0 };
}
function galaxyReady(g) { GAL = g; galPending = false; if (G && G.ready) glGalaxy(); }
function makeGalaxy(sync) {
  if (GAL || (galPending && !sync)) return;
  if (!sync && typeof Worker !== 'undefined') {
    try {
      const src = `'use strict';\nconst clamp = ${clamp};\n${mulberry32}\n${gauss}\n${knnChain}\n${links}\n${buildGalaxy}\n` +
        `const NG = ${NG}, RG = ${RG}, PITCH = ${PITCH}, R0 = ${R0}, LS = ${JSON.stringify(LS)}, S3 = ${JSON.stringify(S3)};\n` +
        `onmessage = () => { const g = buildGalaxy(); postMessage(g, [g.P.buffer, g.A.buffer, g.E.buffer, g.LK.buffer]); };`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), wk = new Worker(url);
      galPending = true;
      wk.onmessage = e => { galaxyReady(e.data); wk.terminate(); URL.revokeObjectURL(url); };
      wk.onerror = e => { e.preventDefault(); wk.terminate(); URL.revokeObjectURL(url); galPending = false; galaxyReady(buildGalaxy()); };
      wk.postMessage(0);
      return;
    } catch (e) { galPending = false; /* fall through: build inline */ }
  }
  galaxyReady(buildGalaxy());
}

/* ═══ the reactor and the shot ═══
   a reactor is built in the gap, the mind pours itself into it as one hot nucleus, one neutron from the line sets it off,
   the blast fills the frame, and the reactor catches it: what was thrown out comes back onto the logo's strokes.
   the logo is drawn on the plane z = O.z in the SVG's own icon units (viewBox −47 −41 82 82, y down);
   its empty centre (icon x MK_CX) sits at O, in the gap where the line stops short of the star */
const MK_S = .03, MK_CX = 3.65;
/* the second half happens in the first fire's own space: TIP is the fire, seen at last for what it is, a spark held at the tip of
   humanity's line (which runs off along −x into the past); the spark becomes a star at RSTAR. The reactor stands where the
   arrow's tip (icon x −10) is exactly the line's tip, so the ending is :8120's very shot, only moved */
const TIP = FIRE, GR = 2.0, RSTAR = [TIP[0] + GR, TIP[1], TIP[2]], RMAX = MOBILE ? .92 : 1.0;
const O = [TIP[0] + (MK_CX + 10) * MK_S, TIP[1], TIP[2]];   // the reactor's empty centre (the logo's)
const toIcon = wx => (wx - O[0]) / MK_S + MK_CX;
const LN = [O[0] - 3.55, O[0] + (-10 - MK_CX) * MK_S];   // the line in world x: its faded far end, and its head (= the arrow's tip, icon x −10)
const RX = { core: .3, spin: 1.6, wob: 1.5, arc: .42, reach: 3.1, streak: .045 };   // nucleus radius, swirl, wobble, return arc, blast reach, streak exposure (s)
const CAPS = {   // the T9a icon's strokes as capsules [ax, ay, bx, by, r], from the master SVG
  ray: [[2, -18, 2, -30, 3.4], [15, -10, 24, -19, 3.4], [15, 10, 24, 19, 3.4], [2, 18, 2, 30, 3.4]],
  bar: [17, 0, 30, 0, 3.4],
};
const AREA = { ray: 481.6, bar: 124.7 };   // icon units²
const BAR_A = .11;                          // the share of the mind that ends up as the red bar
const CA = new Float32Array(N * 4), TA = new Float32Array(N * 4);   // the mind's sites: [turn in the drain, -, rnd, rnd] · [icon x, icon y, group, gain]
{
  const r = mulberry32(20261101);
  const pick = w => { let x = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return w.length - 1; };
  const inCap = ([ax, ay, bx, by, R]) => {   // a uniform point inside a capsule
    const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    for (let n = 0; n < 400; n++) {
      const s = -R + r() * (L + 2 * R), o = (r() * 2 - 1) * R, ds = s < 0 ? -s : s > L ? s - L : 0;
      if (ds * ds + o * o > R * R * .86) continue;
      return [ax + ux * s - uy * o, ay + uy * s + ux * o];
    }
    return [ax, ay];
  };
  const RW = CAPS.ray.map(c => Math.hypot(c[2] - c[0], c[3] - c[1]) * 2 * c[4] + Math.PI * c[4] * c[4]);
  for (let i = 0; i < N; i++) {
    CA.set([clamp((SP[i * 3] + 1) / 2) * .7 + r() * .3, 0, r(), r()], i * 4);   // its turn in the drain: the side nearest the gap goes first
    const bar = r() < BAR_A, p = bar ? inCap(CAPS.bar) : inCap(CAPS.ray[pick(RW)]);
    TA.set([p[0], p[1], bar ? 2 : 0, 1], i * 4);
  }
}
const drainAt = u => S.clip.tau > 0 ? 1 : clamp((u - TC.drain[0]) / (TC.drain[1] - TC.drain[0]));
/* A: the chain reaction that makes the star (:8119): every nucleus it reaches flashes and sends out the next generation.
   per event: parent [x y z t], child [x y z t] (relative to RSTAR; seconds after the spark leaves the line), [generation seed] */
const LEAP_T = .3;
const BST = (() => {
  const r = mulberry32(19421202 ^ 0x5eed), ev = [[-GR, 0, 0, 0, 0, 0, 0, LEAP_T, 0, r()]];   // event 0: the leap itself
  const kids = MOBILE ? [6, 4, 4, 3, 2] : [6, 5, 4, 3, 3], hop = [.14, .175, .21, .25, .29], dt = [.44, .32, .23, .17, .13];
  let gen = [[0, 0, 0, LEAP_T]];
  for (let g = 0; g < kids.length; g++) {
    const nx = [];
    for (const p of gen) {
      const rl = Math.hypot(p[0], p[1], p[2]);
      for (let k = 0; k < kids[g]; k++) {
        const d = [gauss(r), gauss(r), gauss(r)];
        if (rl > 1e-6) for (let i = 0; i < 3; i++) d[i] += 1.3 * p[i] / rl;   // onward, away from where it began
        else d[0] += .35;                                                      // the first generation leans ahead
        const l = Math.hypot(d[0], d[1], d[2]) || 1, L = hop[g] * (.7 + .6 * r());
        const c = [p[0] + d[0] / l * L, p[1] + d[1] / l * L, p[2] + d[2] / l * L, p[3] + dt[g] * (.75 + .5 * r())];
        ev.push([p[0], p[1], p[2], p[3], c[0], c[1], c[2], c[3], g + 1, r()]);
        nx.push(c);
      }
    }
    gen = nx;
  }
  return new Float32Array(ev.flat());
})();
const NBST = BST.length / 10;
const BST_T = Float32Array.from({ length: NBST }, (_, i) => BST[i * 10 + 7]).sort();
const fired = a => { let lo = 0, hi = NBST; while (lo < hi) { const m = (lo + hi) >> 1; if (BST_T[m] <= a) lo = m + 1; else hi = m; } return lo; };

/* the second half, one frame (:8119's act two up to 取决于我们, then the reactor drains the star) */
const PA = { sky: 0, fire: 0, emb: 0, embH: .44, spark: 0, lA: [0, 0, 0], lB: TIP, lP: [0, 0, 0, 0], star: null, src: [0, 0, 0, 1], throat: 0 };
function actA(u, t) {
  const o = PA, la = S.la;
  const tilt = ss(A2.tilt[0], A2.tilt[1], u);
  o.sky = 1 - ss(.1, .7, tilt);                 // 此刻's sky goes as the camera looks down…
  o.fire = 1 - ss(.12, .55, tilt);              // …and the firelight from below the frame becomes the spark itself
  // the spark: embers rise from it; when it starts to go critical they stop dying; then it leaves the line
  const trem = ss(A2.tremble[0], A2.tremble[1], u);
  o.emb = la >= 0 ? Math.max(0, 1 - la / .3) : 1;
  o.embH = lerp(.44, 1.0, trem);
  o.spark = la >= 0 ? 0 : ss(.2, .75, tilt) * (1 + .7 * trem * (.6 + .4 * Math.sin(t * 37) * Math.sin(t * 23.3)));
  const lash = ss(A2.lash[0], A2.lash[1], u) * (1 - .85 * ss(12.62, 12.95, u));
  const calm = ss(TC.rods[0], CTRL_U, u);       // the reactor is built: the flares settle
  const wild = ss(A2.wild[0], A2.wild[1], u) * (1 - calm);
  // humanity's line: far end, head · intensity, fade length, pulses, glare; face-on it hands over to the reactor's line
  o.lA = [TIP[0] - 40, TIP[1], TIP[2]]; o.lB = TIP;
  o.lP = [ss(.25, .8, tilt) * (1 - ss(TC.xf[0], TC.xf[1], u)), 3.2, 1, Math.max(lash, .6 * wild)];
  // the star: kindled by the chain reaction, grown with the story, unstable; then the reactor drains it through its near side
  o.star = null;
  if (la >= 0) {
    const kd = drainAt(u), dk = ss(.03, .72, kd);   // the last of its matter leaves at kd ≈ .57 (see placeAt), so it is spent by then
    const g = .1 + .9 * Math.pow(ss(A2.grow[0], A2.grow[1], u), 1.5), kin = ss(.95, 2.1, la);
    const R0 = Math.max(RMAX * g * kin, 1e-3), R = Math.exp(lerp(Math.log(R0), Math.log(.012), Math.pow(dk, 1.2)));
    const fk = Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1);
    const pull = ss(0, .3, kd) * (1 - ss(.75, 1, kd));   // its streamers reach for the reactor as it's drawn in
    const hot = clamp(lerp(1, .3, ss(.15, .7, g * kin)) + .15 * wild * Math.max(0, Math.sin(t * 3.7)) + ss(.3, .9, kd), 0, 1);
    const I = (1 + .3 * wild * fk) * ss(.9, 1.6, la) * (1 + .5 * ss(.15, .5, kd)) * (1 - ss(.5, .8, kd));
    const cor = 1 + .5 * wild + .9 * pull, lw = Math.max(lash * (1 - calm), 1.3 * pull);
    o.star = { c: RSTAR, R, ext: 1.2 + .8 * cor * (1 + 3.2 * lw + 3.2 * wild), sq: 1, I, hot, wild, cor, lash: lw, white: 0, seed: 3.7 };
    o.src = [RSTAR[0], RSTAR[1], RSTAR[2], R * .9];
    o.throat = RSTAR[0] - R * 1.02;
  }
}

/* ═══ story curves (scroll → state) ═══ */
const F1 = pchip([[4.86, 0], [5.1, .004], [5.45, .05], [5.95, .26], [6.4, .5], [6.9, 1]]);       // the copies light up
const F3 = pchip([[7.5, 0], [7.72, .015], [7.95, .12], [8.2, .45], [8.45, 1]]);                  // the galaxy lights up
function visAt(u, t, cam) {
  const home = u >= CUT;
  const rp0 = (H / 2) / Math.tan(cam.fov / 2) / Math.max(Math.hypot(cam.pos[0], cam.pos[1], cam.pos[2]), 1e-3);   // our mind's radius on screen (css px)
  const f1 = F1(u), f3 = F3(u), d3 = ss(8.55, 9.25, u);
  return {
    home, rp0,
    l0: home || u < 3 ? 1 : ss(30, 70, rp0),
    sb: home || u < 3 ? 1 : Math.min(1, Math.pow(rp0 / 240, 2)),   // a cluster's surface brightness doesn't change with distance
    sw: home ? 0 : ss(4.62, 4.95, u) * (1 - ss(7.75, 8.15, u)),
    ghost: .08 * (1 - ss(5.6, 6.2, u)),
    f1, fw1: Math.max(.0025, f1 * .12),
    star: home ? 0 : ss(6.3, 6.8, u) * (1 - ss(7.9, 8.25, u)),
    gal: home ? 0 : ss(6.55, 7.0, u) * lerp(.16, 1, ss(7.3, 7.8, u)),
    far: Math.min(1, Math.pow(1500 / Math.max(cam.d, 1), .7)),
    f3, fw3: Math.max(.004, f3 * .1), d3,
    resid: .06 + .11 * d3, redK: 1 - .45 * d3,   // the night: the points dim, the web stays
    breath: 1 + .16 * Math.sin(t * 2 * Math.PI / 7.5),
    camp: home ? 0 : ss(5.68, 5.95, u) * (1 - ss(6.45, 6.72, u)),
    exp: home ? ss(CUT + .03, CUT + .26, u) : (1 - ss(9.3, 9.46, u)) * (1 - .12 * ss(7.6, 8.1, u)),
    wave: [(u - 4.12) / .36 * 1.3, home ? 0 : ss(4.1, 4.16, u) * (1 - ss(4.42, 4.52, u))],
    wake: home ? 0 : ss(4.15, 4.5, u),
    bloom: home ? 1 : 1 - .45 * ss(7.8, 8.3, u),   // a galaxy of red points must not melt into a red haze
  };
}

/* ═══ camera ═══ */
const KF = [   // the opening, inside the mind: u, position, pitch°, yaw°
  [0, [0, .1, .64], -9, 0],
  [1.3, [.02, .12, .6], -10, -6],
  [3, [.2, .42, .56], -35.2, -19.6],
];
const INSIDE = {
  pos: [0, 1, 2].map(j => pchip(KF.map(k => [k[0], k[1][j]]))),
  pitch: pchip(KF.map(k => [k[0], k[2]])), yaw: pchip(KF.map(k => [k[0], k[3]])),
};
function keyAt(u) {
  return { pos: INSIDE.pos.map(f => f(u)), pitch: INSIDE.pitch(u), yaw: INSIDE.yaw(u) };
}
/* outside the mind: an orbit around a moving target, one long pull-back. u, target, distance, azimuth°, elevation°, lens shift x, y (desktop) */
const OKF = [
  [3.00, [0, 0, 0], .728, 19.6, 35.2, .15, 0],
  [4.55, [0, 0, 0], 3.8, 8, 26, .13, 0],
  [5.95, [0, 10, -90], 127, -12, 18, .08, .03],
  [7.30, S2, 1750, -33, 25, .14, .06],
  [7.95, S3, 5.75e5, -40, 37, .3, .26],
  [9.45, S3, 8.4e5, -50, 42, .27, .23],
];
// Interpolate in editorial seconds so the zoom and turn keep a steady pace
// across changes in scene scale. The galaxy target follows the actual distance,
// without intermediate steering keys that make the view weave sideways.
const ORB = (() => {
  const c = (f, keys = OKF) => pchip(keys.map(k => [timeAtScene(k[0]), f(k)]));
  const near = OKF.filter(k => k[0] <= 7.3);
  return { tx: c(k => k[1][0], near), ty: c(k => k[1][1], near), tz: c(k => k[1][2], near), ld: c(k => Math.log(k[2])), az: c(k => k[3]), el: c(k => k[4]), sx: c(k => k[5]), sy: c(k => k[6]) };
})();
const D_END = [10.4, 11.2], SY_END = [.46, .44];   // the final, face-on shot: distance and lens shift (landscape, portrait)
let finaleFrame = null; // Measured once per layout change, shared by the camera and SVG.
const D_CH = [6.4, 9.2], D_IN = [4.7, 7.2], SY_IN = [.06, .08];   // face-on at 取决于我们 · pushed in for the shot
const M4 = {
  persp(fy, asp, n, f, sx, sy) { const t = 1 / Math.tan(fy / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[8] = -sx; m[9] = -sy; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; },
  view(e, f) {   // eye + forward, world up
    const zx = -f[0], zy = -f[1], zz = -f[2];
    let xx = zz, xy = 0, xz = -zx; const xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;   // up × z
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  inv(m) {
    const a = m, o = new Float32Array(16);
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  },
};
const S = { u: -1, last: 0, frame: 0, cam: null, gcam: null, vis: null, slow: 0, scale: 1, scene: -1, reqResize: 0,
  clip: { tau: 0, fwd: false }, flash: 0, shake: [0, 0, 0], fx: null, la: -1, uPrev: -1 };
let storyDriver = null, storyReturn = null;
// Wheel impulses share one bounded playback clock with the camera and clips.
// Decay depends on elapsed time and input distance, not the event/frame count.
const PLAYBACK_TUNING = { maxRate: 2, wheelPixelsPerRate: 600, response: .22, decay: .65 };
const playback = { rate: 1, boost: 0, time: 0 };
// A bounded drift is shared by both sides of the inside/orbit handoff. Reading
// for a long time must not accumulate a yaw that the next shot has to undo.
function cameraDrift(t) {
  const dm = RM ? 0 : 1;
  return { yaw: Math.sin(t * .08) * .8 * dm, pitch: Math.sin(t * .06 + 2) * .4 * dm };
}
function inside(u, t, home) {   // the opening's keyed camera (also the first fire after the cut)
  const K = keyAt(home ? 0 : u), drift = cameraDrift(t), dm = (RM ? 0 : 1) * (home ? 1 : 1 - ss(2.5, 3, u));
  const pos = [K.pos[0] + Math.sin(t * .11) * .006 * dm, K.pos[1] + Math.sin(t * .07 + 1) * .004 * dm, K.pos[2]];
  const pitch = (K.pitch + drift.pitch) * Math.PI / 180;
  const yaw = (K.yaw + drift.yaw) * Math.PI / 180;
  return { pos, f: [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)] };
}
function orbit(u, t, asp, portrait) {
  const q = timeAtScene(u), drift = cameraDrift(t), life = (RM ? 0 : 1) * ss(7.3, 8.15, u);
  let d = Math.exp(ORB.ld(q));
  const w = ss(0, 1, (d - 1750) / (5.75e5 - 1750));
  const T = u < 7.3 ? [ORB.tx(q), ORB.ty(q), ORB.tz(q)] : S2.map((x, j) => lerp(x, S3[j], w));
  d *= 1 + .012 * Math.sin(t * .1) * life;
  if (asp < 1.25) {   // narrow screens see less sideways: back off, more for the wide subjects
    const fit = clamp(.78 / (Math.tan((portrait ? 32 : 26) * Math.PI / 180) * asp), 1, 2.6);
    d *= Math.pow(fit, lerp(.55, 1, ss(6.3, 6.9, u)));
  }
  const az = (ORB.az(q) - drift.yaw - 2.4 * Math.sin(t * .08) * life) * Math.PI / 180;
  const el = (ORB.el(q) - drift.pitch - .6 * Math.sin(t * .06 + 2) * life) * Math.PI / 180;
  const dir = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  return { pos: [T[0] + dir[0] * d, T[1] + dir[1] * d, T[2] + dir[2] * d], f: [-dir[0], -dir[1], -dir[2]], d, sx: ORB.sx(q), sy: ORB.sy(q) };
}
/* after 此刻 (:8119's camera): eye and target relative to the spark (TIP), landscape; narrow screens stand further back */
const CK = [
  [A2.tilt[1], [1.45, .28, 2.75], [1.0, .03, 0]],
  [10.9, [1.5, .27, 2.8], [1.03, .03, 0]],
  [11.12, [1.75, .3, 3.0], [1.45, .03, 0]],
  [11.5, [2.4, .8, 5.6], [1.7, .05, 0]],
  [12.06, [1.9, .52, 5.9], [1.35, .03, 0]],
  [12.62, [1.45, .36, 5.1], [1.05, .02, 0]],
  [13.18, [.95, .22, 3.4], [.7, 0, 0]],
  [13.72, [1.6, .55, 5.0], [1.25, .02, 0]],
  [14.34, [1.5, .38, 5.3], [1.12, 0, 0]],
];
let CAM2 = null, CAM2k = '';
function keys2(fit) {
  const K = CK.map(([u, e, g]) => { const tg = [TIP[0] + g[0], TIP[1] + g[1], TIP[2] + g[2]]; return [u, tg.map((x, j) => x + (e[j] - g[j]) * fit), tg]; });
  return [0, 1, 2].map(j => [pchip(K.map(k => [k[0], k[1][j]])), pchip(K.map(k => [k[0], k[2][j]]))]);
}
function camA(u, t, asp, portrait, fov) {
  const fit = portrait ? 2.05 : asp < 1.25 ? lerp(1.45, 1, (asp - .78) / .47) : 1, key = fit.toFixed(3);
  if (key !== CAM2k) { CAM2 = keys2(fit); CAM2k = key; }
  const uu = clamp(u, CK[0][0], CK[CK.length - 1][0]);
  let E = [0, 1, 2].map(j => CAM2[j][0](uu)), T = [0, 1, 2].map(j => CAM2[j][1](uu)), sx = 0, sy = 0;
  const dm = RM ? .3 : 1;   // a slow drift (the ending's own camera takes over, and stills it, from the swing on)
  E[0] += Math.sin(t * .11) * .012 * dm; E[1] += Math.sin(t * .07 + 1) * .008 * dm;
  const k = ss(A2.tilt[0], A2.tilt[1], u);
  if (k < 1) {   // 此刻: the opening's own camera hands over as it looks down; the fire rises into the frame first, then the frame turns
    const fl = Math.hypot(T[0] - E[0], T[1] - E[1], T[2] - E[2]);
    const c = inside(u, t, true), kx = k * k * k, ky = 1 - Math.pow(1 - k, 1.6);
    const la = c.pos.map((x, i) => x + c.f[i] * fl);   // where the opening looks, as far away as the new target
    T = [lerp(la[0], T[0], kx), lerp(la[1], T[1], ky), lerp(la[2], T[2], ky)];
    E = [lerp(c.pos[0], E[0], kx), lerp(c.pos[1], E[1], ky), lerp(c.pos[2], E[2], ky)];
    sx = lerp(portrait ? 0 : .15, 0, kx); sy = lerp(portrait ? .06 : 0, 0, k);
  }
  return endCam(E, T, sx, sy, u, t, asp, portrait, fov);
}
/* the ending (:8120's): face-on to the reactor's centre O, a slow push in (the breath before the shot), the blast's knock-back */
function endCam(E, T, sx, sy, u, t, asp, portrait, fov) {
  const pi = portrait ? 1 : 0, nk = portrait ? Math.sqrt(clamp(.46 / asp, .5, 1)) : 1;
  const fin = ss(TC.swing[0], TC.swing[1], u), push = ss(TC.swing[1], FIRE_U - .02, u);
  const dCh = portrait ? D_CH[1] * lerp(.78, 1, (nk - .7071) / .2929) : D_CH[0], dIn = portrait ? D_IN[1] * lerp(.78, 1, (nk - .7071) / .2929) : D_IN[0];
  let D = lerp(dCh, dIn, push), syF = SY_IN[pi], sxF = 0;
  const tau = S.clip.tau;
  if (tau > 0) {   // the shot: one more breath in, then the blast knocks the camera back to where the logo will stand
    const a = tau - CL.boom, kick = a > 0 ? Math.min(1, (1 - Math.exp(-a / .3)) / (1 - Math.exp(-1.9 / .3))) : 0;
    D = lerp(dIn * (1 - .035 * ss(0, CL.boom, tau)), finaleFrame?.d ?? D_END[pi], kick);
    syF = lerp(SY_IN[pi], finaleFrame?.sy ?? SY_END[pi], kick); sxF = (finaleFrame?.sx ?? 0) * kick;
  }
  E = E.map((e, i) => lerp(e, [O[0], O[1], O[2] + D][i], fin)); T = T.map((x, i) => lerp(x, O[i], fin));
  sx = lerp(sx, sxF, fin); sy = lerp(sy, syF, fin);
  const f = [T[0] - E[0], T[1] - E[1], T[2] - E[2]], fl = Math.hypot(f[0], f[1], f[2]) || 1;
  for (let i = 0; i < 3; i++) E[i] += S.shake[i];   // the blast moves the camera, it doesn't re-aim it
  const P = M4.persp(fov, asp, .01, 60, sx, sy), V = M4.view(E, f.map(v => v / fl)), VP = M4.mul(P, V);
  const r = Math.hypot(E[0], E[1], E[2]);
  return { pos: E, VP, IVP: M4.inv(VP), fov, near: .01, d: r, r };
}
function camera(u, t, w, h, forceHome) {
  const asp = w / h, portrait = asp < .78, home = forceHome || u >= CUT;
  const fov = (portrait ? 64 : 52) * Math.PI / 180;
  if (!forceHome && u >= A2.tilt[0]) return camA(u, t, asp, portrait, fov);
  let pos, f, sx = portrait ? 0 : .15, sy = portrait ? .06 : 0, d;
  if (home || u < 3.25) { const c = inside(u, t, home); pos = c.pos; f = c.f; d = Math.hypot(pos[0], pos[1], pos[2]); }
  if (!home && u > 3) {
    const o = orbit(u, t, asp, portrait), k = ss(3, 3.25, u);
    const osx = portrait ? 0 : o.sx, osy = portrait ? lerp(.06, .12, ss(3.3, 4, u)) + .1 * ss(7.4, 7.9, u) : o.sy;
    if (k < 1 && pos) {
      pos = pos.map((x, i) => lerp(x, o.pos[i], k));
      const fm = f.map((x, i) => lerp(x, o.f[i], k)), fl = Math.hypot(fm[0], fm[1], fm[2]); f = fm.map(x => x / fl);
      sx = lerp(sx, osx, k); sy = lerp(sy, osy, k);
    } else { pos = o.pos; f = o.f; sx = osx; sy = osy; }
    d = o.d;
  }
  const near = clamp(d * .002, .004, 60), far = d * 2000 + 100;
  const P = M4.persp(fov, asp, near, far, sx, sy), V = M4.view(pos, f), VP = M4.mul(P, V);
  return { pos, VP, IVP: M4.inv(VP), fov, near, d, r: Math.hypot(pos[0], pos[1], pos[2]) };
}

/* ═══ shaders ═══ */
const HEAD = `#version 300 es
precision highp float;
const vec3 CRIM = vec3(1., .0423, .0497);
`;
const OFF = 'gl_Position = vec4(2., 2., 2., 1.); return;';
// the shot, per site: pour into the reactor, sit in the nucleus, shiver when the neutron arrives, go, hang, come back onto the logo
const COLLIDE = `
uniform vec4 uCg;   // the reactor's x, nucleus radius, where the star pours out (x), swirl
uniform vec4 uCd;   // drain progress 0 → 1
uniform vec4 uCk;   // the shot (s): clock, the neutron arrives, it goes, wobble strength
uniform vec4 uCc;   // the catch: start (s), stagger (s), each flight (s), arc
uniform vec4 uCl;   // world per icon unit, icon x of the empty centre, blast reach, streak exposure (s)
uniform vec2 uOy;   // the reactor's y and z (the logo's plane)
uniform vec4 uSrc;  // where the matter pours from: the star's centre and radius
float h1, h2, h3, dl; vec3 dirR;
mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec3 coreAt(float t, float wob){   // its place in the nucleus (first in sits nearest the middle); before it goes it shivers, stretches and pinches
  float pulse = 1. + .05*sin(6.2831853*1.3*t + h2*2.) + .03*sin(6.2831853*2.9*t + 1.3);
  vec3 q = dirR*uCg.y*pow(.06 + .94*dl, .34)*(.84 + .16*h1)*pulse;
  if (wob > 0.) {
    float s = .5 + .5*sin(wob*26. + 1.5);
    q.x *= 1. + wob*(.35 + .4*s);
    q.yz *= (1. - .22*wob*s)*(1. - .55*wob*exp(-q.x*q.x/(uCg.y*uCg.y*.16)));
  }
  return vec3(uCg.x, uOy) + q;
}
vec3 blastAt(vec3 c0, float a){   // thrown out in every direction, slowing as it goes
  float R = uCl.z*mix(.5, 1., pow(h1, .45))*(h3 > .9 ? 1.8 : 1.);   // mostly a shell; one in ten flies much further
  vec3 d = dirR;
  d.yz = rot2(.8*(h2 - .5)*(1. - exp(-a/.4)))*d.yz;   // the tracks curl a little
  return c0 + d*(R*(1. - exp(-a/.17)) + .09*a);
}
vec3 markAt(){ return vec3(uCg.x + (aT.x - uCl.y)*uCl.x, uOy.x - aT.y*uCl.x, uOy.y); }
// where this site is at shot-clock tau · st: x drained (0 → 1), y heat, z caught (0 → 1), w how far it has cooled
vec3 placeAt(vec3 p0, float t, float tau, out vec4 st){
  st = vec4(0.);
  float e = uCk.x > 0. ? 1. : clamp((uCd.x*1.75 - dl)/.75, 0., 1.);
  e = e*e*(3. - 2.*e); st.x = e;
  if (e <= 0.) return p0;
  float wob = tau > uCk.y ? clamp((tau - uCk.y)/(uCk.z - uCk.y), 0., 1.) : 0.;
  if (tau < uCk.z) {   // out of the mind through its near side, swirling about the axis, into the nucleus
    vec3 c = coreAt(t, wob*wob*uCk.w), B = vec3(uCg.z + .08*h1, uOy.x + dirR.y*.07, uOy.y + dirR.z*.07);
    float ib = 1. - e;
    vec3 p = ib*ib*p0 + 2.*ib*e*B + e*e*c;
    p.yz = uOy + rot2(uCg.w*(.7 + .6*h2)*4.*e*ib)*(p.yz - uOy);   // swirling about the reactor's own axis
    st.y = max(4.*e*ib, e*e);
    return p;
  }
  // it goes; then the reactor takes each site back, in its turn, along an arc onto its own place in the logo (the bar last)
  vec3 c0 = coreAt(t, uCk.w);
  float a = tau - uCk.z;
  st.y = 1.; st.w = 1. - exp(-a/.32);
  float s0 = uCc.x + uCc.y*mix(h3*.75, .6 + .4*h3, step(1.5, aT.z));
  float k = clamp((tau - s0)/uCc.z, 0., 1.);
  if (k <= 0.) return blastAt(c0, a);
  vec3 P = blastAt(c0, s0 - uCk.z), C = markAt();
  vec2 dv = C.xy - P.xy; float dd = length(dv);
  vec2 n = dd > 1e-4 ? vec2(-dv.y, dv.x)/dd : vec2(0.);
  vec3 B = vec3(.5*(P.xy + C.xy) + n*dd*uCc.w*(.6 + .8*h2), uOy.y + (P.z - uOy.y)*.35);
  k = k*k*k*(k*(k*6. - 15.) + 10.);
  st.z = k;
  float ib = 1. - k;
  return ib*ib*P + 2.*ib*k*B + k*k*C;
}`;
const VS_SITE = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec3 aP; layout(location=2) in vec2 aS; layout(location=3) in float aF;
layout(location=4) in vec4 aC; layout(location=5) in vec4 aT;
uniform mat4 uVP; uniform vec2 uRes; uniform float uT, uVis, uBase, uPx, uFocus, uCoc, uDpr, uFl, uL0, uSB, uR, uDim, uOut, uOwn;
uniform vec2 uWave; uniform vec4 uWv[3]; uniform vec3 uWa;
uniform vec4 uGc;   // brightness per site: in transit, in the nucleus, thrown out
uniform vec4 uGf;   // …and on the logo: rays, -, bar; w: fade under the real logo
out vec2 vQ; out vec3 vA; out vec3 vCore; out vec3 vHalo; out float vL;
const vec3 LRED = vec3(.672, .0075, .0343);   // #D61534, the logo's red
const vec3 WHT = vec3(1., .97, .94);
${COLLIDE}
void main(){
  h1 = fract(aC.z*7.31 + aC.w*3.17); h2 = fract(aC.z*3.71 + aC.w*9.13); h3 = fract(aC.z*5.13 + aC.w*1.91 + .37); dl = aC.x;
  float zz = aC.w*2. - 1., az = aC.z*6.2831853, sz = sqrt(max(1. - zz*zz, 0.));
  dirR = vec3(zz, sz*cos(az), sz*sin(az));
  vec3 P = aP*uR, Pp = P;
  vec4 st = vec4(0.);
  float wc = 0.;
  if (uCd.x > 0. || uCk.x > 0.) {
    P = placeAt(uSrc.xyz + aP*uSrc.w, uT, uCk.x, st); Pp = P;
    if (uCk.x > uCk.z) { vec4 s2; Pp = placeAt(uSrc.xyz + aP*uSrc.w, uT, max(uCk.x - uCl.w, uCk.z), s2); }
    wc = smoothstep(0., .2, st.x);
  }
  vec4 c = uVP*vec4(P, 1.);
  float z = c.w;
  if (z < .03 || uL0 <= 0.) { ${OFF} }
  // the mind's own look: dormant sites, flashes, thinking
  float f = uT - aF;
  float fl = f >= 0. ? (1. - exp(-f/.035))*exp(-f/.8) : 0.;
  float ag = f >= 0. ? exp(-f/6.) : 0.;
  float wv = uWave.y*exp(-pow((length(aP) - uWave.x)/.075, 2.));   // the first thought, crossing the whole mind
  float wq = 0.;                                                     // later thoughts: wavefronts from where each starts
  for (int i = 0; i < 3; i++) { float dd = length(aP - uWv[i].xyz) - uWv[i].w; wq += uWa[i]*exp(-dd*dd*130.); }
  float rev = smoothstep(aS.y, aS.y + .05, uVis);
  float mag = aS.x*aS.x*aS.x;
  float tw = .8 + .2*sin(uT*(.6 + aS.x*2.1) + aS.y*61.);
  float rq = max(length(aP), 1e-3), fr = sin(3.14159*rq)/(3.14159*rq);   // seen from outside: brightest at the centre, soft at the rim
  float own = (1. - wc)*uOwn;   // in the second half only the star's matter on its way in shows, never the mind's own look
  float dorm = uBase*rev*(.035 + .965*mag)*tw*uL0*uSB*uDim*(1. + 12.*wq)*mix(1., .1 + .9*fr, uOut)*own;
  float att = mix(1., .5, smoothstep(.45, 1.8, z));
  float hA = ((fl*.5 + ag*.03 + wv*.3)*uFl*uL0*uSB + wq*.42*uDim)*att*own;
  fl *= own;
  // the shot's look: one even light per site; white-hot → crimson as it cools; white, or the logo's red, where it lands
  float bc = 0., heat = 0.; vec3 cc = vec3(0.);
  if (wc > 0.) {
    float inN = smoothstep(.55, 1., st.x), rr = length(P - vec3(uCg.x, uOy))/max(uCg.y, 1e-3);
    heat = st.y;
    bc = mix(uGc.x, uGc.y, inN)*(.6 + .4*h1);
    vec3 tint = h2 < .36 ? CRIM*1.35 : vec3(.84, .87, .95);   // on its way it keeps some of its own red
    cc = mix(tint, mix(CRIM*1.3, vec3(1., .86, .8), 1. - smoothstep(.15, .95, rr)), inN);   // the nucleus: white-hot inside, crimson at its skin
    if (uCk.x > uCk.y && uCk.x < uCk.z) { float w = (uCk.x - uCk.y)/(uCk.z - uCk.y); bc *= 1. + 1.8*w*w; cc = mix(cc, vec3(1., .9, .86), .55*w); }
    if (uCk.x >= uCk.z) {
      float k = st.z, g = aT.z;
      vec3 hc = mix(vec3(1., .93, .88)*1.3, h2 < .2 ? vec3(1., .62, .58) : CRIM*1.45, smoothstep(0., .8, st.w));
      bc = mix(mix(uGc.y*1.6, uGc.z*(1.55 - .85*st.w), smoothstep(0., .14, uCk.x - uCk.z)), g > 1.5 ? uGf.z : uGf.x, k);
      cc = mix(hc, g > 1.5 ? LRED : WHT, k);
      heat = 1. - k;
    }
    bc *= wc*uGf.w;
  }
  if (dorm < 1e-4 && hA < .002 && bc < 1e-4) { ${OFF} }
  float fx = fl + wv*.5;
  float ppu = uPx/z;
  float coc = uCoc*abs(1./z - 1./uFocus)*uDpr;
  float cs0 = .85*uDpr;
  float cs = max(cs0*(1. + 1.1*fx), coc);
  float en = (cs0*cs0)/(cs*cs)*(1. + 1.1*fx)*(1. + 1.1*fx);
  float csc = cs0*(1. + .45*heat);   // hot sites burn a touch wider
  float hs = clamp(.0035*ppu*uR, 1.4*uDpr, 8.*uDpr);
  float sig = mix(cs, csc, wc);
  float rad = hA > .002 ? max(sig*3., hs*4.) : sig*3.;
  rad = min(rad, 120.*uDpr);
  // a streak: the quad runs from where the site was a moment ago to where it is now
  vec4 cp = uVP*vec4(Pp, 1.);
  vec2 s1 = c.xy/c.w*.5*uRes, s0 = cp.w > .03 ? cp.xy/cp.w*.5*uRes : s1;
  vec2 dv = s1 - s0; float L = length(dv);
  float hl = L > .75 ? .5*L : 0.;
  vec2 ax = hl > 0. ? dv/L : vec2(1., 0.);
  float spread = 1./(1. + hl/max(sig, .5)*.9);   // a streak spreads one site's light along its length
  vCore = (vec3(.84, .87, .95)*dorm + vec3(1., .95, .92)*(fl*6.5*uFl + wv*1.4*own)*uL0*uSB)*en*att + cc*bc*(cs0*cs0)/(csc*csc)*spread;
  vHalo = CRIM*hA*mix(1., en, .7);
  vA = vec3(sig, hs, rad);
  vL = hl;
  vQ = vec2(aQ.x*(rad + hl), aQ.y*rad);
  gl_Position = vec4(((s0 + s1)*.5 + ax*vQ.x + vec2(-ax.y, ax.x)*vQ.y)/(.5*uRes), 0., 1.);
}`;
const FS_SITE = HEAD + `
in vec2 vQ; in vec3 vA; in vec3 vCore; in vec3 vHalo; in float vL; out vec4 o;
void main(){
  float r = length(vec2(max(abs(vQ.x) - vL, 0.), vQ.y));
  vec3 c = vCore*exp(-r*r/(vA.x*vA.x)) + vHalo*(exp(-r/vA.y)*.8 + exp(-r*r/(vA.y*vA.y*.25))*.6);
  c *= 1. - smoothstep(vA.z*.75, vA.z, r);
  o = vec4(c, 1.);
}`;
const SEG = `
  vec2 sh = (ch.xy/ch.w*.5 + .5)*uRes, st = (ct.xy/ct.w*.5 + .5)*uRes;
  vec2 d = sh - st; float L = length(d); vec2 dir = L > 1e-3 ? d/L : vec2(0., 1.); vec2 nr = vec2(-dir.y, dir.x);
  float w = SEGW*uDpr;
  vec2 p = mix(st - dir*w, sh + dir*w, aQ.y) + nr*aQ.x*w;
  vD = vec3(aQ.x*w, mix(-w, L + w, aQ.y), L);
  gl_Position = vec4(p/uRes*2. - 1., 0., 1.);
`;
const VS_THR = HEAD + `
#define SEGW 2.2
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in float aK;
uniform mat4 uVP; uniform vec2 uRes; uniform float uT, uDpr, uTail, uI, uI3, uI4, uR, uBack, uLeak, uMode;
out vec3 vD; out float vI;
void main(){
  bool lk = aK > .5 && aK < 1.5, cor = aK > 2.5 && aK < 3.5, lnk = aK > 3.5;
  float tail = lnk ? .26 : (cor ? .42 : uTail), I = lnk ? uI4 : (cor ? uI3 : uI);
  float e = uT - aA.w;
  if (I <= 0. || e < 0. || e > aB.w + tail) { ${OFF} }
  vec3 H = mix(aA.xyz, aB.xyz, clamp(e/aB.w, 0., 1.)), T = mix(aA.xyz, aB.xyz, clamp((e - tail)/aB.w, 0., 1.));
  vec4 ch = uVP*vec4(H*uR, 1.), ct = uVP*vec4(T*uR, 1.);
  if (ch.w < .03 || ct.w < .03) { ${OFF} }
  float fade = lk ? (1. - smoothstep(1., 1.35 + 1.4*uLeak, length(H)))*(1. + 1.3*uLeak) : (aK > 1.5 && aK < 2.5 ? .5 : 1.);
  if (cor) fade = (1. - smoothstep(1.25, 3.3, length(H)))*mix(1., smoothstep(-.1, .35, normalize(aB.xyz - aA.xyz).x), uBack);
  if (lnk) { vec2 n = ch.xy/ch.w; fade *= 1. - .75*(1. - smoothstep(-.2, .15, n.x))*(1. - smoothstep(-.35, -.05, n.y)); }   // keep the copy clear
  float arr = 1. - smoothstep(aB.w, aB.w + tail, e);
  float gain = (lk && uMode < .5) ? clamp(1.1/ch.w, .45, 1.8) : clamp(.6/ch.w, .3, 1.8);   // before the cut, leaks read a little brighter
  vI = I*fade*gain*(.3 + .7*arr);
  ${SEG}
}`;
const FS_THR = HEAD + `
in vec3 vD; in float vI; out vec4 o; uniform float uDpr;
void main(){
  float L = max(vD.z, .5), a = clamp(vD.y/L, 0., 1.);
  float dy = vD.y < 0. ? -vD.y : max(vD.y - L, 0.), d2 = vD.x*vD.x + dy*dy;
  float k = exp(-d2/(.5*uDpr*uDpr)) + .3*exp(-d2/(3.5*uDpr*uDpr));
  float g = pow(a, 1.5);
  o = vec4(mix(CRIM*.8, vec3(1., .93, .9)*1.9, g*g)*k*g*vI, 1.);
}`;
const VS_EMB = HEAD + `
#define SEGW 4.5
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aS;
uniform mat4 uVP; uniform vec2 uRes; uniform float uT, uDpr, uH, uI, uV; uniform vec3 uF;
out vec3 vD; out vec3 vC;
vec3 pos(float age){
  vec3 p0 = uF + vec3(cos(aS.z*6.2832), 0., sin(aS.z*6.2832))*(.06*sqrt(aS.y));
  float y = uV*age*(.75 + .5*aS.w) + .006*age*age;
  float sp = (.008 + .011*age)*(.5 + aS.x);
  vec3 wob = vec3(sin(age*.8 + aS.z*40.) + .45*sin(age*2.1 + aS.w*20.), 0., cos(age*.7 + aS.y*30.) + .45*sin(age*1.9 + aS.x*17.))*sp;
  return p0 + vec3(0., y, 0.) + wob;
}
void main(){
  float T = 17.;
  float age = mod(uT + aS.x*T*3.7, T);
  float life = uH/uV*(.5 + .7*aS.y);
  if (uI <= 0. || age > life) { ${OFF} }
  float k = age/life;
  vec4 ch = uVP*vec4(pos(age), 1.), ct = uVP*vec4(pos(max(age - .035, 0.)), 1.);
  if (ch.w < .03 || ct.w < .03) { ${OFF} }
  float fl = .62 + .38*sin(uT*(9. + aS.w*7.) + aS.x*50.)*sin(uT*(5.3 + aS.z*3.) + aS.y*31.);
  float b = uI*smoothstep(0., .05, k)*(1. - smoothstep(.45, 1., k))*fl*(1.2 - .6*k)*clamp(.8/ch.w, .4, 1.6)*(.45 + 2.2*aS.w*aS.w*aS.w);
  vC = mix(vec3(1., .86, .78)*3., CRIM*1.3, smoothstep(.15, .75, k))*b*(1.15 - .7*k);
  ${SEG}
}`;
const FS_EMB = HEAD + `
in vec3 vD; in vec3 vC; out vec4 o; uniform float uDpr;
void main(){
  float L = max(vD.z, .5), a = clamp(vD.y/L, 0., 1.);
  float dy = vD.y < 0. ? -vD.y : max(vD.y - L, 0.), d2 = vD.x*vD.x + dy*dy;
  o = vec4(vC*(exp(-d2/(1.1*uDpr*uDpr)) + .4*exp(-d2/(6.*uDpr*uDpr)) + .07*exp(-sqrt(d2)/(1.8*uDpr)))*(.25 + .75*a), 1.);
}`;
const NOISE = `
float h13(vec3 p){ p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }
float vn(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
// a copy of the mind: too many to simulate, so each one is drawn as what it looks like from afar
const VS_SW = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec3 aP; layout(location=2) in vec4 aG;
uniform mat4 uVP; uniform vec2 uRes; uniform float uPx, uDpr, uFront, uFW, uVis, uNear, uGhost, uSkip;
out vec2 vQ; out vec4 vA; out vec2 vB;
void main(){
  vec4 c = uVP*vec4(aP, 1.);
  if (c.w < uNear || uVis <= 0.) { ${OFF} }
  float df = uFront - aG.x;
  float lit = smoothstep(0., uFW, df);
  float fl = df > 0. ? exp(-df/(uFW*1.5)) : 0.;
  float rp = uPx/c.w;
  float on = max(lit, uGhost*smoothstep(2.*uDpr, 6.*uDpr, rp))*uVis;   // waiting copies show only when near enough to resolve
  if (gl_InstanceID == 0) on *= 1. - uSkip;
  if (on < .003) { ${OFF} }
  float rq = clamp(max(rp*1.45, 3.5*uDpr), 0., 520.*uDpr);
  vA = vec4(rp, lit, fl, aG.z);
  vB = vec2(on, rq);
  vQ = aQ*rq;
  gl_Position = vec4(c.xy/c.w + aQ*rq*2./uRes, 0., 1.);
}`;
const FS_SW = HEAD + NOISE + `
in vec2 vQ; in vec4 vA; in vec2 vB; out vec4 o;
uniform float uT, uDpr, uGain, uFar;
void main(){
  float rp = vA.x, lit = vA.y, fl = vA.z, sd = vA.w, on = vB.x;
  float r = length(vQ), pt = 1.25*uDpr;
  vec3 c;
  if (rp < pt) {
    float g = exp(-r*r/(pt*pt*.8));
    float flux = mix(.2, .8, smoothstep(.15*uDpr, pt, rp));
    c = (CRIM*(.45 + .8*lit + .6*fl) + vec3(1., .9, .86)*(.05*lit + .3*fl))*g*flux*uFar;
  } else {
    vec2 q = vQ/rp; float q2 = dot(q, q);
    float body = sqrt(max(1. - q2, 0.));
    float core = exp(-q2/.085);
    vec2 gq = vQ/(2.3*uDpr) + sd*131.;
    vec2 id = floor(gq), f = fract(gq) - .5;
    float h1 = h13(vec3(id, 1.)), h2 = h13(vec3(id, 2.)), h3 = h13(vec3(id, 3.)), h4 = h13(vec3(id, 4.));
    float dd = length(f - (vec2(h3, h4) - .5)*.45);
    float dens = body*clamp(18./rp, .12, .6), nearK = 1. - smoothstep(70.*uDpr, 170.*uDpr, rp);
    float tw = .7 + .3*sin(uT*(1. + 3.*h2) + h1*50.);
    float star = step(h1, dens)*exp(-dd*dd/.035)*(.12 + .9*h2*h2*h2*h2)*tw;
    float spark = step(.99, fract(h2*7. + uT*(.08 + .1*h3)))*step(h1, dens*1.6)*exp(-dd*dd/.05);
    float hot = exp(-q2/.012);
    c = (vec3(.84, .87, .95)*star*(.25 + .75*lit) + (vec3(1., .9, .85) + CRIM)*spark*lit*.9)*nearK
      + CRIM*(core*(.06 + .62*lit + .7*fl) + hot*(.5*lit + .6*fl)) + vec3(1., .9, .86)*hot*(.06*lit + .25*fl)
      + vec3(.84, .87, .95)*.035*body*lit*nearK;
    c *= (1. - smoothstep(.9, 1., r/vB.y))*min(1., pow(80.*uDpr/rp, .8));
  }
  o = vec4(c*on*uGain, 1.);
}`;
// the galaxy: white starlight that can go out, red thought that stays
const VS_GAL = HEAD + `
layout(location=0) in vec2 aQ; layout(location=1) in vec3 aP; layout(location=2) in vec4 aG; layout(location=3) in float aE;
uniform mat4 uVP; uniform vec2 uRes; uniform float uDpr, uFront, uFW, uDeath, uDW, uVis, uNear, uBreath, uSkip, uGain, uRedK;
out vec2 vQ; out vec3 vW; out vec3 vR; out vec3 vS;
void main(){
  vec4 c = uVP*vec4(aP, 1.);
  if (c.w < uNear || uVis <= 0.) { ${OFF} }
  float df = uFront - aG.x;
  float lit = smoothstep(0., uFW, df);
  float fl = df > 0. ? exp(-df/(uFW*1.6)) : 0.;
  float alive = 1. - smoothstep(aG.y - uDW, aG.y, uDeath);
  float b = aG.z;
  vec3 tc = mix(vec3(1., .82, .66), vec3(.74, .84, 1.), aG.w);
  float wl = b*alive*(gl_InstanceID == 0 ? 1. - uSkip : 1.)*pow(aE, .3);
  vW = tc*wl*uVis*uGain;
  vR = CRIM*(lit*(.1 + .22*b)*uBreath*uRedK + fl*.7)*aE*uVis*uGain;
  if (wl < .002 && lit + fl < .002) { ${OFF} }
  float s = (.7 + .55*b)*uDpr, rh = 1.7*uDpr;
  float rq = max(s*3.2, lit + fl > 0. ? rh*3.2 : 0.);
  vS = vec3(s, rh, rq);
  vQ = aQ*rq;
  gl_Position = vec4(c.xy/c.w + aQ*rq*2./uRes, 0., 1.);
}`;
const FS_GAL = HEAD + `
in vec2 vQ; in vec3 vW; in vec3 vR; in vec3 vS; out vec4 o;
void main(){
  float r2 = dot(vQ, vQ), r = sqrt(r2);
  vec3 c = vW*exp(-r2/(vS.x*vS.x)) + vR*(exp(-r2/(vS.y*vS.y)) + .25*exp(-r/vS.y));
  c *= 1. - smoothstep(.8*vS.z, vS.z, r);
  o = vec4(c, 1.);
}`;
// a chain link: the head travels parent → child as the front passes; a faint thread stays
const VS_LNK = HEAD + `
#define SEGW 1.5
layout(location=0) in vec2 aQ; layout(location=1) in vec3 aA; layout(location=2) in vec3 aB; layout(location=3) in vec4 aG;
uniform mat4 uVP; uniform vec2 uRes; uniform float uDpr, uFront, uFW, uVis, uNear, uResid, uHead, uMaxL;
out vec3 vD; out vec2 vI;
void main(){
  float k = clamp((uFront - aG.x)/max(aG.y - aG.x, 1e-6), 0., 1.);
  if (k <= 0. || uVis <= 0. || length(aB - aA) > uMaxL) { ${OFF} }
  vec3 H = mix(aA, aB, k);
  vec4 ch = uVP*vec4(H, 1.), ct = uVP*vec4(aA, 1.);
  if (ch.w < uNear || ct.w < uNear) { ${OFF} }
  float after = max(uFront - aG.y, 0.);
  vI = vec2(uResid*aG.z, uHead*(.4 + .6*aG.z)*exp(-after/max(uFW, 1e-5)))*uVis;
  ${SEG}
}`;
const FS_LNK = HEAD + `
in vec3 vD; in vec2 vI; out vec4 o; uniform float uDpr;
void main(){
  float L = max(vD.z, .5);
  float dy = vD.y < 0. ? -vD.y : max(vD.y - L, 0.), d2 = vD.x*vD.x + dy*dy;
  float k = exp(-d2/(.4*uDpr*uDpr)) + .25*exp(-d2/(2.5*uDpr*uDpr));
  float hd = exp(-max(L - vD.y, 0.)/(9.*uDpr));
  o = vec4((CRIM*vI.x + mix(CRIM*1.2, vec3(1., .93, .9)*2., hd*hd)*vI.y*hd)*k, 1.);
}`;
// one glowing point light (the white star, the galaxy's core)
const VS_GLOW = HEAD + `
layout(location=0) in vec2 aQ;
uniform mat4 uVP; uniform vec2 uRes; uniform vec3 uPos; uniform float uRad, uHalo, uPx, uDpr, uNear, uI;
out vec2 vQ; out vec3 vS;
void main(){
  vec4 c = uVP*vec4(uPos, 1.);
  if (c.w < uNear || uI <= 0.) { ${OFF} }
  float rc = max(uRad*uPx/c.w, .8*uDpr), rh = max(uHalo*uPx/c.w, 1.5*uDpr);
  float rq = min(rh*7., 2400.*uDpr);
  vS = vec3(rc, rh, rq);
  vQ = aQ*rq;
  gl_Position = vec4(c.xy/c.w + aQ*rq*2./uRes, 0., 1.);
}`;
const FS_GLOW = HEAD + `
in vec2 vQ; in vec3 vS; out vec4 o; uniform vec3 uCol, uCore; uniform float uI;
void main(){
  float r = length(vQ);
  float core = exp(-r*r/(vS.x*vS.x));
  float halo = pow(vS.y*vS.y/(r*r + vS.y*vS.y), 1.25);
  vec3 c = (uCore*core + uCol*halo)*uI;
  c *= 1. - smoothstep(.6*vS.z, vS.z, r);
  o = vec4(c, 1.);
}`;
const VS_FULL = `#version 300 es
out vec2 vUV;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUV = p; gl_Position = vec4(p*2. - 1., 0., 1.); }`;
// the human line, the reactor and the logo, as light on the plane z = 0: each pixel's ray meets the plane, distances are in icon units
const FS_MARK = HEAD + `
in vec2 vUV; out vec4 o;
uniform mat4 uIVP; uniform vec3 uCam, uO; uniform float uT, uS, uCx, uRyI, uRed, uBr;
uniform vec4 uLn, uLn2, uRy, uPl, uRod, uLk; uniform vec2 uCh;
const vec3 WHT = vec3(1., .97, .94);
const vec3 LRED = vec3(.672, .0075, .0343);   // #D61534, the logo's red
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/max(dot(ba, ba), 1e-6), 0., 1.); return length(pa - ba*h); }
float rays(vec2 q, float pv, float pd){   // the four rays, grown to pv (the verticals) and pd (the diagonals) from their inner ends
  return min(min(seg(q, vec2(2., -18.), vec2(2., -18. - 12.*pv)), seg(q, vec2(2., 18.), vec2(2., 18. + 12.*pv))),
             min(seg(q, vec2(15., -10.), vec2(15. + 9.*pd, -10. - 9.*pd)), seg(q, vec2(15., 10.), vec2(15. + 9.*pd, 10. + 9.*pd))));
}
void main(){
  vec4 pf = uIVP*vec4(vUV*2. - 1., 1., 1.);
  vec3 d = normalize(pf.xyz/pf.w - uCam);
  float tt = (uO.z - uCam.z)/(abs(d.z) < 1e-5 ? -1e-5 : d.z);
  vec3 P = uCam + d*clamp(tt, 0., 400.);
  vec2 q = vec2((P.x - uO.x)/uS + uCx, -(P.y - uO.y)/uS);
  float px = max(length(dFdx(q)), length(dFdy(q))) + 1e-4;   // icon units per pixel
  vec3 c = vec3(0.);
  float lp = uLk.y > 0. ? exp(-pow((length(q - vec2(3.65, 0.)) - uLk.x)/5., 2.))*uLk.y : 0.;   // once it holds: one pulse runs out along every stroke
  // the line of human history: it shudders when the shot goes off, and in the end it is the arrow
  vec2 tip = vec2(uLn.z, 0.);
  float al = uLn.z - q.x;
  vec2 qa = q;
  if (uLk.z > 0. && al > 0.) qa.y -= uLk.z*sin(al*.22 - uLk.w*30.)*exp(-al/45.);
  float dl = seg(qa, vec2(uLn.y, 0.), tip);
  float fx = smoothstep(uLn.y, uLn.z, q.x);   // transparent far away, solid at the head: the logo's own fade
  float sd = dl - uLn.w;
  if (uCh.x > 0.) sd = min(sd, min(seg(q, tip, tip + vec2(-12., -12.)*uCh.x), seg(q, tip, tip + vec2(-12., 12.)*uCh.x)) - uCh.y);
  float e = dl/px, es = max(sd, 0.)/px;
  float thin = exp(-e*e*1.3);
  float solid = clamp(.5 - sd/px, 0., 1.)*step(.001, max(uLn.w, uCh.y));
  float glow = exp(-es/3.)*.1 + exp(-es/18.)*.022;
  float ph = fract((al + uPl.x*uT)/uPl.y), pd = min(ph, 1. - ph)*uPl.y;
  float pulse = exp(-pd*pd/30.)*smoothstep(0., 14., al)*exp(-e*e*.9);   // one generation hands it to the next
  float dh = length(q - tip)/px;
  float head = exp(-dh/2.4)*.45 + exp(-dh*dh/2.)*1.3;
  c += WHT*uLn.x*(fx*(thin*1.5*uLn2.x + solid*2.2*uLn2.w*(1. + 1.4*lp) + glow + pulse*1.1*uLn2.y) + head*uLn2.z);
  // the shot: one neutron runs the whole length of the line, leaves its head and crosses into the nucleus
  if (uPl.w > 0.) {
    vec2 nq = q - vec2(uPl.z, 0.);
    float dn = length(nq)/px, behind = max(-nq.x, 0.);
    float trail = exp(-behind/18.)*exp(-q.y*q.y/(px*px)*1.1)*step(nq.x, 0.)*smoothstep(uLn.y, uLn.y + 24., q.x);
    c += vec3(1., .95, .92)*uPl.w*(exp(-dn*dn/3.)*2.8 + exp(-dn/6.)*.45 + trail*1.7);
  }
  // the reactor, built in the gap: four rods and one channel round the empty centre
  if (uRod.z > 0.) {
    float dr = abs(rays(q, uRod.x, uRod.x) - 3.4*smoothstep(.35, .95, uRod.x))/px;
    c += WHT*uRod.z*(exp(-dr*dr*1.1)*.85 + exp(-dr/4.)*.05);
    if (uRod.y > 0.) { float db = abs(seg(q, vec2(17., 0.), vec2(17. + 13.*uRod.y, 0.)) - 3.4*smoothstep(.35, .95, uRod.y))/px; c += vec3(1., .42, .44)*uRod.z*(exp(-db*db*1.1)*.85 + exp(-db/4.)*.05); }
  }
  // the four rays, in light
  if (uRy.x > 0.) {
    float sr = rays(q, uRy.x, uRy.y) - uRy.z, esr = max(sr, 0.)/px;
    c += WHT*uRyI*(clamp(.5 - sr/px, 0., 1.)*2.2*(1. + 1.4*lp) + exp(-esr/3.)*.1 + exp(-esr/18.)*.022);
  }
  // the red bar's light (the bar itself is in the SVG on top)
  if (uRed > 0.) { float rr = max(seg(q, vec2(17., 0.), vec2(30., 0.)) - 3.4, 0.)/px; c += LRED*uRed*uBr*(exp(-rr/4.)*.55 + exp(-rr/20.)*.14)*(1. + 2.5*lp); }
  o = vec4(tt > 0. ? c : vec3(0.), 1.);
}`;
// A: humanity's line (:8119), a segment in space drawn at a constant pixel width (full-screen pass)
const FS_LN = HEAD + `
in vec2 vUV; out vec4 o;
uniform mat4 uIVP; uniform vec3 uCam; uniform float uT, uPxA;
uniform vec3 uLA, uLB; uniform vec4 uL;   // humanity's line: far end, head · intensity, fade length (world), pulses, glare
const vec3 WHT = vec3(1., .97, .94);
float h11(float x){ return fract(sin(x*127.1 + 3.7)*43758.5453); }
// a segment in space, seen along this pixel's ray: its distance in pixels, and where along it (0 → 1)
vec2 seg3(vec3 ro, vec3 rd, vec3 a, vec3 b){
  vec3 ba = b - a, w0 = a - ro;
  float A = dot(ba, ba), B = dot(ba, rd), D = dot(ba, w0), E = dot(rd, w0);
  float s = clamp((B*E - D)/max(A - B*B, 1e-9), 0., 1.);
  vec3 P = a + ba*s; float t = max(dot(P - ro, rd), 1e-4);
  return vec2(length(P - ro - rd*t)/(t*uPxA), s);
}
void main(){
  vec4 pf = uIVP*vec4(vUV*2. - 1., 1., 1.);
  vec3 d = normalize(pf.xyz/pf.w - uCam);
  vec3 c = vec3(0.);
  if (uL.x > 0.) {   // humanity's line: it runs off into the past; generations hand it on, at a steady pace
    vec2 r = seg3(uCam, d, uLA, uLB);
    float dT = (1. - r.y)*length(uLB - uLA), e = r.x;
    float fade = exp(-dT/uL.y)*(.3 + .7*exp(-dT/(uL.y*.2)));
    float ph = (dT + uT*.5)/.5, fr = fract(ph) - .5;   // fr < 0: ahead of the pulse's head, toward the tip
    float pulse = step(.35, h11(floor(ph)))*(fr < 0. ? exp(-fr*fr/.0006) : exp(-fr/.09))*(1. - smoothstep(3.5, 8., dT))*uL.z;
    float glare = 1. - uL.w*.45*max(0., sin(uT*31.)*sin(uT*17.3 + 1.)*sin(uT*5.1))*exp(-dT/.8);
    c += WHT*uL.x*glare*(exp(-e*e*1.2)*(1.1*fade + 1.9*pulse) + (exp(-e/2.6)*.12 + exp(-e/12.)*.025)*(fade + 1.5*pulse));
  }
  o = vec4(c, 1.);
}`;
// a star (or a nucleus, or humanity's beam): boiling plasma on a sphere, a corona of streamers; flattened along the line near light speed
const VS_SUN = HEAD + `
layout(location=0) in vec2 aQ;
uniform mat4 uVP; uniform vec2 uRes; uniform vec3 uC; uniform float uR, uExt, uPx;
out vec2 vN;
void main(){
  vec4 c = uVP*vec4(uC, 1.);
  float ext = uR*uExt;
  if (uR <= 0.) { ${OFF} }
  vec2 p = c.w < ext*1.3 ? aQ : c.xy/c.w + aQ*(ext*uPx/c.w)*2./uRes;   // close enough: the whole screen
  vN = p;
  gl_Position = vec4(p, 0., 1.);
}`;
const FS_SUN = HEAD + NOISE + `
in vec2 vN; out vec4 o;
uniform mat4 uIVP; uniform vec3 uCam, uC;
uniform float uR, uSq, uI, uHot, uWild, uCor, uLash, uT, uWhite, uSeed;
float fb(vec3 p){ return vn(p)*.5 + vn(p*2.03 + 5.1)*.3 + vn(p*4.11 - 2.3)*.2; }
float rdg(float x){ return 1. - abs(x*2. - 1.); }
void main(){
  vec4 pf = uIVP*vec4(vN, 1., 1.);
  vec3 d = normalize(pf.xyz/pf.w - uCam);
  vec3 ro = uCam - uC;
  vec3 oL = vec3(ro.x/uSq, ro.y, ro.z), dL = normalize(vec3(d.x/uSq, d.y, d.z));   // its own frame: flattened along the line
  float b = dot(oL, dL), h = b*b - dot(oL, oL) + uR*uR;
  vec3 pc = oL + dL*max(-b, 0.);             // closest approach to the centre
  float bi = length(pc)/uR;                  // …in radii
  vec3 nc = pc/max(length(pc), 1e-6);
  const vec3 WH = vec3(1., .96, .92);
  vec3 col = vec3(0.);
  float tm = uT;
  bool hit = h > 0. && -b - sqrt(max(h, 0.)) > 0.;
  if (hit) {   // the disc: boiling plasma, hottest in the bright cells and toward the centre
    vec3 p = (oL + dL*(-b - sqrt(h)))/uR;
    float mu = clamp(-dot(p, dL), 0., 1.);
    float ca = cos(tm*.03), sa = sin(tm*.03);
    vec3 q = vec3(ca*p.x + sa*p.z, p.y, -sa*p.x + ca*p.z)*3.2 + uSeed;
    float w = fb(q + vec3(0., tm*.1, tm*.06));
    float f = fb(q*2.1 + w*2.4 - vec3(tm*.08, 0., tm*.1));
    float cl = rdg(fb(q*4.6 + w*1.4 + tm*.15));
    float boil = clamp(f*1.3 - .3 + .4*cl*cl*cl, 0., 1.);
    // saturated, like the sun through a red filter: dark lanes, red plasma, orange cells; white-hot only while young or collapsing
    vec3 cs = mix(CRIM*.42, vec3(.9, .14, .07), smoothstep(.2, .55, boil));
    cs = mix(cs, vec3(1.3, .55, .2), smoothstep(.55, .85, boil*(.7 + .3*mu)));
    cs += WH*pow(mu, 6.)*.25*(.4 + boil);
    cs = mix(cs, WH*(1.05 + .8*boil), smoothstep(.55, 1., uHot));   // young or collapsing: white-hot, the cells still showing
    cs = mix(cs, WH*(1.5 + 1.5*boil), uWhite);
    col += cs*(.35 + .65*pow(mu, .5));
  }
  // the corona: streamers out along the radius; longer toward humanity when it lashes, and wherever it flares
  float rr = max(bi - 1., 0.);
  float lash = uLash*pow(max(-nc.x, 0.), 1.4);
  float fl = uWild*pow(clamp((vn(nc*2.3 + vec3(tm*.8, -tm*.55, tm*.65)) - .32)/.68, 0., 1.), 1.7)*(.8 + .4*sin(tm*6.1 + nc.y*9.));
  float L = .17*uCor*(1. + 3.2*lash + 3.2*fl);
  float st = fb(nc*5.5 + uSeed + vec3(0., 0., rr*.15/uCor - tm*.04)), sk = smoothstep(.45, .85, st);
  float streak = .06 + 1.6*sk*sk;
  float cor = exp(-rr/L)*streak*(1. + 2.6*fl + 1.1*lash) + exp(-rr/.04);
  vec3 cc = mix(CRIM*.85, mix(CRIM, vec3(1., .45, .25), .6), exp(-rr/.05));
  cc = mix(cc, WH, uWhite);
  col += cc*cor*(hit ? .08 : 1.)*.6;
  o = vec4(col*uI, 1.);
}`;
// the chain reaction that makes the star: neutrons in flight (uMode 0, segments) and the flashes where they land (uMode 1, sprites)
const VS_BST = HEAD + `
#define SEGW 1.7
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec2 aG;
uniform mat4 uVP; uniform vec2 uRes; uniform float uDpr, uPx, uAge, uMode, uI; uniform vec3 uO;
out vec3 vD; out vec3 vC; out vec2 vQ; out float vR;
void main(){
  float a = uAge;
  vQ = vec2(0.); vR = 1.; vD = vec3(0.);
  if (uMode < .5) {
    float dur = max(aB.w - aA.w, .02), e = a - aA.w, tl = aG.x < .5 ? .07 : .08;
    if (uI <= 0. || e < 0. || e > dur + tl) { ${OFF} }
    vec3 H = uO + mix(aA.xyz, aB.xyz, clamp(e/dur, 0., 1.)), T = uO + mix(aA.xyz, aB.xyz, clamp((e - tl)/dur, 0., 1.));
    vec4 ch = uVP*vec4(H, 1.), ct = uVP*vec4(T, 1.);
    if (ch.w < .03 || ct.w < .03) { ${OFF} }
    vC = vec3(1., .93, .88)*(aG.x < .5 ? 2.6 : 1.5)*uI*(1. - smoothstep(dur, dur + tl, e))*mix(1., .55, smoothstep(3., 5., aG.x));
    ${SEG}
  } else {
    float e = a - aB.w;
    if (uI <= 0. || e < 0. || e > 2.6) { ${OFF} }
    vec4 c = uVP*vec4(uO + aB.xyz, 1.);
    if (c.w < .03) { ${OFF} }
    float fl = (1. - exp(-e/.02))*exp(-e/.2), em = exp(-e/.8)*(1. - smoothstep(1.8, 2.6, e));
    float g = aG.x, sz = g < .5 ? 2.2 : mix(1.5, .9, g/5.);
    vC = (vec3(1., .94, .9)*fl*3.4*sz + CRIM*em*.8)*uI*(.6 + .8*aG.y);
    float rp = max(1.15*uDpr, .005*uPx/c.w)*(1. + 1.4*fl)*sz;
    vR = rp; vQ = aQ*rp*3.5;
    gl_Position = vec4(c.xy/c.w + vQ*2./uRes, 0., 1.);
  }
}`;
const FS_BST = HEAD + `
in vec3 vD; in vec3 vC; in vec2 vQ; in float vR; out vec4 o; uniform float uDpr, uMode;
void main(){
  if (uMode < .5) {
    float L = max(vD.z, .5), a = clamp(vD.y/L, 0., 1.);
    float dy = vD.y < 0. ? -vD.y : max(vD.y - L, 0.), d2 = vD.x*vD.x + dy*dy;
    o = vec4(vC*(exp(-d2/(.6*uDpr*uDpr)) + .3*exp(-d2/(4.*uDpr*uDpr)))*(.15 + .85*a*a), 1.);
  } else {
    float r = length(vQ)/vR;
    o = vec4(vC*(exp(-r*r) + .18*exp(-r*1.4))*(1. - smoothstep(2.8, 3.5, r)), 1.);
  }
}`;
const FS_PRE = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o; uniform sampler2D uS; uniform vec2 uTx; uniform float uTh;
void main(){
  vec3 c = (texture(uS, vUV + uTx*vec2(-1,-1)).rgb + texture(uS, vUV + uTx*vec2(1,-1)).rgb + texture(uS, vUV + uTx*vec2(-1,1)).rgb + texture(uS, vUV + uTx*vec2(1,1)).rgb)*.25;
  float b = max(c.r, max(c.g, c.b)), k = .25, s = clamp(b - uTh + k, 0., 2.*k); s = s*s/(4.*k);
  o = vec4(c*max(s, b - uTh)/max(b, 1e-4), 1.);
}`;
const FS_DOWN = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o; uniform sampler2D uS; uniform vec2 uTx;
void main(){
  vec3 c = texture(uS, vUV).rgb*4. + texture(uS, vUV + uTx*vec2(-1,-1)).rgb + texture(uS, vUV + uTx*vec2(1,-1)).rgb + texture(uS, vUV + uTx*vec2(-1,1)).rgb + texture(uS, vUV + uTx*vec2(1,1)).rgb;
  o = vec4(c/8., 1.);
}`;
const FS_UP = `#version 300 es
precision highp float;
in vec2 vUV; out vec4 o; uniform sampler2D uS; uniform vec2 uTx;
void main(){
  vec3 c = texture(uS, vUV + uTx*vec2(-2, 0)).rgb + texture(uS, vUV + uTx*vec2(2, 0)).rgb + texture(uS, vUV + uTx*vec2(0, -2)).rgb + texture(uS, vUV + uTx*vec2(0, 2)).rgb
         + (texture(uS, vUV + uTx*vec2(-1, 1)).rgb + texture(uS, vUV + uTx*vec2(1, 1)).rgb + texture(uS, vUV + uTx*vec2(-1, -1)).rgb + texture(uS, vUV + uTx*vec2(1, -1)).rgb)*2.;
  o = vec4(c/12., 1.);
}`;
// the heart of the reaction, at quarter resolution: jittered samples through a gaussian, shaped by ridged noise
const FS_HEART = HEAD + NOISE + `
in vec2 vUV; out vec4 o;
uniform mat4 uIVP; uniform vec3 uCam; uniform vec4 uCore; uniform float uT, uR, uHalo; uniform vec2 uNz;
float fbm(vec3 p){ return vn(p)*.55 + vn(p*2.07 + 7.1)*.3 + vn(p*4.13 - 3.7)*.15; }
void main(){
  vec4 pf = uIVP*vec4(vUV*2. - 1., 1., 1.);
  vec3 d = normalize(pf.xyz/pf.w - uCam), C = uCore.xyz; float s = uCore.w;
  vec3 q = uCam - C; float c = dot(q, d), b2 = max(dot(q, q) - c*c, 0.);
  float acc = 0., hot = 0., dt = 0.;
  if (b2 < 9.*s*s) {
    float jit = h13(vec3(gl_FragCoord.xy, 3.));
    float t0 = max(0., -c - 1.6*s), t1 = max(t0, -c + 1.6*s); dt = (t1 - t0)/6.;
    for (int i = 0; i < 6; i++){
      vec3 p = uCam + d*(t0 + (float(i) + jit)*dt);
      float d2 = dot(p - C, p - C)/(s*s);
      float g = exp(-d2);
      float r = 1. - abs(fbm((p - C)/uR*uNz.x + vec3(0., uT*uNz.y, 0.))*2. - 1.);
      acc += g*(.1 + 1.9*r*r*r*r);
      hot += exp(-d2*3.5)*(.35 + .65*r*r);   // the white-hot inside (used by the nucleus and the fireball)
    }
  }
  float s2 = 2.4*s;   // outside only: the body of the sphere, a wide soft glow (analytic line integral)
  o = vec4(acc*dt/(1.7725*s) + uHalo*.3*exp(-b2/(s2*s2))*s2/s, hot*dt/(1.7725*s), 0., 1.);
}`;
const FS_COMP = HEAD + `
in vec2 vUV; out vec4 o;
uniform sampler2D uS, uB, uH; uniform vec4 uFire, uG, uImp, uImp2; uniform float uT, uGr, uAsp, uExp, uPxH;
${NOISE}
vec3 aces(vec3 x){ return clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.); }
vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
void main(){
  vec2 uv = vUV;
  // the shot, in screen space · uImp: where it goes off (uv), flash, one line of light · uImp2: shock radius (screen heights), shock strength, colour split, exposure punch
  vec2 dq = (vUV - uImp.xy)*vec2(uAsp, 1.);
  float dr = length(dq);
  if (uImp2.y > 0.) {   // the shock front bends the light behind it
    float k = (dr - uImp2.x)/.045;
    uv -= dq/max(dr, 1e-4)*vec2(1./uAsp, 1.)*uImp2.y*.022*k*exp(-k*k);
  }
  vec3 c;
  if (uImp2.z > 0.) {   // a colour split, outward from the blast
    vec2 ca = (uv - uImp.xy)*uImp2.z;
    c = vec3(texture(uS, uv + ca).r, texture(uS, uv).g, texture(uS, uv - ca).b) + vec3(texture(uB, uv + ca).r, texture(uB, uv).g, texture(uB, uv - ca).b)*uG.w;
  } else c = texture(uS, uv).rgb + texture(uB, uv).rgb*uG.w;
  // firelight from below the frame: a wide warm horizon, brighter straight above the fire
  vec2 q = (vUV - uFire.xy)*vec2(uAsp, 1.)/min(uAsp, 1.);
  float e = length(q/vec2(.55, .2));
  float fe = .9*exp(-1.6*e) + .5*exp(-4.*e*e) + .05*exp(-abs(q.x)/.07)*exp(-max(q.y, 0.)/.45);
  fe *= .85 + .3*vn(vec3(vUV*vec2(3., 6.) - vec2(0., uT*.5), uT*.3));
  vec2 hh = texture(uH, uv).rg;
  c += CRIM*fe*uG.x + CRIM*hh.r*uG.z + vec3(1., .8, .7)*hh.g*uG.y;
  if (uImp.z > 0.) c += vec3(1., .96, .93)*uImp.z*(3.2*exp(-dr*dr/.0035) + .32*exp(-dr*dr/.02));   // the flash, held local
  if (uImp.w > 0.) {   // one hard line of light along the axis, across the whole frame
    float dy = abs(vUV.y - uImp.y)*uPxH, ax = abs(dq.x);
    c += (vec3(1., .96, .93)*exp(-dy*dy/1.8)*1.5 + mix(vec3(1., .9, .86), CRIM, .6)*exp(-dy/10.)*.3)*uImp.w*(.25 + .75*exp(-ax*ax/.3));
  }
  if (uImp2.y > 0.) { float k = (dr - uImp2.x)/.008; c += mix(vec3(1.), CRIM, .45)*uImp2.y*.05*exp(-k*k); }   // the shock's own thin rim
  c *= 1. + uImp2.w;
  vec2 v = vUV - .5; c *= 1. - dot(v, v)*.5;
  c = srgb(aces(c*uExp));
  c += (h13(vec3(gl_FragCoord.xy, floor(uT*24.))) - .5)*uGr;
  o = vec4(c, 1.);
}`;

/* ═══ GL ═══ */
const cv = $('#gl'), STAGE = $('#story-stage');
// CSS pixels inside the scrollbar gutter: the canvas and SVG must share a width.
let gl = null, G = null, W = STAGE.clientWidth, H = innerHeight, BW = 0, BH = 0;
const DPR0 = Math.min(devicePixelRatio || 1, Q.has('dpr') ? +Q.get('dpr') : (MOBILE ? 1.5 : 1.6));
const U = (p, n) => { const c = p.loc || (p.loc = {}); return n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n)); };
function fail(msg) { if (msg) console.warn('[sustain] ' + msg); root.classList.add('nogl'); G = null; }
const buf = (data, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW); return b; };
const attr = (loc, b, size, stride, off, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(loc, div); };
function lnkVAO(data) { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, G.seg, 2, 0, 0, 0); const b = buf(data); attr(1, b, 3, 40, 0, 1); attr(2, b, 3, 40, 12, 1); attr(3, b, 4, 40, 24, 1); gl.bindVertexArray(null); return v; }
function ptVAO(P, A, E) { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, G.quad, 2, 0, 0, 0); attr(1, buf(P), 3, 0, 0, 1); attr(2, buf(A), 4, 0, 0, 1); if (E) attr(3, buf(E), 1, 0, 0, 1); gl.bindVertexArray(null); return v; }
function initGL() {
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 unavailable');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render targets');
  const par = gl.getExtension('KHR_parallel_shader_compile'), progs = {};
  for (const [name, vs, fs] of [['site', VS_SITE, FS_SITE], ['thr', VS_THR, FS_THR], ['emb', VS_EMB, FS_EMB], ['sw', VS_SW, FS_SW], ['gal', VS_GAL, FS_GAL], ['lnk', VS_LNK, FS_LNK], ['glow', VS_GLOW, FS_GLOW],
    ['mark', VS_FULL, FS_MARK], ['pre', VS_FULL, FS_PRE], ['down', VS_FULL, FS_DOWN], ['up', VS_FULL, FS_UP], ['heart', VS_FULL, FS_HEART], ['comp', VS_FULL, FS_COMP],
    ['ln', VS_FULL, FS_LN], ['sun', VS_SUN, FS_SUN], ['bst', VS_BST, FS_BST]]) {
    const p = gl.createProgram(); p.sh = [];
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p.sh.push(s); }
    gl.linkProgram(p); progs[name] = p;
  }
  G = { progs, par, ready: false };
  G.quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); G.seg = buf(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]));
  G.vSite = gl.createVertexArray(); gl.bindVertexArray(G.vSite);
  attr(0, G.quad, 2, 0, 0, 0); attr(1, buf(SP), 3, 0, 0, 1); attr(2, buf(SD), 2, 0, 0, 1);
  G.bFlare = buf(SF, gl.DYNAMIC_DRAW); attr(3, G.bFlare, 1, 0, 0, 1);
  attr(4, buf(CA), 4, 0, 0, 1); attr(5, buf(TA), 4, 0, 0, 1);
  G.vThr = gl.createVertexArray(); gl.bindVertexArray(G.vThr);
  attr(0, G.seg, 2, 0, 0, 0); G.bThr = buf(TH, gl.DYNAMIC_DRAW);
  attr(1, G.bThr, 4, 36, 0, 1); attr(2, G.bThr, 4, 36, 16, 1); attr(3, G.bThr, 1, 36, 32, 1);
  G.vEmb = gl.createVertexArray(); gl.bindVertexArray(G.vEmb);
  attr(0, G.seg, 2, 0, 0, 0); attr(1, buf(ES), 4, 0, 0, 1);
  G.vGlow = gl.createVertexArray(); gl.bindVertexArray(G.vGlow); attr(0, G.quad, 2, 0, 0, 0);
  // the chain reaction: one buffer, drawn as neutrons in flight (segments) and as the flashes they cause (sprites)
  G.bBst = buf(BST);
  G.vBstS = gl.createVertexArray(); gl.bindVertexArray(G.vBstS); attr(0, G.seg, 2, 0, 0, 0); attr(1, G.bBst, 4, 40, 0, 1); attr(2, G.bBst, 4, 40, 16, 1); attr(3, G.bBst, 2, 40, 32, 1);
  G.vBstP = gl.createVertexArray(); gl.bindVertexArray(G.vBstP); attr(0, G.quad, 2, 0, 0, 0); attr(1, G.bBst, 4, 40, 0, 1); attr(2, G.bBst, 4, 40, 16, 1); attr(3, G.bBst, 2, 40, 32, 1);
  G.empty = gl.createVertexArray();
  gl.bindVertexArray(null);
  G.vSw = ptVAO(SWP, SWG); G.vSwL = lnkVAO(SWL);
}
function glGalaxy() { if (!GAL || !G || G.vGal) return; G.vGal = ptVAO(GAL.P, GAL.A, GAL.E); G.vGalL = lnkVAO(GAL.LK); }
function finishGL() {
  for (const [n, p] of Object.entries(G.progs)) if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(`shader ${n}: ` + [...p.sh.map(s => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)].filter(Boolean).join('\n'));
  G.ready = true; G.readyAt = performance.now();
  glGalaxy();
  resize(true);
}
function rt(w, h) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f, w, h };
}
function resize(force) {
  W = STAGE.clientWidth; H = innerHeight;
  const dpr = DPR0 * S.scale, bw = Math.max(2, Math.round(W * dpr)), bh = Math.max(2, Math.round(H * dpr));
  if (!G || !G.ready || (!force && bw === BW && bh === BH)) return;
  BW = bw; BH = bh; cv.width = BW; cv.height = BH;
  if (G.rts) for (const x of G.rts) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
  G.scene = rt(BW, BH); G.lv = [];
  for (let i = 0, w = BW >> 1, h = BH >> 1; i < 6; i++, w >>= 1, h >>= 1) G.lv.push(rt(Math.max(2, w), Math.max(2, h)));
  G.heart = rt(Math.max(2, BW >> 2), Math.max(2, BH >> 2));
  G.rts = [G.scene, ...G.lv, G.heart];
}
addEventListener('resize', () => { layout(); W = STAGE.clientWidth; H = innerHeight; S.reqResize = Math.max(S.reqResize, 1); });   // resized right before the next render, so no frame is shown cleared

/* the reactor's line, the reactor and the logo, in light (from the handover, face-on) */
function markParams(u, t) {
  if (u < A2.tilt[0]) return null;
  const tau = S.clip.tau, on = ss(TC.xf[0], TC.xf[1], u);
  if (on <= 0 && tau <= 0) return null;
  const ch = ss(TC.charge[0], TC.charge[1], u);                                    // the relay runs faster and faster
  const tail = toIcon(LN[0]), head = toIcon(LN[1]);
  const P = {
    ln: [on, tail, head, 0],
    ln2: [1, 1 - .35 * ch, 1 + 1.4 * ch, 1],
    pl: [11 + 70 * ch * ch, 34 - 14 * ch, -999, 0], ch: [0, 0], ry: [0, 0, 3.4, 0], rod: [0, 0, 0, 0], rayI: 0, red: 0, lk: [0, 0, 0, 0],
  };
  // the reactor, built in the gap: four rods, then the channel
  P.rod = [ss(TC.rods[0], TC.rods[1], u), ss(TC.rods[0] + .12, TC.rods[1] + .05, u), .5 * ss(TC.rods[0], TC.rods[0] + .05, u), 0];
  if (tau <= 0) return P;
  // the shot: one neutron runs the whole length of the line, leaves its head and crosses into the nucleus
  P.pl[2] = lerp(tail + 10, MK_CX, Math.pow(clamp(tau / CL.hit), 1.8));
  P.pl[3] = 1.6 * ss(0, .05, tau) * (1 - ss(CL.hit - .02, CL.hit + .05, tau));
  P.pl[0] = lerp(P.pl[0], 11, ss(.3, 1, tau));
  P.ln2[2] *= 1 + 2.5 * ss(.2, .3, tau) * Math.exp(-Math.max(0, tau - .3) / .25);   // the head flares as it lets go
  const a = tau - CL.boom;
  if (a > 0) { P.lk[2] = 2.4 * Math.exp(-a / .3) * (RM ? .3 : 1); P.lk[3] = a; }   // the blast shakes the line
  // caught: the line pulls in its far end, thickens into the arrow, and its head folds into the arrowhead
  const ar = ss(CL.c0 + .1, CL.c0 + 1.05, tau), th = ss(CL.c0 + .3, CL.c0 + 1.15, tau), cv = ss(CL.c0 + .55, CL.c0 + 1.25, tau);
  const sv = ss(CL.svg[0], CL.svg[1], tau), under = lerp(.45, .22, sv);   // the light drawing, then only a glow under the real logo
  P.ln = [lerp(1, under, th), lerp(tail, -47.7, ar), -10, 3.7 * th];
  P.ln2 = [1 - th, (1 - th) * (1 - .35 * ch), P.ln2[2] * (1 - cv), th > 0 ? 1 : 0];
  P.ch = [cv, 3.7 * cv];
  // the rods fill as the light lands on them; one pulse runs out along every stroke; the red bar comes on
  P.rod[2] *= 1 - ss(CL.lock - .3, CL.lock + .15, tau);
  P.ry = [1, 1, 3.4, 0]; P.rayI = ss(CL.lock - .35, CL.lock + .1, tau) * under;
  P.red = ss(CL.lock - .1, CL.lock + .3, tau);
  const lt = tau - CL.lock;
  if (lt > 0) { P.lk[0] = lt * 75; P.lk[1] = ss(0, .05, lt) * (1 - ss(.55, .85, lt)); }
  return P;
}
/* the nucleus' crimson body: it gathers as the star's matter arrives, burns, balloons as the fireball, then sinks into the bar */
function heartAt(u, t, p2) {
  const kd = p2 ? drainAt(u) : 0, tau = p2 ? S.clip.tau : 0;
  const H = { p: O.slice(), s: .27 * (1 + .06 * Math.sin(t * 2 * Math.PI / 7.5)) * .5, m: 0, g: 0, halo: 0, nz: [4.2, .03] };
  if (kd > 0) { const a = ss(.25, .95, kd); H.m = 1.6 * a; H.g = .8 * a; }
  if (tau > 0) {
    if (tau < CL.boom) { const w = clamp((tau - CL.hit) / (CL.boom - CL.hit)); H.m *= 1 + 2 * w * w; H.g = .8 + 2.5 * w * w; H.s *= 1 + .15 * w; }
    else {
      const a = tau - CL.boom, c = ss(CL.c0, CL.c0 + 1.1, tau);
      H.s = (.15 + (1 - Math.exp(-a / .22)) + .07 * a) * lerp(1, .18, c);
      H.p = [O[0] + .6 * ss(CL.c0 + .2, CL.c0 + 1.1, tau), O[1], O[2]];
      H.m = (2.2 + 9 * Math.exp(-a / .5)) * lerp(1, .2, c) * (1 - ss(CL.svg[0], CL.svg[1] + .3, tau));
      H.g = (3 * Math.exp(-a / .18) + .5 * Math.exp(-a)) * (1 - c);
      H.nz = [2.6, .45]; H.halo = 0;
    }
  }
  return H;
}
/* one-shot screen effects of the shot, in real seconds; only while it plays forward */
function blastFx(tau, fwd) {
  const o = { hit: 0, flash: 0, line: 0, shock: 0, shockA: 0, ca: 0, punch: 0, bloom: 0 };
  if (!fwd || tau <= 0) return o;
  const h = tau - CL.hit;
  if (h >= 0 && h < .3) o.hit = Math.exp(-h / .05) * .35;   // the neutron arrives
  const a = tau - CL.boom;
  if (a < 0) return o;
  o.flash = a < .7 ? Math.pow(Math.exp(-a / .09) * (1 - a / .7), 1.5) * (RM ? .35 : 1) : 0;
  o.line = Math.exp(-a / .3) * (1 - ss(.9, 1.4, a)) * (RM ? .5 : 1);
  o.shock = .03 + 1.45 * Math.pow(a, .7); o.shockA = RM ? 0 : Math.exp(-a / .55) * (1 - ss(1.1, 1.7, a));
  o.ca = RM ? 0 : .016 * Math.exp(-a / .2);
  o.punch = RM ? 0 : .3 * Math.exp(-a / .05);
  o.bloom = .4 * Math.exp(-a / .3);
  return o;
}

function render(u, t) {
  const cam = S.cam, p = SIM.p, V = S.vis, dpr = BW / W, B = u >= CUT;
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.scene.f); gl.viewport(0, 0, BW, BH);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const px = (BH / 2) / Math.tan(cam.fov / 2), near = cam.near * 2;
  const use = (name, VP) => { const pr = G.progs[name]; gl.useProgram(pr); gl.uniformMatrix4fv(U(pr, 'uVP'), false, VP || cam.VP); gl.uniform2f(U(pr, 'uRes'), BW, BH); gl.uniform1f(U(pr, 'uDpr'), dpr); return pr; };
  const f1 = (pr, n, v) => gl.uniform1f(U(pr, n), v);
  const f4 = (pr, n, a) => gl.uniform4fv(U(pr, n), a);
  const glow = (pos, rad, halo, core, col, I) => {
    const pr = use('glow'); gl.bindVertexArray(G.vGlow);
    gl.uniform3fv(U(pr, 'uPos'), pos); f1(pr, 'uRad', rad); f1(pr, 'uHalo', halo); f1(pr, 'uPx', px); f1(pr, 'uNear', near); f1(pr, 'uI', I);
    gl.uniform3fv(U(pr, 'uCore'), core); gl.uniform3fv(U(pr, 'uCol'), col);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  let pr;
  if (!B) {
    // the galaxy: its web, its stars, its core
    if (V.gal > .001 && G.vGal) {
      pr = use('lnk'); gl.bindVertexArray(G.vGalL);
      f1(pr, 'uFront', V.f3); f1(pr, 'uFW', V.fw3); f1(pr, 'uVis', V.gal); f1(pr, 'uNear', near); f1(pr, 'uResid', V.resid * (.85 + .15 * V.breath)); f1(pr, 'uHead', .9); f1(pr, 'uMaxL', 2.2e4);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NG - 1);
      pr = use('gal'); gl.bindVertexArray(G.vGal);
      f1(pr, 'uFront', V.f3); f1(pr, 'uFW', V.fw3); f1(pr, 'uDeath', V.d3); f1(pr, 'uDW', .07); f1(pr, 'uVis', V.gal); f1(pr, 'uNear', near);
      f1(pr, 'uBreath', lerp(1, V.breath, ss(7.8, 8.45, u))); f1(pr, 'uSkip', V.star); f1(pr, 'uGain', 1); f1(pr, 'uRedK', V.redK);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NG);
      glow(S3, .03 * RG, .06 * RG, [.25, .22, .19], [.12, .1, .085], V.gal * (1 - .92 * V.d3));
    }
    // the white star the copies gather around
    if (V.star > .001) glow(S2, 4, 30, [6, 5.9, 5.6], [.5, .48, .45], V.star);
    // the copies
    if (V.sw > .001) {
      pr = use('lnk'); gl.bindVertexArray(G.vSwL);
      f1(pr, 'uFront', V.f1); f1(pr, 'uFW', V.fw1); f1(pr, 'uVis', V.sw); f1(pr, 'uNear', near); f1(pr, 'uResid', 0); f1(pr, 'uHead', .8 * V.far); f1(pr, 'uMaxL', 60);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, M1 - 1);
      pr = use('sw'); gl.bindVertexArray(G.vSw);
      f1(pr, 'uPx', px); f1(pr, 'uFront', V.f1); f1(pr, 'uFW', V.fw1); f1(pr, 'uVis', V.sw); f1(pr, 'uNear', near); f1(pr, 'uGhost', V.ghost); f1(pr, 'uSkip', V.l0); f1(pr, 'uT', t); f1(pr, 'uGain', 1); f1(pr, 'uFar', V.far);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, M1);
    }
  }
  // the second half (after 此刻): the star; then the reactor drains it (drain → shot)
  const p2 = u >= A2.tilt[0] ? 1 : 0, tau = p2 ? S.clip.tau : 0, kd = p2 ? drainAt(u) : 0;
  const col = p2 && (kd > 0 || tau > 0);
  const A = p2 ? PA : null;
  const oz = Math.max(.5, Math.hypot(cam.pos[0] - O[0], cam.pos[1] - O[1], cam.pos[2] - O[2]));
  const ending = (pr, src, throat) => {   // the reactor's part: brightness per site from how many land on how many pixels (on the way, in the nucleus, thrown out, on the logo)
    const ppw = px / oz, cs = .85 * dpr, A1 = Math.PI * cs * cs, pw2 = ppw * ppw, ic2 = pw2 * MK_S * MK_S;
    f4(pr, 'uGc', [.9 * Math.PI * .25 * pw2 / (N * A1), 1.1 * Math.PI * Math.pow(RX.core * .75, 2) * pw2 / (N * A1), .5 * Math.PI * Math.pow(RX.reach * .7, 2) * pw2 / (N * A1), 0]);
    f4(pr, 'uGf', [1.2 * AREA.ray * ic2 / ((1 - BAR_A) * N * A1), 0, 1.5 * AREA.bar * ic2 / (BAR_A * N * A1), 1 - ss(CL.svg[0], CL.svg[1] + .15, tau)]);
    f4(pr, 'uCg', [O[0], RX.core, throat, RX.spin * (RM ? .3 : 1)]); f4(pr, 'uCd', [kd, 0, 0, 0]);
    f4(pr, 'uCk', [tau, CL.hit, CL.boom, RX.wob * (RM ? .4 : 1)]); f4(pr, 'uCc', [CL.c0, CL.cs, CL.cd, RX.arc]);
    f4(pr, 'uCl', [MK_S, MK_CX, RX.reach, RX.streak * (RM ? .3 : 1) * lerp(1, .45, ss(CL.c0, CL.c0 + .4, tau))]);
    f4(pr, 'uSrc', src); gl.uniform2f(U(pr, 'uOy'), O[1], O[2]);
  };
  const noEnding = pr => { f4(pr, 'uCd', [0, 0, 0, 0]); f4(pr, 'uCk', [0, CL.hit, CL.boom, 0]); f4(pr, 'uSrc', [0, 0, 0, 1]); gl.uniform2f(U(pr, 'uOy'), 0, 0); };
  if (A) {
    // 此刻's sky, going as the camera looks down (drawn as 此刻 draws it); later only the star's matter, on its way into the reactor
    if (col || A.sky > .001) {
      pr = use('site'); gl.bindVertexArray(G.vSite);
      gl.bindBuffer(gl.ARRAY_BUFFER, G.bFlare); gl.bufferSubData(gl.ARRAY_BUFFER, 0, SF);
      f1(pr, 'uT', t); f1(pr, 'uVis', p.reveal); f1(pr, 'uBase', p.base); f1(pr, 'uPx', px); f1(pr, 'uL0', col ? 1 : A.sky); f1(pr, 'uSB', 1);
      f1(pr, 'uFocus', col ? oz : Math.max(.9, cam.d * .98)); f1(pr, 'uCoc', col ? .3 : .55); f1(pr, 'uFl', 1); f1(pr, 'uR', 1); f1(pr, 'uDim', 1); f1(pr, 'uOut', 0);
      f4(pr, 'uWv', WU); gl.uniform3fv(U(pr, 'uWa'), WA); gl.uniform2f(U(pr, 'uWave'), 0, 0); f1(pr, 'uOwn', col ? 0 : 1);
      if (col) ending(pr, A.src, A.throat); else noEnding(pr);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    }
    if (A.sky > .001) {
      pr = use('thr'); gl.bindVertexArray(G.vThr);
      if (thDirty) { gl.bindBuffer(gl.ARRAY_BUFFER, G.bThr); gl.bufferSubData(gl.ARRAY_BUFFER, 0, TH); thDirty = false; }
      f1(pr, 'uT', t); f1(pr, 'uTail', .1); f1(pr, 'uR', 1); f1(pr, 'uI', .38 * A.sky); f1(pr, 'uLeak', 0); f1(pr, 'uMode', 1); f1(pr, 'uI3', 0); f1(pr, 'uI4', 0); f1(pr, 'uBack', 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TC_N);
    }
  }
  // the mind itself
  else if (V.l0 > .001) {
    pr = use('site'); gl.bindVertexArray(G.vSite);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.bFlare); gl.bufferSubData(gl.ARRAY_BUFFER, 0, SF);
    f1(pr, 'uT', t); f1(pr, 'uVis', p.reveal); f1(pr, 'uBase', p.base); f1(pr, 'uPx', px); f1(pr, 'uL0', V.l0); f1(pr, 'uSB', V.sb);
    if (B) {   // 此刻
      f1(pr, 'uFocus', .9); f1(pr, 'uCoc', .55); f1(pr, 'uFl', 1); f1(pr, 'uR', 1); f1(pr, 'uDim', 1); f1(pr, 'uOut', 0);
      f4(pr, 'uWv', WU); gl.uniform3fv(U(pr, 'uWa'), WA); gl.uniform2f(U(pr, 'uWave'), 0, 0);
    } else {
      f1(pr, 'uFocus', Math.max(.9, cam.d * .98)); f1(pr, 'uCoc', .55); f1(pr, 'uFl', 1); f1(pr, 'uR', 1); f1(pr, 'uDim', 1); f1(pr, 'uOut', 0);
      f4(pr, 'uWv', WU); gl.uniform3fv(U(pr, 'uWa'), [0, 0, 0]); gl.uniform2f(U(pr, 'uWave'), V.wave[0], V.wave[1]);
    }
    f1(pr, 'uOwn', 1); noEnding(pr);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
    pr = use('thr'); gl.bindVertexArray(G.vThr);
    if (thDirty) { gl.bindBuffer(gl.ARRAY_BUFFER, G.bThr); gl.bufferSubData(gl.ARRAY_BUFFER, 0, TH); thDirty = false; }
    f1(pr, 'uT', t); f1(pr, 'uTail', .1); f1(pr, 'uR', 1);
    if (B) {   // 此刻
      f1(pr, 'uI', lerp(.75, .38, ss(2.1, 2.6, u))); f1(pr, 'uLeak', 0); f1(pr, 'uMode', 1); f1(pr, 'uI3', 0); f1(pr, 'uI4', 0); f1(pr, 'uBack', 0);
    } else {
      f1(pr, 'uI', lerp(.75, .38, ss(2.1, 2.6, u)) * V.l0 * Math.sqrt(V.sb)); f1(pr, 'uLeak', p.leak); f1(pr, 'uMode', 0); f1(pr, 'uI3', 0); f1(pr, 'uI4', 0); f1(pr, 'uBack', 0);
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TC_N);
  }
  // sparks of the first fire (in chapter six, seen from beside it while the sky is full of copies; after 此刻, rising from the spark)
  const emb = (VP, I, h) => {
    const pr = use('emb', VP); gl.bindVertexArray(G.vEmb);
    f1(pr, 'uT', t); f1(pr, 'uH', h); f1(pr, 'uI', I); f1(pr, 'uV', .075); gl.uniform3fv(U(pr, 'uF'), FIRE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NE);
  };
  if (A) { if (A.emb > 0) emb(cam.VP, A.emb, A.embH); }
  else if (p.emberI > 0) emb(cam.VP, p.emberI, p.home && !B ? .44 : p.emberH);
  if (V.camp > .001 && S.gcam) emb(S.gcam.VP, V.camp, .44);
  if (A) {   // the spark at the line's tip, humanity's line, the chain reaction, the star (:8119)
    if (A.spark > .001) glow(TIP, .0045, .028, [5, 4.4, 3.9], [1.5, .3, .22], A.spark);
    if (A.lP[0] > .001) {
      pr = G.progs.ln; gl.useProgram(pr); gl.bindVertexArray(G.empty);
      gl.uniformMatrix4fv(U(pr, 'uIVP'), false, cam.IVP); gl.uniform3fv(U(pr, 'uCam'), cam.pos);
      f1(pr, 'uT', t); f1(pr, 'uPxA', 2 * Math.tan(cam.fov / 2) / BH);
      gl.uniform3fv(U(pr, 'uLA'), A.lA); gl.uniform3fv(U(pr, 'uLB'), A.lB); f4(pr, 'uL', A.lP);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (S.la >= 0 && S.la < 3.2) {
      pr = use('bst'); f1(pr, 'uPx', px); f1(pr, 'uAge', S.la); f1(pr, 'uI', 1); gl.uniform3fv(U(pr, 'uO'), RSTAR);
      f1(pr, 'uMode', 0); gl.bindVertexArray(G.vBstS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NBST);
      f1(pr, 'uMode', 1); gl.bindVertexArray(G.vBstP); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NBST);
    }
    const b = A.star;
    if (b && b.I > .001 && b.R > 1e-4) {
      pr = use('sun'); gl.bindVertexArray(G.vGlow);
      gl.uniformMatrix4fv(U(pr, 'uIVP'), false, cam.IVP); gl.uniform3fv(U(pr, 'uCam'), cam.pos);
      gl.uniform3fv(U(pr, 'uC'), b.c); f1(pr, 'uR', b.R); f1(pr, 'uExt', b.ext); f1(pr, 'uSq', b.sq); f1(pr, 'uPx', px);
      f1(pr, 'uI', b.I); f1(pr, 'uHot', b.hot); f1(pr, 'uWild', b.wild); f1(pr, 'uCor', b.cor); f1(pr, 'uLash', b.lash); f1(pr, 'uT', t); f1(pr, 'uWhite', b.white); f1(pr, 'uSeed', b.seed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  // the line, the reactor, and the logo they become
  const mp = B ? markParams(u, t) : null;
  if (mp) {
    pr = G.progs.mark; gl.useProgram(pr); gl.bindVertexArray(G.empty);
    gl.uniformMatrix4fv(U(pr, 'uIVP'), false, cam.IVP); gl.uniform3fv(U(pr, 'uCam'), cam.pos);
    f1(pr, 'uT', t); f1(pr, 'uS', MK_S); f1(pr, 'uCx', MK_CX); gl.uniform3fv(U(pr, 'uO'), O);
    f4(pr, 'uLn', mp.ln); f4(pr, 'uLn2', mp.ln2); f4(pr, 'uPl', mp.pl); gl.uniform2fv(U(pr, 'uCh'), mp.ch); f4(pr, 'uRy', mp.ry); f4(pr, 'uRod', mp.rod); f4(pr, 'uLk', mp.lk);
    f1(pr, 'uRyI', mp.rayI); f1(pr, 'uRed', mp.red); f1(pr, 'uBr', .78 + .22 * Math.sin(t * 2 * Math.PI / 7.5));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // dual-Kawase bloom: threshold → down → up
  const levels = S.slow ? 3 : 5;
  const pass = (prog, src, dst) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); gl.useProgram(prog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(U(prog, 'uS'), 0); gl.uniform2f(U(prog, 'uTx'), 1 / src.w, 1 / src.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  gl.bindVertexArray(G.empty); gl.disable(gl.BLEND);
  pr = G.progs.pre; gl.useProgram(pr); gl.uniform1f(U(pr, 'uTh'), .7);
  pass(pr, G.scene, G.lv[0]);
  for (let i = 1; i <= levels; i++) pass(G.progs.down, G.lv[i - 1], G.lv[i]);
  gl.enable(gl.BLEND);
  for (let i = levels; i >= 1; i--) pass(G.progs.up, G.lv[i], G.lv[i - 1]);
  gl.disable(gl.BLEND);

  // the heart (quarter res)
  const core = A ? 1 : p.core * V.l0, heartOn = A ? col : core > .002 && (B || Math.hypot(cam.pos[0], cam.pos[1], cam.pos[2]) < 80);
  const HB = B ? heartAt(u, t, p2) : null;
  if (heartOn) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.heart.f); gl.viewport(0, 0, G.heart.w, G.heart.h);
    pr = G.progs.heart; gl.useProgram(pr);
    gl.uniformMatrix4fv(U(pr, 'uIVP'), false, cam.IVP); gl.uniform3fv(U(pr, 'uCam'), cam.pos);
    gl.uniform4f(U(pr, 'uCore'), HB ? HB.p[0] : 0, HB ? HB.p[1] : 0, HB ? HB.p[2] : 0, HB ? HB.s : .27 * (1 + .4 * V.wake) * (1 + .06 * Math.sin(t * 2 * Math.PI / 7.5))); f1(pr, 'uT', t);
    f1(pr, 'uR', 1); f1(pr, 'uHalo', HB ? HB.halo : 0); gl.uniform2fv(U(pr, 'uNz'), HB ? HB.nz : [4.2, .03]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // composite: firelight + heart + bloom, the shot's flash, line of light, shock and colour split, ACES, grain
  const fx = blastFx(tau, S.clip.fwd); S.flash = fx.flash;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, BW, BH);
  pr = G.progs.comp; gl.useProgram(pr);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.scene.t); gl.uniform1i(U(pr, 'uS'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.lv[0].t); gl.uniform1i(U(pr, 'uB'), 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.heart.t); gl.uniform1i(U(pr, 'uH'), 2);
  const flick = 1 + .07 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + .04 * Math.sin(t * 17.9);
  const breath = A ? 1 : p.ctrl ? clamp(SIM.rate / Math.max(1, p.target), 0, 1.4) : 1;
  const fireVP = V.camp > .001 && S.gcam ? S.gcam.VP : cam.VP, fireI = A ? A.fire : Math.max(p.fire, V.camp * .8);
  const fc = [0, 1, 2, 3].map(r => fireVP[r] * FIRE[0] + fireVP[4 + r] * FIRE[1] + fireVP[8 + r] * FIRE[2] + fireVP[12 + r]);
  const fu = fc[3] > .01 ? [fc[0] / fc[3] * .5 + .5, fc[1] / fc[3] * .5 + .5] : [.5, -3];
  gl.uniform4f(U(pr, 'uFire'), fu[0], Math.max(-3, fu[1]), 0, 0); gl.uniform1f(U(pr, 'uAsp'), W / H);
  const hm = HB ? HB.m : 1, hg = HB ? HB.g : 0;
  gl.uniform4f(U(pr, 'uG'), fireI * flick * .55, heartOn ? core * .13 * hg : 0, heartOn ? core * .13 * breath * (1 + .7 * V.wake) * hm : 0,
    .7 * 2 / (levels + 1) * V.bloom * (1 + .8 * fx.bloom) * (tau > 0 ? lerp(1, .6, ss(CL.c0 + .5, CL.lock, tau)) : 1));
  const hp = p2 && (fx.flash > 0 || fx.hit > 0 || fx.line > 0 || fx.shockA > 0) ? ndc(O) : null;
  gl.uniform4f(U(pr, 'uImp'), hp ? hp[0] * .5 + .5 : 0, hp ? hp[1] * .5 + .5 : 0, hp ? Math.max(fx.flash, fx.hit) : 0, hp ? fx.line : 0);
  gl.uniform4f(U(pr, 'uImp2'), fx.shock, hp ? fx.shockA : 0, hp ? fx.ca : 0, hp ? fx.punch : 0); f1(pr, 'uPxH', BH);
  gl.uniform1f(U(pr, 'uT'), t); gl.uniform1f(U(pr, 'uGr'), .03); gl.uniform1f(U(pr, 'uExp'), V.exp);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function ndc(p) { const m = S.cam.VP, c = [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); return [c[0] / c[3], c[1] / c[3], c[3]]; }

/* ═══ DOM, per frame ═══ */
const CORNER = $('.mark'), FMK = $('.fin .mk'), FT = $('.fin .ft'), FNM = $('.fin .nm'), FPR = $('.fin .pr'), FFOOT = $('#footer'), FAL = $('.fin .al'), FAR = $('.fin .ar');
// Reserve the footer's actual height before fitting the final composition. Keep
// these measurements outside the animation loop, including after font/language changes.
function measureFinale() {
  if (MOTION.matches) { FFOOT.inert = false; return; }
  const w = STAGE.clientWidth, h = innerHeight, portrait = w / h < .78;
  const fov = (portrait ? 64 : 52) * Math.PI / 180, projection = h / 2 / Math.tan(fov / 2) * MK_S;
  const top = ($('#cr-header')?.offsetHeight || 64) + 14, gap = h < 740 ? 12 : 20;
  const bottom = h - FFOOT.offsetHeight - gap, textHeight = FT.offsetHeight;
  let k = projection / D_END[portrait ? 1 : 0], x = w / 2, y, textTop;
  if (innerWidth > 760 && h <= 620) {
    // Short landscape screens put the logo beside the copy, above a compact footer.
    textTop = top + Math.max(0, (bottom - top - textHeight) / 2);
    y = textTop + textHeight / 2; x = w * .18;
    k = Math.min(k, Math.max(52, bottom - top) / 82);
  } else {
    k = Math.min(k, Math.max(.5, (bottom - textHeight - gap - top) / 74.4));
    const minY = top + 41 * k, maxY = bottom - textHeight - gap - 33.4 * k;
    y = Math.max(minY, Math.min(h / 2 * (1 - SY_END[portrait ? 1 : 0]), maxY));
    textTop = y + 33.4 * k + gap;
  }
  finaleFrame = { k, x: x - MK_CX * k, y, textTop, d: projection / k, sx: x / w * 2 - 1, sy: 1 - y / h * 2 };
}
const finaleObserver = new ResizeObserver(measureFinale);
finaleObserver.observe(FT); finaleObserver.observe(FFOOT);
addEventListener('resize', measureFinale);
MOTION.addEventListener('change', measureFinale);
document.fonts.ready.then(measureFinale);
measureFinale();
// where the logo lands: the final camera, worked out analytically (the same numbers the last shot renders with)
function place(w, h) {
  if (finaleFrame) return finaleFrame;
  const portrait = w / h < .78, fov = (portrait ? 64 : 52) * Math.PI / 180, D = D_END[portrait ? 1 : 0];
  const k = (h / 2) / Math.tan(fov / 2) / D * MK_S;            // CSS px per icon unit
  return { k, x: w / 2 - MK_CX * k, y: h / 2 * (1 - SY_END[portrait ? 1 : 0]) };   // icon (0, 0) on screen
}
function logExp(u, t) {
  if (u >= CUT) {
    if (u < A2.leap || S.la < 0) return .03 * (1 + Math.sin(t * 1.4));   // 此刻: back to the single human line (10^0)
    const calm = ss(TC.rods[0], CTRL_U, u);
    const climb = 10.6 * ss(A2.grow[0], A2.grow[1] + .45, u) + 1.8 * ss(A2.lash[0], A2.wild[1], u);
    const jitter = ss(A2.wild[0] - .3, A2.wild[1], u) * (1 - calm) * (.45 + .35 * Math.sin(t * 3.1) * Math.cos(t * 1.7));
    return clamp(lerp(climb + jitter, 9.0, calm), 0, 14);                 // held steady at 10^9 under reactor control
  }
  return clamp(
    1.5 * ss(1.05, 2.35, u) +
    1.5 * ss(2.35, 3.6, u) +
    3.0 * ss(4.75, 6.0, u) +
    5.0 * ss(7.35, 8.5, u) +
    3.0 * ss(8.55, 9.3, u),
    0, 14
  );
}
function scaleText(u) {
  const D = I18N[LANG].sc;
  if (u < 2.15) return D.cmd;
  if (u < 4.75) return D.mind;
  if (u < 6.6) return D.minds(Math.round(Math.pow(2, 20 * ss(4.86, 5.9, u))));
  if (u < 7.5) return D.star;
  if (u < CUT - .05 && u < 8.55) return D.stars(Math.round(Math.pow(10, 11 * clamp((u - 7.55) / .9))));
  if (u < CUT - .05) return D.years(9 + Math.round(5 * ss(8.6, 9.25, u)));
  if (u < CUT + .05) return '';
  if (u < A2.leap) return D.now;
  if (u < FIRE_U - .08 && S.la >= 0) {
    const e = Math.round(logExp(u, 0));
    return D.brk(Math.max(1, S.la < 1.7 ? fired(S.la) : Math.pow(10, Math.max(3, e))));
  }
  return '';
}
let kLast = '', lockLast = null, topLast = null, botLast = null, kPend = null, kSwapAt = 0;
const cache = { ga: -1, co: -1, mk: '', ft: '', ch: '', ax: '' };
function dom(u, t, now) {
  const tau = S.clip.tau;
  for (const B of BEATS) {
    const i = ss(B.a, B.b, u), x = Math.max(ss(B.c, B.d, u), B.k === 'c11' ? ss(.05, .45, tau) : 0), o = i * (1 - x);   // 我们为此而来 gives way to the shot
    if (Math.abs(o - B.o) < .002) continue;
    B.o = o;
    B.el.style.opacity = o.toFixed(3);
    B.el.style.visibility = o > .003 ? 'visible' : 'hidden';
    B.el.style.transform = `translate3d(0,${((1 - i) * 16 - x * 10).toFixed(1)}px,0)`;
  }
  const exp = logExp(u, t), frac = clamp(exp / 14, 0, 1), ks = exp.toFixed(1);
  if (ks !== kLast) { kLast = ks; KN.textContent = ks; const b = (frac * 100).toFixed(2) + '%'; NEEDLE.style.bottom = b; KV.style.bottom = b; }
  const showState = (u >= 2.15 && u < 3.4) || (u >= UNATT - .8);
  if (showState !== lockLast) { lockLast = showState; GAUGE.classList.toggle('lock', showState); }
  const nearTop = frac > .86, nearBot = frac < .12;
  if (nearTop !== topLast) { topLast = nearTop; GAUGE.classList.toggle('NearTop', nearTop); }
  if (nearBot !== botLast) { botLast = nearBot; GAUGE.classList.toggle('NearBot', nearBot); }
  const sc = scaleText(u);
  if (sc !== scLast) { scLast = sc; SC.innerHTML = sc; }
  // 临界 (first ignition) · 失控 (runaway chain reaction) · 受控 (held steady by the reactor)
  const want = u >= CTRL_U ? 'ctrl' : u >= A2.wild[0] - .5 ? 'unatt' : 'crit';
  if (want !== kLab && !kPend) { kPend = want; kSwapAt = now + 360; GAUGE.classList.add('swap'); }
  if (kPend && now >= kSwapAt) {
    kLab = kPend; kPend = null; KEM.textContent = I18N[LANG][kLab];
    GAUGE.classList.toggle('ua', kLab === 'unatt'); GAUGE.classList.toggle('lab', kLab === 'unatt' || kLab === 'ctrl'); GAUGE.classList.toggle('ct', kLab === 'ctrl'); GAUGE.classList.remove('swap');
  }
  HINT.style.opacity = (1 - ss(.15, .65, u)).toFixed(3);
  const ga = 1 - ss(TC.gauge[0], TC.gauge[1], u);
  if (Math.abs(ga - cache.ga) > .002) { cache.ga = ga; GAUGE.style.opacity = ga.toFixed(3); GAUGE.style.visibility = ga > .003 ? '' : 'hidden'; }
  const co = 1 - ss(TC.corner[0], TC.corner[1], u);
  if (Math.abs(co - cache.co) > .002) { cache.co = co; CORNER.style.opacity = (.92 * co).toFixed(3); CORNER.style.visibility = co > .003 ? '' : 'hidden'; }
  // the end card, once the shot has played: the real logo lands on the light drawing and the name comes up under it;
  // then, its own beat, the slogan, while the logo's axis draws out across the frame (the same line); then the buttons
  const pl = place(W, H), sv = ss(CL.svg[0], CL.svg[1], tau), tx = ss(CL.text[0], CL.text[1], tau);
  const tg = ss(CL.tag[0], CL.tag[1], tau), bt = ss(CL.btn[0], CL.btn[1], tau), ax = ss(CL.ax[0], CL.ax[1], tau), axe = 1 - Math.pow(1 - ax, 3);
  const ms = `left:${(pl.x - 47 * pl.k).toFixed(2)}px;top:${(pl.y - 41 * pl.k).toFixed(2)}px;width:${(82 * pl.k).toFixed(2)}px;height:${(82 * pl.k).toFixed(2)}px;opacity:${sv.toFixed(3)};visibility:${sv > .003 ? 'visible' : 'hidden'}`;
  if (ms !== cache.mk) { cache.mk = ms; FMK.style.cssText = ms; }
  const ts = `top:${(pl.textTop ?? pl.y + 33.4 * pl.k + Math.max(18, H * .025)).toFixed(1)}px`;
  if (ts !== cache.ft) { cache.ft = ts; FT.style.cssText = ts; }
  const vis = (el, o, dy) => { el.style.opacity = o.toFixed(3); el.style.visibility = o > .003 ? 'visible' : 'hidden'; el.style.transform = `translate3d(0,${((1 - o) * dy).toFixed(1)}px,0)`; };
  const cs = tx.toFixed(3) + tg.toFixed(3) + bt.toFixed(3);
  if (cs !== cache.ch) {
    cache.ch = cs; vis(FNM, tx, 12); vis(TAG, tg, 14); if (SUB && !SUB.hidden) vis(SUB, tg, 12); vis(FPR, bt, 10); vis(FFOOT, bt, 12);
    FFOOT.inert = bt < .99;
    root.classList.toggle('cr-finale', bt > .003);
  }
  const xl = pl.x - 40 * pl.k, xr = pl.x + 36 * pl.k, ay = (pl.y - .5).toFixed(1), aa = (ax > .003 ? .25 + .75 * ax : 0).toFixed(3), av = ax > .003 ? 'visible' : 'hidden';
  const as = `${xl.toFixed(1)}|${xr.toFixed(1)}|${ay}|${axe.toFixed(3)}|${aa}`;
  if (as !== cache.ax) {
    cache.ax = as;
    FAL.style.cssText = `left:0;top:${ay}px;width:${Math.max(0, xl).toFixed(1)}px;opacity:${aa};visibility:${av};transform:scaleX(${axe.toFixed(3)})`;
    FAR.style.cssText = `left:${xr.toFixed(1)}px;top:${ay}px;width:${Math.max(0, W - xr).toFixed(1)}px;opacity:${aa};visibility:${av};transform:scaleX(${axe.toFixed(3)})`;
  }
}

/* ═══ frame ═══ */
// test stills: &ev=fire:1.2 puts the shot 1.2 s after it was fired (without it, stills past FIRE_U show it finished)
const EV_FIRE = (() => { const m = /(?:^|,)fire:([\d.]+)/.exec(Q.get('ev') || ''); return m ? +m[1] : null; })();
// A's one-shot event (playback seconds since it fired; test stills: &ev=leap:1.2)
const EV = { leap: -1e9 }, EVQ = {};
if (Q.has('ev')) for (const kv of Q.get('ev').split(',')) { const [k, a] = kv.split(':'); if (k in EV) EVQ[k] = +a; }
const evAge = (k, nowS) => k in EVQ ? EVQ[k] : nowS - EV[k];
function clipStep(u, dtR) {   // the shot shares playback time; scrolling back above FIRE_U rewinds it, quickly and quietly
  const C = S.clip;
  if (EV_FIRE !== null) { C.tau = u >= FIRE_U ? Math.min(EV_FIRE, CL.end) : 0; C.fwd = true; return; }
  if (TEST) { C.tau = u >= FIRE_U ? CL.end : 0; C.fwd = false; return; }
  if (storyReturn) {
    // Rewind from the current clip frame as soon as the reader goes back.
    // Waiting for FIRE_U kept a finished logo/footer frozen, then hid it late.
    const previous = STORY_STOPS.at(-2);
    const progress = clamp((u - previous) / Math.max(.001, storyReturn.from - previous), 0, 1);
    C.tau = Math.min(C.tau, storyReturn.tau * progress);
    C.fwd = false;
    return;
  }
  const dt = Math.min(dtR, .25);
  if (u >= FIRE_U) { C.tau = Math.min(CL.end, C.tau + dt); C.fwd = true; }
  else if (C.tau > 0) { C.tau = Math.max(0, C.tau - dt * 2.5); C.fwd = false; }
}
function shake(nowS) {   // the blast moves the eye (time-based, so it plays in full however fast you scroll)
  const a = S.clip.tau - CL.boom, D = S.cam ? Math.max(1, S.cam.d) : 5;
  const j = !RM && S.clip.fwd && a >= 0 && a < .6 ? .011 * D * Math.exp(-a / .13) : 0;
  S.shake = [Math.sin(nowS * 97) * j, Math.sin(nowS * 83 + 1.7) * j, Math.sin(nowS * 71 + .4) * j * .5];
}
const sceneOf = u => u < HOME_U ? 0 : 1;   // the cosmic arc · the first fire's own space (此刻 and all that follows)
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || MOTION.matches) { S.last = now; return; }
  const dtR = S.last ? (now - S.last) / 1000 : 1 / 60; S.last = now;
  const dt = Math.min(.05, dtR);
  const playbackDt = Math.min(dtR, .064);
  playback.rate += (1 + playback.boost - playback.rate) * (1 - Math.exp(-playbackDt / PLAYBACK_TUNING.response));
  playback.boost *= Math.exp(-playbackDt / PLAYBACK_TUNING.decay);
  const speed = playback.rate;
  playback.time += playbackDt * speed;
  if (storyDriver) storyDriver(now, speed);
  const uRaw = Q.has('u') ? +Q.get('u') : uFor(scrollY);
  // The scroll director owns easing. Filtering a second time here made the
  // camera trail the chapter UI, swallow short beats, and coast after arrival.
  S.u = uRaw;
  const u = S.u, nowS = playback.time;
  // the spark leaves the line when the story crosses it going forward
  if (S.uPrev > -1 && S.uPrev < A2.leap && u >= A2.leap) EV.leap = nowS;
  S.la = u >= A2.leap ? Math.min(evAge('leap', nowS), 1e3) : -1;
  S.uPrev = u;
  const sc = sceneOf(u);
  if (sc !== S.scene) { if (S.scene >= 0 && sc === 1) resetReaction(); S.scene = sc; }   // into 此刻, from either side: only the first fire is left
  if (!GAL && u > 6.3 && u < CUT) makeGalaxy(true);   // the worker should have finished long before this
  if (!FROZEN) simStep(dt, u);
  else SIM.p = params(u);
  clipStep(u, playbackDt * speed);
  shake(now / 1000);
  const t = SIM.t;
  S.cam = camera(u, t, W, H);
  S.vis = visAt(u, t, S.cam);
  S.gcam = S.vis.camp > .001 ? camera(0, t, W, H, true) : null;
  if (u >= A2.tilt[0]) actA(u, t);
  dom(u, t, now);
  if (G && G.ready) {
    if (S.reqResize) { const f = S.reqResize > 1; S.reqResize = 0; resize(f); }
    if (!(HOLD && S.frame >= HOLD)) { render(u, t); S.frame++; watch(dtR, now); }
  }
  else if (G && (!G.par || Object.values(G.progs).every(p => gl.getProgramParameter(p, G.par.COMPLETION_STATUS_KHR)))) {
    try { finishGL(); root.classList.add('gl-on'); } catch (e) { fail(e.message); }
  }
}
/* if the device can't keep up, drop resolution once and trim the bloom */
const PERF = { n: 0, sum: 0 };
function watch(dtR, now) {
  if (TEST || S.slow || now - G.readyAt < 1500) return;
  PERF.n++; PERF.sum += dtR;
  if (PERF.n >= 60 || PERF.sum >= 1.5) { if (PERF.sum / PERF.n > 1 / 30) { S.slow = 1; S.scale = .7; S.reqResize = 2; } PERF.n = 0; PERF.sum = 0; }
}

/* warm start: the reaction has always been running */
{
  const u0 = Q.has('u') ? +Q.get('u') : uFor(scrollY);
  const pre = FROZEN ? +Q.get('t') : (Q.has('warm') ? +Q.get('warm') : 0);
  S.scene = sceneOf(u0);
  for (let i = 0, n = Math.round(pre * 60); i < n; i++) simStep(1 / 60, u0);
  SIM.p = params(u0);
  if (TEST ? u0 < CUT : (u0 > 6.3 && u0 < CUT)) makeGalaxy(true);
  else setTimeout(() => makeGalaxy(false), 1200);
}
/* #logo: straight to the end (人类，还没准备好 → the reactor → the shot → the logo) */
function jump() { if (location.hash === '#logo') { layout(); scrollTo(0, Math.round(13.3 * CH)); } }
addEventListener('hashchange', jump);
if (location.hash === '#logo') { try { history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ } jump(); requestAnimationFrame(jump); }
window.__cr = {
  story: {
    stops: () => STORY_STOPS.map(u => Math.round(u * CH)),
    timeAt: y => timeAtScene(uFor(y)),
    positionAt: time => sceneAtTime(time) * CH,
    timeEnd: STORY_PACE.at(-1)[0],
    drive(callback, direction = 0) {
      storyDriver = callback;
      storyReturn = callback && direction < 0 ? { from: uFor(scrollY), tau: S.clip.tau } : null;
    },
    accelerate(pixels) { playback.boost = Math.min(PLAYBACK_TUNING.maxRate - 1, playback.boost + clamp(pixels, 0, 240) / PLAYBACK_TUNING.wheelPixelsPerRate); },
    resetSpeed() { playback.rate = 1; playback.boost = 0; },
    playbackRate: () => playback.rate,
    isPlaying: () => S.clip.tau < CL.end,
    seek(y) {
      S.u = uFor(y); S.uPrev = S.u;
      // An explicit jump lands after the chain-reaction particles have cleared.
      // Reusing age 2.4 replayed their afterglow beside the finished logo.
      S.la = S.u >= A2.leap ? 4 : -1;
      EV.leap = S.la >= 0 ? playback.time - S.la : -1e9;
      S.clip.tau = S.u >= FIRE_U ? CL.end : 0;
      S.clip.fwd = false;
      dom(S.u, SIM.t, performance.now());
    },
    finish() { S.u = U_MAX; S.clip.tau = CL.end; dom(U_MAX, SIM.t, performance.now()); },
  },
  state: () => ({ u: S.u, t: SIM.t, m: SIM.m, rate: SIM.rate, fissions: SIM.fis, pending: PN, k: kShown(S.u, SIM.t), frame: S.frame, ready: !!(G && G.ready), slow: S.slow, d: S.cam && S.cam.d, gal: GAL ? GAL.ms : -1, label: kLab, flash: S.flash, critT: SIM.critT, scene: S.scene, tau: S.clip.tau, la: S.la }),
  vis: () => S.vis,
  cam: () => S.cam && { pos: S.cam.pos, d: S.cam.d },
  ndc: p => ndc(p),
  place: () => place(W, H),
  mark: () => markParams(S.u, SIM.t),
  shot: () => ({ tau: S.clip.tau, fwd: S.clip.fwd, drain: drainAt(S.u), FIRE_U, CL }),
  waves: () => ({ a: [...WA], r: [WU[3], WU[7], WU[11]] }),
  S2, S3, O, TIP, RSTAR, pa: () => PA, ev: () => ({ ...EV }),
  advance(sec) { for (let i = 0, n = Math.round(sec * 60); i < n; i++) simStep(1 / 60, S.u < 0 ? 0 : S.u); },
  series(sec, u) { const o = []; for (let i = 0, n = Math.round(sec * 60); i < n; i++) { simStep(1 / 60, u); if (i % 6 === 0) o.push([+SIM.t.toFixed(1), Math.round(SIM.rate), +SIM.m.toFixed(2), PN]); } return o; },
};
if (Q.has('nogl') || RM) fail();
else { try { initGL(); } catch (e) { fail(e.message); } }
requestAnimationFrame(frame);
})();
