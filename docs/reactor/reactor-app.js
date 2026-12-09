(() => {
'use strict';

/* ==========================================================================
   0. Brand, contact, utilities
   ========================================================================== */
const BRAND = 'ChainReactors';
const CONTACT = { email: 'business@chainreactors.ai', github: 'https://github.com/chainreactors' };
const NAME_LINES = { wide: ['CHAINREACTORS'], narrow: ['CHAIN', 'REACTORS'] };
const NAME_FONT = '600 {px}px Teko, "Chakra Petch", "Arial Narrow", sans-serif';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const mqReduced = matchMedia('(prefers-reduced-motion: reduce)');
let REDUCED = mqReduced.matches;
const COARSE = matchMedia('(pointer: coarse)').matches;
const root = document.documentElement;
if (REDUCED) root.classList.add('reduced');

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rnd = mulberry32(20261022);
const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7.3, y * 2.1 - 3.1) * 0.3 + vnoise(x * 4.3 - 1.7, y * 4.3 + 5.9) * 0.15;

const M4 = {
  create: () => new Float32Array(16),
  persp(o, fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) * nf; o[11] = -1; o[14] = 2 * f * n * nf;
    return o;
  },
  lookAt(o, e, c, up) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
    o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
    o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]);
    o[15] = 1;
    return o;
  },
  mul(o, a, b) {
    for (let i = 0; i < 4; i++) {
      const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
      o[i * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      o[i * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      o[i * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[i * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return o;
  },
  // rotation Y·X·Z, uniform scale, translation
  compose(o, p, ry, rx, rz, s) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    const m00 = cy * cz + sy * sx * sz, m01 = -cy * sz + sy * sx * cz, m02 = sy * cx;
    const m10 = cx * sz, m11 = cx * cz, m12 = -sx;
    const m20 = -sy * cz + cy * sx * sz, m21 = sy * sz + cy * sx * cz, m22 = cy * cx;
    o[0] = m00 * s; o[1] = m10 * s; o[2] = m20 * s; o[3] = 0;
    o[4] = m01 * s; o[5] = m11 * s; o[6] = m21 * s; o[7] = 0;
    o[8] = m02 * s; o[9] = m12 * s; o[10] = m22 * s; o[11] = 0;
    o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1;
    return o;
  },
};

/* ==========================================================================
   1. Copy (zh / en)
   ========================================================================== */
const COPY = {
  zh: {
    title: 'ChainReactors — 开源武器库、产品总览与攻防研究',
    description: 'ChainReactors 实战红队开源武器库与 AI 攻防产品矩阵：覆盖外网测绘、边界突破、隐蔽隧道、后渗透驻留与自主智能体，驱动 Cyber、恶联网（IoM）与面壁者（CyberGuard）。',
    skip: '跳到正文',
    'nav.portal': '← 返回官网', 'nav.openSource': '开源武器库', 'nav.arch': '杀伤链架构', 'nav.products': '产品总览', 'nav.blog': '攻防研究', 'nav.crit': '超临界', 'nav.wiki': 'Wiki ↗', 'nav.cta': 'GitHub ↗',
    'hero.kick': 'CHAINREACTORS · OFFENSIVE OPEN SOURCE',
    'hero.tag': '把进攻推向<em>机器速度</em>。',
    'hero.sub': '从开源出发，重构进攻性安全。',
    'hero.explore': '探索开源武器库', 'hero.prodBtn': '产品总览', 'hero.ignite': '引爆阵列', 'hero.scroll': 'SCROLL',
    'hero.hint': '点击阵列任意位置引爆链式反应',
    'hud.rate': '裂变/秒', 'hud.sub': '次临界', 'hud.crit': '临界', 'hud.super': '超临界',
    'ret.ignite': '点击点火',
    rail: ['点火', '武器库', '架构', '产品', '研究', '超临界'],
    'mod.kick': '01 / OPEN-SOURCE ARSENAL · 14 REPOSITORIES',
    'mod.title': '全链路<em>开源武器库</em>',
    'mod.lead': '',
    'mod.github': '在 GitHub 查看全部 ↗',
    'cat.all': '全部', 'cat.recon': '侦察与突破', 'cat.post': '穿网与驻留', 'cat.engine': '检出与情报', 'cat.agent': '自主智能体',
    'reactor.kick': '02 / KILL-CHAIN ARCHITECTURE',
    'reactor.title': '从单点工具，到<em>自主攻击系统</em>',
    'reactor.t1': 'L1 · 工具原语', 'reactor.d1': '探测、爆破、免杀全开源，单兵即插即用。',
    'reactor.t2': 'L2 · 共享底座', 'reactor.d2': '打通内网通道与控制接口，人和 AI 用同一套工具。',
    'reactor.t3': 'L3+ · 自主闭环', 'reactor.d3': 'AI 接管全局。',
    'prod.kick': '03 / FLAGSHIP PLATFORMS',
    'prod.title': '产品<em>总览</em>',
    'prod.lead': '比攻击者更快找到突破口，在纵深内网隐蔽控场，在越权发生前当场熔断。',
    'prod.upcoming': '即将发布 · COMING SOON',
    'prod.foundation': '同一套红队开源武器库，淬炼出三款直面真实对抗的核心产品。', 'prod.repos': '检阅 14 款开源武器 ↗',
    'blog.kick': '04 / OFFENSIVE RESEARCH',
    'blog.title': '攻防<em>研究</em>',
    'blog.lead': '',
    'blog.sourceOss': '[开源]', 'blog.sourceJournal': 'BLOG',
    'eco.ghLabel': 'GITHUB 组织',
    'eco.wikiLabel': '技术文档 WIKI', 'eco.wikiTitle': 'chainreactors.ai/wiki ↗',
    'eco.blogLabel': '全部博客文章',
    'crit.kick': '05 / SUPERCRITICAL',
    'crit.title': '引爆<em>链式反应。</em>',
    'crit.lead': 'AI 杀死了旧安全，我们来点燃新世界的链式反应。',
    'crit.ready': '阵列待命 · 随时引爆', 'crit.charging': '能量汇聚 · 逼近临界', 'crit.blast': '超临界突破 · 链式反应贯穿全场', 'crit.settled': '余烬未熄 · 可再次引爆',
    'contact.businessLabel': '预约演示与商务合作',
    'contact.businessNote': 'Cyber 预约演示、CyberGuard 接入与私有化部署。',
    'contact.openSourceLabel': '开源合作与授权',
    'contact.openSourceNote': '开源项目共建、AGPL 商业授权与技术交流。',
    'contact.joinLabel': '加入我们 · 杭州余杭',
    'contact.joinCopy': '工程研发、AI Agent、市场商业化（实习与全职）。',
    'crit.again': '再次引爆', 'crit.contact': '商务联系 ↗', 'crit.joinBtn': '招聘详情', 'crit.homeBtn': '返回官网首页',
    'foot.tag': 'Open Source & Offensive Security',
    'foot.copy': '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
    'foot.top': '返回顶部 ↑',
    'tip.click': '点击查看实战详情 →',
    'dr.close': '关闭', 'dr.feat': '实战能力', 'dr.main': '核心产品', 'dr.tool': '开源武器', 'dr.github': 'GitHub 仓库 ↗',
    boot: ['唤醒反应堆阵列', '装载红队武器库', '解除临界锁定', '点火就绪'],
    lab: {
      core: ['武器内核', 'WEAPON CORE'], chan: ['隐蔽信道', 'COVERT MESH'], ring: ['指挥中枢', 'COMMAND RING'],
    },
  },
  en: {
    title: 'ChainReactors — Offensive Arsenal, Products & Research',
    description: 'ChainReactors open-source red-team arsenal and AI offensive security platforms: external recon, perimeter breach, covert mesh tunnels, post-exploitation, and autonomous agents powering Cyber, IoM, and CyberGuard.',
    skip: 'Skip to content',
    'nav.portal': '← Home', 'nav.openSource': 'Arsenal', 'nav.arch': 'Architecture', 'nav.products': 'Products', 'nav.blog': 'Research', 'nav.crit': 'Finale', 'nav.wiki': 'Wiki ↗', 'nav.cta': 'GitHub ↗',
    'hero.kick': 'CHAINREACTORS · OFFENSIVE OPEN SOURCE',
    'hero.tag': 'Built to Breach.<br><em>Machine-Speed</em> Offense.',
    'hero.sub': 'Starting from open source, rebuilding offensive security.',
    'hero.explore': 'Explore the Arsenal', 'hero.prodBtn': 'Product Overview', 'hero.ignite': 'Ignite', 'hero.scroll': 'SCROLL',
    'hero.hint': 'Click anywhere on the array to trigger a chain reaction',
    'hud.rate': 'fissions/s', 'hud.sub': 'subcritical', 'hud.crit': 'critical', 'hud.super': 'supercritical',
    'ret.ignite': 'IGNITE',
    rail: ['Ignite', 'Arsenal', 'Kill Chain', 'Products', 'Research', 'Critical'],
    'mod.kick': '01 / OPEN-SOURCE ARSENAL · 14 REPOSITORIES',
    'mod.title': 'Full-Kill-Chain <em>Open Arsenal</em>',
    'mod.lead': '',
    'mod.github': 'See all on GitHub ↗',
    'cat.all': 'All', 'cat.recon': 'Recon & Breach', 'cat.post': 'Pivot & Implant', 'cat.engine': 'Detection & Intel', 'cat.agent': 'AI Agents',
    'reactor.kick': '02 / KILL-CHAIN ARCHITECTURE',
    'reactor.title': 'From Point Tools to <em>Autonomous Offense</em>',
    'reactor.t1': 'L1 · Tool Primitives', 'reactor.d1': 'Open-source recon, spraying, and evasion—plug-and-play for any engagement.',
    'reactor.t2': 'L2 · Shared Infra', 'reactor.d2': 'Unified covert channels and control interfaces—humans and AI wield the same arsenal.',
    'reactor.t3': 'L3+ · Autonomous Loop', 'reactor.d3': 'AI takes over.',
    'prod.kick': '03 / FLAGSHIP PLATFORMS',
    'prod.title': 'Product <em>Overview</em>',
    'prod.lead': 'Outpace adversaries to every breach path, command deep networks in stealth, and halt rogue agent actions before they fire.',
    'prod.upcoming': 'COMING SOON · IN THE LABS',
    'prod.foundation': 'Forged from our open-source red-team arsenal into three battle-ready platforms.', 'prod.repos': 'Inspect all 14 open-source weapons ↗',
    'blog.kick': '04 / OFFENSIVE RESEARCH',
    'blog.title': 'Offensive <em>Research</em>',
    'blog.lead': 'Blind 0-day teardowns, autonomous offensive agent engineering, and red-team weapon design from the front lines.',
    'blog.sourceOss': '[Open Source]', 'blog.sourceJournal': 'BLOG',
    'eco.ghLabel': 'GITHUB ORG',
    'eco.wikiLabel': 'DOCS & WIKI', 'eco.wikiTitle': 'chainreactors.ai/wiki ↗',
    'eco.blogLabel': 'ALL BLOG POSTS',
    'crit.kick': '05 / SUPERCRITICAL',
    'crit.title': 'One Breach.<br><em>Chain Reaction.</em>',
    'crit.lead': 'AI killed old security. We ignite the chain reaction of the new world.',
    'crit.ready': 'ARRAY ARMED · AWAITING IGNITION', 'crit.charging': 'CHARGING · APPROACHING CRITICAL MASS', 'crit.blast': 'SUPERCRITICAL BREACH · CHAIN REACTION', 'crit.settled': 'AFTERGLOW · ARMED TO REIGNITE',
    'contact.businessLabel': 'ENTERPRISE & DEMOS',
    'contact.businessNote': 'Cyber demos, CyberGuard integration & private deployments.',
    'contact.openSourceLabel': 'OPEN SOURCE & LICENSING',
    'contact.openSourceNote': 'Project collaboration, AGPL commercial licensing & research.',
    'contact.joinLabel': 'JOIN US · HANGZHOU',
    'contact.joinCopy': 'Systems, AI Agent, and Go-to-Market roles (Intern & Full-time).',
    'crit.again': 'Detonate Again', 'crit.contact': 'Contact Us ↗', 'crit.joinBtn': 'Open Roles', 'crit.homeBtn': 'Back to Home',
    'foot.tag': 'Open Source & Offensive Security',
    'foot.copy': '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
    'foot.top': 'BACK TO TOP ↑',
    'tip.click': 'Inspect tradecraft →',
    'dr.close': 'Close', 'dr.feat': 'Capabilities', 'dr.main': 'Platform', 'dr.tool': 'Weapon', 'dr.github': 'GitHub Repo ↗',
    boot: ['Arming reactor array', 'Loading offensive arsenal', 'Releasing critical lock', 'Ready to ignite'],
    lab: {
      core: ['Weapon Core', 'WEAPON CORE'], chan: ['Covert Mesh', 'COVERT MESH'], ring: ['Command Ring', 'COMMAND RING'],
    },
  },
  ja: {
    title: 'ChainReactors — オープンソース兵器庫・製品一覧・攻防研究',
    description: 'ChainReactorsの実戦レッドチーム向けオープンソース兵器庫とAIセキュリティ製品群：外部偵察、境界突破、ステルス中継、ポストエクスプロイト、自律エージェントがCyber・IoM・CyberGuardを駆動します。',
    skip: '本文へスキップ',
    'nav.portal': '← トップへ戻る', 'nav.openSource': 'OSS兵器庫', 'nav.arch': 'キルチェーン構造', 'nav.products': '製品一覧', 'nav.blog': '攻防研究', 'nav.crit': '超臨界', 'nav.wiki': 'Wiki ↗', 'nav.cta': 'GitHub ↗',
    'hero.kick': 'CHAINREACTORS · OFFENSIVE OPEN SOURCE',
    'hero.tag': '攻撃を、<em>マシン速度</em>へ。',
    'hero.sub': 'オープンソースを起点に、オフェンシブセキュリティを再構築する。',
    'hero.explore': 'OSS兵器庫を探索', 'hero.prodBtn': '製品一覧', 'hero.ignite': 'アレイ点火', 'hero.scroll': 'SCROLL',
    'hero.hint': 'アレイの任意の場所をクリックして連鎖反応を点火',
    'hud.rate': '核分裂/秒', 'hud.sub': '未臨界', 'hud.crit': '臨界', 'hud.super': '超臨界',
    'ret.ignite': 'クリックで点火',
    rail: ['点火', '兵器庫', '構造', '製品', '研究', '超臨界'],
    'mod.kick': '01 / OPEN-SOURCE ARSENAL · 14 REPOSITORIES',
    'mod.title': 'フルキルチェーン<em>OSS兵器庫</em>',
    'mod.lead': '',
    'mod.github': 'GitHubですべて見る ↗',
    'cat.all': 'すべて', 'cat.recon': '偵察・初期突破', 'cat.post': '内部中継・常駐', 'cat.engine': '検出・インテリジェンス', 'cat.agent': '自律エージェント',
    'reactor.kick': '02 / KILL-CHAIN ARCHITECTURE',
    'reactor.title': '単体ツールから<em>自律攻撃システム</em>へ',
    'reactor.t1': 'L1 · ツールプリミティブ', 'reactor.d1': '偵察・ファジング・回避技術をオープンソース化。単独作戦でも即戦力として稼働。',
    'reactor.t2': 'L2 · 共有インフラ基盤', 'reactor.d2': 'ステルス通信路と制御APIを統合し、人間とAIが同一の兵器群を運用。',
    'reactor.t3': 'L3+ · 自律クローズドループ', 'reactor.d3': 'AIが全域を自律指揮。',
    'prod.kick': '03 / FLAGSHIP PLATFORMS',
    'prod.title': '製品<em>一覧</em>',
    'prod.lead': '攻撃者より速く突破口を突き止め、深層ネットワークを静かに掌握し、権限逸脱が発火する前にその場で遮断する。',
    'prod.upcoming': '近日公開 · COMING SOON',
    'prod.foundation': '実戦レッドチームのOSS兵器庫から鍛え上げられた、3つのコア製品プラットフォーム。', 'prod.repos': '14種のOSS兵器を見る ↗',
    'blog.kick': '04 / OFFENSIVE RESEARCH',
    'blog.title': '攻防<em>研究</em>',
    'blog.lead': 'ブラックボックス0day解析、自律オフェンシブエージェントの設計、最前線のレッドチーム兵器エンジニアリング。',
    'blog.sourceOss': '[OSS]', 'blog.sourceJournal': 'BLOG',
    'eco.ghLabel': 'GITHUB 組織',
    'eco.wikiLabel': '技術ドキュメント WIKI', 'eco.wikiTitle': 'chainreactors.ai/wiki ↗',
    'eco.blogLabel': 'ブログ記事一覧',
    'crit.kick': '05 / SUPERCRITICAL',
    'crit.title': '<em>連鎖反応</em>を、解き放て。',
    'crit.lead': 'AIが旧来のセキュリティを終わらせた。私たちが新世界の連鎖反応に火を灯す。',
    'crit.ready': 'アレイ待機中 · いつでも点火可能', 'crit.charging': 'エネルギー収束中 · 臨界質量へ接近', 'crit.blast': '超臨界突破 · 連鎖反応が全域へ伝播', 'crit.settled': '余燼待機 · 再点火可能',
    'contact.businessLabel': 'デモ予約・ビジネスお問い合わせ',
    'contact.businessNote': 'Cyberのデモ予約、CyberGuard導入相談、プライベート環境構築。',
    'contact.openSourceLabel': 'OSS協業・商用ライセンス',
    'contact.openSourceNote': 'オープンソース共同開発、AGPL商用ライセンス、技術交流。',
    'contact.joinLabel': '採用情報 · 杭州余杭',
    'contact.joinCopy': 'システム開発、AIエージェント、Go-to-Market（インターン・正社員）。',
    'crit.again': '再点火する', 'crit.contact': 'お問い合わせ ↗', 'crit.joinBtn': '採用情報', 'crit.homeBtn': '公式サイトトップへ',
    'foot.tag': 'Open Source & Offensive Security',
    'foot.copy': '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
    'foot.top': 'ページ上部へ ↑',
    'tip.click': '実戦仕様を見る →',
    'dr.close': '閉じる', 'dr.feat': '実戦ケイパビリティ', 'dr.main': 'コア製品', 'dr.tool': 'OSS兵器', 'dr.github': 'GitHub リポジトリ ↗',
    boot: ['リアクターアレイ起動中', 'レッドチーム兵器庫を装填中', '臨界ロック解除', '点火準備完了'],
    lab: {
      core: ['兵器コア', 'WEAPON CORE'], chan: ['ステルス通信網', 'COVERT MESH'], ring: ['指揮リング', 'COMMAND RING'],
    },
  },
};

const PRODUCT_OVERVIEW = [
  {
    id: 'cairn', code: '01 / BREACH', href: '../demo/?source=reactor', soon: false, img: "./posters/cairn.webp",
    zh: { badge: '预约演示', name: 'Cyber', sub: '自主安全推演与实战渗透中枢', meta: '事实推演 · 沙箱实测 · 证据成链', cta: '预约演示 ↗' },
    en: { badge: 'Book a Demo', name: 'Cyber', sub: 'Autonomous offensive reasoning & pentesting', meta: 'Fact Graph · Sandbox Verify · Proof Chain', cta: 'Book a Demo ↗' },
    ja: { badge: 'デモ予約', name: 'Cyber', sub: '自律型セキュリティ推論・実戦ペネトレーションテスト基盤', meta: '事実推論 · サンドボックス実証 · 証拠チェーン', cta: 'デモを予約 ↗' },
  },
  {
    id: 'iom', code: '02 / COMMAND', href: '#contact', soon: true, img: "./posters/iom.webp",
    zh: { badge: '敬请期待', name: 'IoM · 恶联网', sub: '红队与 AI 共用的后渗透 C2 框架', meta: '控制隐匿 · 内存驻留 · 多跳穿网', cta: '敬请期待 · 预约了解 ↗' },
    en: { badge: 'Coming Soon', name: 'IoM · Malice Network', sub: 'Stealth C2 infrastructure for red teams & AI', meta: 'Stealth · Fileless · Multi-Hop', cta: 'Coming Soon · Inquire ↗' },
    ja: { badge: '近日公開', name: 'IoM · Malice Network', sub: 'レッドチームとAIが共用するステルスC2基盤', meta: '中枢秘匿 · ファイルレス常駐 · 多段中継', cta: '近日公開 · お問い合わせ ↗' },
  },
  {
    id: 'cyberguard', code: '03 / CONTAIN', href: '#contact', soon: true, img: "./posters/cyberguard.webp",
    zh: { badge: '敬请期待', name: 'CyberGuard · 面壁者', sub: '智能体行动前的毫秒级安全护栏', meta: '危险操作拦截 · 毫秒判定 · 出错即停', cta: '敬请期待 · 预约了解 ↗' },
    en: { badge: 'Coming Soon', name: 'CyberGuard · Wallfacer', sub: 'Millisecond pre-action guardrail for AI agents', meta: 'Action Guard · Verdict · Fail-Closed', cta: 'Coming Soon · Inquire ↗' },
    ja: { badge: '近日公開', name: 'CyberGuard · Wallfacer', sub: 'AIエージェント実行前のミリ秒単位ガードレール', meta: '危険操作遮断 · ミリ秒判定 · フェイルクローズ', cta: '近日公開 · お問い合わせ ↗' },
  },
];
const UPCOMING_PRODUCTS = [
  {
    id: 'cyberhub', code: '04 / KNOWLEDGE', href: '#contact', soon: true, img: "./posters/cyberhub.webp",
    zh: { badge: '敬请期待', name: 'CyberHub', sub: '安全知识底座与可执行规则中枢', meta: '指纹与 POC 军火库 · CSTX 拓扑图谱 · AI 规则生成', cta: '敬请期待 · 预约了解 ↗' },
    en: { badge: 'Coming Soon', name: 'CyberHub', sub: 'Security knowledge foundation & executable rule hub', meta: 'Fingers & POCs · CSTX Graph · AI Rule Copilot', cta: 'Coming Soon · Inquire ↗' },
    ja: { badge: '近日公開', name: 'CyberHub', sub: 'セキュリティ知識基盤・実行可能ルールハブ', meta: '署名＆PoC庫 · CSTXトポロジ · AIルール生成', cta: '近日公開 · お問い合わせ ↗' },
  },
  {
    id: 'collider', code: '05 / EXPOSURE', href: '#contact', soon: true, img: "./posters/collider.webp",
    zh: { badge: '敬请期待', name: 'Collider', sub: '资产全生命周期与攻击面管理', meta: '全网资产测绘 · 跨组织关联归因 · 持续暴露监测', cta: '敬请期待 · 预约了解 ↗' },
    en: { badge: 'Coming Soon', name: 'Collider', sub: 'Full-lifecycle asset & attack surface management', meta: 'Asset Mapping · Cross-Org Attribution · Continuous Exposure', cta: 'Coming Soon · Inquire ↗' },
    ja: { badge: '近日公開', name: 'Collider', sub: 'フルライフサイクル資産・アタックサーフェス管理', meta: '資産マッピング · 組織横断帰属 · 継続的露出監視', cta: '近日公開 · お問い合わせ ↗' },
  },
];
const ALL_PRODUCTS = [...PRODUCT_OVERVIEW, ...UPCOMING_PRODUCTS];

const FALLBACK_BLOGS = [
  { date: '2026.11.09', source: 'journal', title: 'CYBER 1.0 发布：AI黑客正式走入企业级生产环境', titleJa: 'CYBER 1.0 リリース：AIハッカーがエンタープライズ本番環境へ', excerpt: 'AI 自主攻击集群平台正式发布，面向企业交付持续性的真实攻防能力。', excerptEn: 'The autonomous AI attack platform enters enterprise production.', excerptJa: '自律型AI攻撃クラスター基盤が正式リリース。企業へ継続的かつ実戦的な攻防検証能力を提供。', href: 'https://www.chainreactors.ai/blog/2026/11/09/cyber_1_0_release/' },
  { date: '2026.10.29', source: 'journal', title: 'Introduce Facader护栏模型- AI自动渗透工业化的最后一公里', titleJa: 'Facaderガードレールモデル：AI自動ペネトレーション産業化のラストワンマイル', excerpt: '在每次行动前独立核对目标、权限、数据与操作边界。', excerptEn: 'Independent action guardrails check targets, permissions, data, and operational boundaries.', excerptJa: 'あらゆるアクションの実行前に、標的・権限・データ・操作境界を独立検証するガードレール設計。', href: 'https://www.chainreactors.ai/blog/2026/10/29/facader_guardrail_model/' },
  { date: '2026.10.20', source: 'journal', title: '黑板之外-走向更开放的AI渗透架构设计', titleJa: 'ブラックボードを超えて：よりオープンなAIペネトレーションアーキテクチャ設計へ', excerpt: '从 TCH2、TCH3 的实验出发，重新审视黑板、反馈与 Agent 架构。', excerptEn: 'Rethinking blackboards, feedback, and agent architecture through TCH experiments.', excerptJa: 'TCH2・TCH3の実証実験を起点に、ブラックボード・フィードバック・エージェント構造を再考する。', href: 'https://www.chainreactors.ai/blog/2026/10/20/beyond_blackboard_ai_pentest_architecture/' },
  { date: '2026.09.08', source: 'journal', title: '向死而生：AI 杀死了旧安全，我们来点燃新世界的链式反应', titleJa: '死中に活を求む：AIが旧来のセキュリティを終わらせ、新世界の連鎖反応に火を灯す', excerpt: '旧的规则防守正在失效——从 gogo 武器库到 Cyber 自主攻击中枢的破局之路。', excerptEn: 'Legacy rule-based defense is dying—from the gogo arsenal to autonomous offense with Cyber.', excerptJa: '既存のルール型防御が限界を迎える中、gogo兵器庫から自律攻撃基盤Cyberへと至る突破の軌跡。', href: 'https://www.chainreactors.ai/blog/2026/09/08/xiang-si-er-sheng-ai-new-world/' },
  { date: '2026.07.27', source: 'journal', title: '重新理解 Graph Engineering：Agent 工程到底发生了什么变化', titleJa: 'Graph Engineering再考：エージェントエンジニアリングに何が起きたのか', excerpt: '拆解长周期攻防智能体中 Harness、沙箱环境与状态图谱的真实工程边界。', excerptEn: 'Dissecting the engineering boundaries of harness, sandbox, and state graphs in offensive agents.', excerptJa: '長期稼働する攻防エージェントにおけるハーネス、サンドボックス環境、状態グラフの設計境界を解剖。', href: 'https://www.chainreactors.ai/blog/2026/07/27/graph-engineering-agent-engineering/' },
  { date: '2026.06.08', source: 'journal', title: 'AI 智能化渗透的过去与未来 — 激进探索的实践经验', titleJa: 'AI自律ペネトレーションの過去と未来 ― 最前線での急進的アプローチと実践知', excerpt: '两年实战锤炼：让大模型走出纸面问答、真正下场打穿目标的踩坑复盘。', excerptEn: 'Two years in the trenches turning LLMs from chatboxes into agents that breach real targets.', excerptJa: 'LLMを単なる対話から実環境を突破する実戦エージェントへと鍛え上げた2年間の試行錯誤と知見。', href: 'https://www.chainreactors.ai/blog/2026/06/08/ai_for_pentest_past_and_future/' },
];

let lang = (() => {
  const q = (params.get('lang') || '').trim().toLowerCase();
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
})();
root.lang = lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja' : 'en';
root.dataset.lang = lang;
const tr = (k) => {
  const v = COPY[lang][k];
  return v === undefined ? COPY.zh[k] : v;
};

/* ==========================================================================
   2. Product data
   ========================================================================== */
let DATA = { products: [], extensions: [] };
let MAIN = [], TOOLS = [], EXT = [];
async function loadData() {
  if (window.__REACTOR_PRODUCTS_DATA__ && typeof window.__REACTOR_PRODUCTS_DATA__ === 'object') {
    DATA = window.__REACTOR_PRODUCTS_DATA__;
  } else {
    const el = document.getElementById('products-data') || $('#products-data');
    let raw = el ? el.textContent.trim() : '';
    if (!raw || raw.startsWith('__PRODUCTS')) {
      try { raw = await (await fetch('../content/products.json')).text(); } catch (e) { raw = ''; }
    }
    try { DATA = JSON.parse(raw); } catch (e) { DATA = { products: [], extensions: [] }; }
  }
  const all = DATA.products || [];
  MAIN = all.filter((p) => p.category === 'main');
  TOOLS = all.filter((p) => p.category !== 'main');
  EXT = DATA.extensions || [];
}
const pc = (p) => (p && p.copy ? p.copy[lang] || p.copy.zh || p.copy.en : {});
const prodById = (id) => (DATA.products || []).find((p) => p.id === id);
const fmt = (s) => String(s).replace(/\{n\}/g, TOOLS.length || 14);

/* ==========================================================================
   3. Reaction simulation
   A hex field of pins. Pins fire, heat up, pop and pass "neutrons" to their
   neighbours with a per-mode probability. Program waves re-shape the field:
   each pin switches to the new pattern when the wave front reaches it.
   ========================================================================== */
const K_BASE = 0, K_FUEL = 1, K_ABS = 2, K_NODE = 3, K_SCAF = 4;
const M_AMB = 0, M_USER = 1, M_SUPER = 2, M_SCRIPT = 3, M_NEUT = 4;
const MODES = [
  { pf: 0.36, pb: 0.035, decay: 0.9, min: 0.22, delay: 0.06, refr: 0.9, spark: 0.05 },
  { pf: 0.84, pb: 0.66, decay: 0.972, min: 0.12, delay: 0.045, refr: 1.6, spark: 0.045 },
  { pf: 0.93, pb: 0.85, decay: 0.987, min: 0.1, delay: 0.04, refr: 2.8, spark: 0.04 },
  { pf: 0, pb: 0, decay: 0, min: 9, delay: 0, refr: 0.12, spark: 0.025 },
  { pf: 0.62, pb: 0.3, decay: 0.86, min: 0.2, delay: 0.05, refr: 1.0, spark: 0.08 },
];

class Heap {
  constructor(cap) {
    this.cap = cap; this.n = 0;
    this.t = new Float64Array(cap); this.i = new Int32Array(cap); this.e = new Float32Array(cap);
    this.g = new Uint16Array(cap); this.m = new Uint8Array(cap);
    this.oi = 0; this.oe = 0; this.og = 0; this.om = 0;
  }
  push(t, i, e, g, m) {
    if (this.n >= this.cap) return false;
    const T = this.t, I = this.i, E = this.e, G = this.g, Mo = this.m;
    let k = this.n++;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (T[p] <= t) break;
      T[k] = T[p]; I[k] = I[p]; E[k] = E[p]; G[k] = G[p]; Mo[k] = Mo[p]; k = p;
    }
    T[k] = t; I[k] = i; E[k] = e; G[k] = Math.min(g, 65535); Mo[k] = m;
    return true;
  }
  pop() {
    const T = this.t, I = this.i, E = this.e, G = this.g, Mo = this.m;
    this.oi = I[0]; this.oe = E[0]; this.og = G[0]; this.om = Mo[0];
    const n = --this.n;
    if (n <= 0) { this.n = 0; return; }
    const t = T[n], i = I[n], e = E[n], g = G[n], m = Mo[n];
    let k = 0;
    for (;;) {
      let c = 2 * k + 1;
      if (c >= n) break;
      if (c + 1 < n && T[c + 1] < T[c]) c++;
      if (T[c] >= t) break;
      T[k] = T[c]; I[k] = I[c]; E[k] = E[c]; G[k] = G[c]; Mo[k] = Mo[c]; k = c;
    }
    T[k] = t; I[k] = i; E[k] = e; G[k] = g; Mo[k] = m;
  }
}

class Field {
  constructor(cols, rows, worldW, layout) {
    const C = cols, R = rows, N = C * R;
    Object.assign(this, { C, R, N, layout });
    this.s = worldW / (C * Math.sqrt(3));
    this.dx = Math.sqrt(3) * this.s; this.dz = 1.5 * this.s;
    this.W = C * this.dx; this.D = R * this.dz;
    this.x = new Float32Array(N); this.z = new Float32Array(N);
    this.edge = new Float32Array(N); this.wn = new Float32Array(N);
    this.nb = new Int32Array(N * 6).fill(-1);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const i = r * C + c;
      const x = (c - (C - 1) / 2 + ((r & 1) - 0.5) * 0.5) * this.dx, z = (r - (R - 1) / 2) * this.dz;
      this.x[i] = x; this.z[i] = z;
      this.edge[i] = Math.max(Math.abs(x) / (this.W / 2), Math.abs(z) / (this.D / 2)) + (vnoise(x * 0.09 + 11, z * 0.09 - 4) - 0.5) * 0.12;
      this.wn[i] = fbm(x * 0.07 - 2.3, z * 0.07 + 8.1);
      const odd = r & 1;
      const cand = odd
        ? [[c, r - 1], [c + 1, r - 1], [c, r + 1], [c + 1, r + 1], [c - 1, r], [c + 1, r]]
        : [[c - 1, r - 1], [c, r - 1], [c - 1, r + 1], [c, r + 1], [c - 1, r], [c + 1, r]];
      cand.forEach(([cc, rr], k) => { if (cc >= 0 && cc < C && rr >= 0 && rr < R) this.nb[i * 6 + k] = rr * C + cc; });
    }
    this.h = new Float32Array(N).fill(-0.9); this.v = new Float32Array(N); this.tgt = new Float32Array(N).fill(-0.9);
    this.heat = new Float32Array(N); this.fuel = new Float32Array(N); this.fuelT = new Float32Array(N);
    this.kind = new Uint8Array(N); this.group = new Int8Array(N).fill(-1);
    this.refr = new Float32Array(N); this.sw = new Float32Array(N); this.cur = new Int8Array(N); this.pend = new Int8Array(N);
    this.st = new Float32Array(N * 4); this.heatTex = new Uint8Array(N);
    this.heap = new Heap(1 << 16);
    this.tl = [];
    this.t = 0;
    this.pats = [];
    this.flash = true;
    this.instant = false;
    this.stats = { fis: 0, kids: 0, abs: 0, gen: 0 };
    this.onSpark = null;
  }
  map(u, v) { return this.layout === 'narrow' ? [v, -u] : [u, v]; }
  nearest(x, z) {
    const r0 = Math.round(z / this.dz + (this.R - 1) / 2);
    let best = -1, bd = 1e9;
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      if (r < 0 || r >= this.R) continue;
      const c0 = Math.round(x / this.dx + (this.C - 1) / 2 - ((r & 1) - 0.5) * 0.5);
      for (let c = c0 - 1; c <= c0 + 1; c++) {
        if (c < 0 || c >= this.C) continue;
        const i = r * this.C + c, d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
    }
    return best;
  }
  each(x0, z0, x1, z1, fn) {
    const hr = (this.R - 1) / 2, hc = (this.C - 1) / 2;
    const r0 = Math.max(0, Math.floor(z0 / this.dz + hr) - 1), r1 = Math.min(this.R - 1, Math.ceil(z1 / this.dz + hr) + 1);
    const c0 = Math.max(0, Math.floor(x0 / this.dx + hc) - 2), c1 = Math.min(this.C - 1, Math.ceil(x1 / this.dx + hc) + 2);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * this.C + c; fn(i, this.x[i], this.z[i]); }
  }
  after(dt, fn) {
    const t = this.t + dt, tl = this.tl;
    let k = tl.length;
    while (k > 0 && tl[k - 1].t > t) k--;
    tl.splice(k, 0, { t, fn });
  }
  // switch every pin to pattern `pid` as a noisy wave from (ox, oz)
  program(pid, ox, oz, opt = {}) {
    const speed = opt.speed || 36, t0 = this.t + (opt.delay || 0);
    for (let i = 0; i < this.N; i++) {
      const d = Math.hypot(this.x[i] - ox, this.z[i] - oz);
      let at = t0 + (d + this.wn[i] * 6) / speed;
      if (opt.hold && d < opt.hold[0]) at += opt.hold[1];
      this.sw[i] = this.instant ? -1 : at;
      this.pend[i] = pid;
    }
  }
  apply(i) {
    const p = this.pend[i], P = this.pats[p];
    this.cur[i] = p;
    const nh = P.h[i], jump = Math.abs(nh - this.tgt[i]);
    this.tgt[i] = nh; this.fuelT[i] = P.f[i]; this.kind[i] = P.k[i]; this.group[i] = P.g[i];
    if (this.instant) { this.h[i] = nh; this.v[i] = 0; this.fuel[i] = P.f[i]; return; }
    if (this.flash) {
      this.heat[i] = Math.max(this.heat[i], 0.16 + 0.5 * P.f[i] + Math.min(jump, 1.2) * 0.22);
      this.v[i] += 1.2 + Math.min(jump, 2) * 1.4;
      if (P.f[i] > 0.5 && this.onSpark && rnd() < 0.01) this.onSpark(i, 0.8);
    }
  }
  fire(i, e, g, m) {
    const k = this.kind[i];
    if (k === K_ABS) {
      this.heat[i] = Math.min(this.heat[i], -Math.min(1.2, e));
      this.stats.abs++;
      return;
    }
    const t = this.t;
    if (t < this.refr[i]) return;
    const M = MODES[m];
    this.refr[i] = t + M.refr;
    this.heat[i] = Math.min(2.2, Math.max(this.heat[i], 0) + e);
    this.v[i] += 2.4 * Math.min(e, 1.4);
    this.stats.fis++;
    if (g > this.stats.gen) this.stats.gen = g;
    if (this.onSpark && rnd() < M.spark) this.onSpark(i, e);
    const ne = e * M.decay;
    if (ne < M.min) return;
    const nb = this.nb, b = i * 6;
    for (let q = 0; q < 6; q++) {
      const j = nb[b + q];
      if (j < 0) continue;
      const p = this.fuelT[j] > 0.3 ? M.pf : M.pb;
      if (rnd() < p && this.heap.push(t + M.delay * (0.55 + rnd() * 0.9), j, ne, g + 1, m)) this.stats.kids++;
    }
  }
  hit(i, e, m, delay = 0, g = 0) { if (i >= 0) this.heap.push(this.t + delay, i, e, g, m); }
  ignite(i, m = M_USER, e = 1.5) {
    if (i < 0) return;
    this.hit(i, e, m);
    for (let q = 0; q < 6; q++) this.hit(this.nb[i * 6 + q], e * 0.95, m, 0.03);
  }
  update(dt) {
    this.t += dt;
    const t = this.t, H = this.heap;
    while (this.tl.length && this.tl[0].t <= t) this.tl.shift().fn();
    let budget = 6000;
    while (H.n > 0 && H.t[0] <= t && budget-- > 0) { H.pop(); this.fire(H.oi, H.oe, H.og, H.om); }
    const K = 95, Cd = 12.5, dec = Math.exp(-dt * 2.3), decN = Math.exp(-dt * 3.4), fk = 1 - Math.exp(-dt * 3);
    const { h, v, tgt, heat, fuel, fuelT, kind, group, sw, cur, pend, st, heatTex } = this;
    for (let i = 0; i < this.N; i++) {
      if (pend[i] !== cur[i] && sw[i] <= t) this.apply(i);
      const nv = v[i] + ((tgt[i] - h[i]) * K - v[i] * Cd) * dt;
      v[i] = nv; h[i] += nv * dt;
      fuel[i] += (fuelT[i] - fuel[i]) * fk;
      let q = heat[i];
      q = q > 0 ? q * dec : q * decN;
      if (q > -1e-3 && q < 1e-3) q = 0;
      heat[i] = q;
      const o = i * 4;
      st[o] = h[i]; st[o + 1] = q; st[o + 2] = fuel[i]; st[o + 3] = kind[i] + 8 * (group[i] + 1);
      const ht = (q > 0 ? q * 0.85 : 0) + fuel[i] * 0.2;
      heatTex[i] = ht >= 1 ? 255 : (ht * 255) | 0;
    }
  }
  settle() { for (let i = 0; i < this.N; i++) { if (this.pend[i] !== this.cur[i]) this.apply(i); this.h[i] = this.tgt[i]; this.v[i] = 0; this.fuel[i] = this.fuelT[i]; } this.update(0); }
}

/* ---------- pattern builders ---------- */
class Pat {
  constructor(F) {
    this.F = F; const N = F.N;
    this.h = new Float32Array(N); this.f = new Float32Array(N); this.k = new Uint8Array(N); this.g = new Int8Array(N).fill(-1);
    this.anchors = []; this.meta = {};
    for (let i = 0; i < N; i++) {
      const x = F.x[i], z = F.z[i];
      this.h[i] = (fbm(x * 0.12 + 3.1, z * 0.12 - 1.7) - 0.5) * 0.12 + (hash2(i, 77) - 0.5) * 0.035;
    }
  }
  set(i, h, f, k, g) { this.h[i] = h; this.f[i] = f; this.k[i] = k; if (g !== undefined) this.g[i] = g; }
  disc(cx, cz, rad, fn) { this.F.each(cx - rad, cz - rad, cx + rad, cz + rad, (i, x, z) => { const d = Math.hypot(x - cx, z - cz); if (d <= rad) fn(i, d, x, z); }); }
  // polyline in world coords; returns pins ordered by arc length
  line(pts, w, fn) {
    const best = new Map();
    let s0 = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const L = Math.hypot(bx - ax, bz - az) || 1e-6;
      this.F.each(Math.min(ax, bx) - w, Math.min(az, bz) - w, Math.max(ax, bx) + w, Math.max(az, bz) + w, (i, x, z) => {
        let tt = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L);
        tt = clamp(tt, 0, 1);
        const d = Math.hypot(ax + (bx - ax) * tt - x, az + (bz - az) * tt - z);
        if (d > w) return;
        const prev = best.get(i);
        if (!prev || d < prev.d) best.set(i, { i, d, s: s0 + tt * L });
      });
      s0 += L;
    }
    const out = Array.from(best.values()).sort((a, b) => a.s - b.s);
    out.forEach((o) => fn && fn(o.i, o.d, o.s));
    out.len = s0;
    return out;
  }
  anchor(key, x, y, z, cls) { this.anchors.push({ key, p: [x, y, z], cls: cls || '' }); }
  finish() {
    const F = this.F;
    for (let i = 0; i < F.N; i++) {
      const e = F.edge[i];
      if (e > 0.76) {
        const k = smooth(clamp((e - 0.76) / 0.24, 0, 1));
        this.h[i] = lerp(this.h[i], -6.4, k);
        this.f[i] *= 1 - clamp(k * 1.8, 0, 1);
      }
    }
    return this;
  }
}

function patEmpty(F) {
  const P = new Pat(F);
  for (let i = 0; i < F.N; i++) P.h[i] = -0.9 + P.h[i];
  return P.finish();
}

function textMask(lines, F) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const px = 180, font = NAME_FONT.replace('{px}', px);
  ctx.font = font;
  const cap = ctx.measureText('H').actualBoundingBoxAscent || px * 0.62;
  const track = cap * 0.12;
  const widthOf = (s) => Array.from(s).reduce((a, ch) => a + ctx.measureText(ch).width + track, -track);
  const ws = lines.map(widthOf), maxW = Math.max(...ws);
  const gap = cap * 0.5, totalH = lines.length * cap + (lines.length - 1) * gap, pad = 6;
  cv.width = Math.ceil(maxW + pad * 2); cv.height = Math.ceil(totalH + pad * 2);
  ctx.font = font; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
  lines.forEach((l, k) => {
    let x = pad + (maxW - ws[k]) / 2;
    const y = pad + k * (cap + gap) + cap;
    for (const ch of l) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + track; }
  });
  const img = ctx.getImageData(0, 0, cv.width, cv.height).data;
  const frac = F.layout === 'narrow' ? 0.86 : 0.8;
  let scale = (F.W * frac) / maxW;
  scale = Math.min(scale, (F.D * 0.42) / totalH);
  const x0 = -cv.width * scale / 2, z0 = -cv.height * scale / 2;
  const at = (x, z) => {
    const u = ((x - x0) / scale) | 0, v = ((z - z0) / scale) | 0;
    if (u < 0 || v < 0 || u >= cv.width || v >= cv.height) return 0;
    return img[(v * cv.width + u) * 4 + 3] / 255;
  };
  const r = F.s * 0.55, offs = [[0, 0]];
  for (let k = 0; k < 6; k++) offs.push([Math.cos(k * Math.PI / 3) * r, Math.sin(k * Math.PI / 3) * r]);
  return {
    cover(x, z) { let c = 0; for (const [a, b] of offs) c += at(x + a, z + b); return c / offs.length; },
    w: maxW * scale, h: totalH * scale, cap: cap * scale,
  };
}

function patName(F) {
  const P = new Pat(F);
  const m = textMask(NAME_LINES[F.layout], F);
  const hw = m.w / 2 + 2, hh = m.h / 2 + 2;
  F.each(-hw, -hh, hw, hh, (i, x, z) => {
    const c = m.cover(x, z);
    if (c > 0.45) P.set(i, 1.15 + (fbm(x * 0.3, z * 0.3) - 0.5) * 0.3, 1, K_FUEL);
    else if (c > 0.12) P.set(i, 0.32, 0.08, K_BASE);
  });
  // ruler under the name
  const zr = m.h / 2 + 2.6, x0 = -m.w / 2, x1 = m.w / 2;
  const ticks = P.line([[x0, zr], [x1, zr]], F.s * 0.55, (i, d, s) => {
    const major = Math.abs(((s / F.dx) % 8) - 0) < 0.6;
    P.set(i, major ? 0.42 : 0.16, major ? 0.55 : 0.12, K_FUEL);
  });
  P.meta.fuel = [];
  for (let i = 0; i < F.N; i++) if (P.k[i] === K_FUEL && P.f[i] > 0.9) P.meta.fuel.push(i);
  P.meta.ruler = ticks.map((o) => o.i);
  P.meta.box = [m.w, m.h];
  return P.finish();
}

function patCore(F) {
  const P = new Pat(F);
  const Rp = 6.2;
  P.meta.targets = [];
  F.each(-40, -40, 40, 40, (i, x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    if (r < Rp) { P.set(i, -4.8, 0, K_BASE); return; }
    if (r < Rp + 0.85) { P.set(i, 0.85, 0.15, K_ABS); return; }
    if (r < Rp + 1.9) { P.set(i, 0.55, 1, K_FUEL); return; }
    if (r < 30) {
      const q = r - (Rp + 1.9), ridge = Math.cos(q * 0.95), fall = Math.exp(-q / 13);
      P.h[i] = 0.14 + 0.2 * ridge * fall + P.h[i] * 0.5;
      if (ridge > 0.88) { P.f[i] = 0.32 * fall; P.k[i] = K_FUEL; }
    }
    for (let k = 0; k < 6; k++) {
      const ak = k * Math.PI / 3 + Math.PI / 6;
      const along = r * Math.cos(a - ak), across = Math.abs(r * Math.sin(a - ak));
      if (along > Rp + 1.9 && along < 36 && across < Math.max(0.7, F.s * 1.2)) {
        P.set(i, 0.42, 0.85, K_FUEL);
        P.meta.targets.push(i);
      }
    }
  });
  const [ax, az] = [Math.cos(-Math.PI / 6) * 19, Math.sin(-Math.PI / 6) * 19];
  P.anchor('core', 0, 7.6, 0);
  P.anchor('chan', ax, 0.7, az);
  P.anchor('ring', Math.cos(3.6) * (Rp + 0.4), 1.1, Math.sin(3.6) * (Rp + 0.4), 'left');
  return P.finish();
}

function patChain(F) {
  const P = new Pat(F);
  const zc = (u) => 5 * Math.sin(u * 0.09);
  const N = [-36, -18, 0, 18, 36].map((u) => F.map(u, zc(u)));
  const sub = F.map(-9, zc(-9) + 10.5);
  const w = Math.max(0.6, F.s * 1.1);
  const curve = (ua, ub, off = 0) => {
    const out = [];
    for (let k = 0; k <= 12; k++) { const u = lerp(ua, ub, k / 12); out.push(F.map(u, zc(u) + off)); }
    return out;
  };
  const path = (pts) => P.line(pts, w, (i) => P.set(i, 0.6, 0.85, K_FUEL));
  const segs = [path(curve(-36, -18)), path(curve(-18, 0)), path(curve(0, 18)), path(curve(18, 36))];
  const bra = path([N[1], F.map(-13, zc(-13) + 9), sub, F.map(-5, zc(-5) + 9), N[2]]);
  const nodes = N.map(([x, z], k) => {
    const list = [];
    P.disc(x, z, 2.35, (i) => { P.set(i, 1.25, 1, K_NODE); list.push(i); });
    return list;
  });
  const subNode = [];
  P.disc(sub[0], sub[1], 1.6, (i) => { P.set(i, 1.0, 1, K_NODE); subNode.push(i); });
  // approval gate (absorbers around node 3)
  const gate = [];
  P.disc(N[3][0], N[3][1], 3.35, (i, d) => { if (d > 2.5) { P.set(i, 0.95, 0.1, K_ABS); gate.push(i); } });
  // clock ticks around the trigger
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6, x = N[0][0] + Math.cos(a) * 3.6, z = N[0][1] + Math.sin(a) * 3.6;
    P.disc(x, z, F.s * 0.9, (i) => P.set(i, k % 3 === 0 ? 0.8 : 0.45, 0.8, K_FUEL));
  }
  ['trig', 's1', 's2', 's3', 's4'].forEach((key, k) => P.anchor(key, N[k][0], 1.6, N[k][1], k === 4 && F.layout === 'wide' ? 'left' : ''));
  P.anchor('s1b', sub[0], 1.3, sub[1]);
  P.meta = { segs, bra, nodes, subNode, gate };
  return P.finish();
}

function patTree(F) {
  const P = new Pat(F);
  const w = Math.max(0.55, F.s * 1.05);
  const pt = (u, v) => F.map(u, v);
  const R0 = pt(-34, 0), J = pt(-24, 0);
  const H = [pt(-7, -13.5), pt(-6, -0.5), pt(-6, 12)];
  const X = [pt(7, -16), pt(9, -3)];
  const V = pt(13, 9.5), E = pt(31, 2);
  const edge = (pts) => P.line(pts, w, (i) => P.set(i, 0.6, 0.85, K_FUEL));
  const trunk = edge([R0, pt(-29, 0.6), J]);
  const br = [
    edge([J, pt(-19, -6), pt(-13, -11.5), H[0]]),
    edge([J, pt(-17, -0.8), pt(-11, -0.2), H[1]]),
    edge([J, pt(-19, 5), pt(-12, 10), H[2]]),
  ];
  const prune = [edge([H[0], pt(0, -15.5), X[0]]), edge([H[1], pt(3, -1.5), X[1]])];
  const win = edge([H[2], pt(3, 11.5), V]);
  const fin = edge([V, pt(21, 6.5), E]);
  const twigs = [
    edge([H[0], pt(-2, -20), pt(1, -21.5)]), edge([H[1], pt(-1, 4.5), pt(2, 5.5)]),
    edge([H[2], pt(-2, 17.5), pt(1, 19)]), edge([V, pt(17, 15), pt(20, 16.5)]),
  ];
  const disc = (c, r, h, k) => { const l = []; P.disc(c[0], c[1], r, (i) => { P.set(i, h, k === K_ABS ? 0.1 : 1, k); l.push(i); }); return l; };
  const nGoal = disc(R0, 2.4, 1.3, K_NODE);
  const nH = H.map((c) => disc(c, 1.8, 1.1, K_NODE));
  const nX = X.map((c) => disc(c, 1.9, 1.55, K_ABS));
  const nV = disc(V, 1.8, 1.15, K_NODE);
  P.disc(V[0], V[1], 2.7, (i, d) => { if (d > 2.05) P.set(i, 0.9, 0.1, K_ABS); });
  const nE = disc(E, 3.2, 1.65, K_NODE);
  twigs.forEach((tw) => { const last = tw[tw.length - 1]; if (last) P.disc(P.F.x[last.i], P.F.z[last.i], 1.0, (i) => P.set(i, 0.85, 1, K_NODE)); });
  const L = F.layout === 'wide';
  P.anchor('goal', R0[0], 1.5, R0[1]);
  P.anchor('h1', H[0][0], 1.3, H[0][1]); P.anchor('h2', H[1][0], 1.3, H[1][1]); P.anchor('h3', H[2][0], 1.3, H[2][1]);
  P.anchor('x1', X[0][0], 1.7, X[0][1], 'cold'); P.anchor('x2', X[1][0], 1.7, X[1][1], 'cold');
  P.anchor('ver', V[0], 1.3, V[1]); P.anchor('end', E[0], 1.8, E[1], L ? 'left' : '');
  P.meta = { trunk, br, prune, win, fin, twigs, nGoal, nH, nX, nV, nE };
  return P.finish();
}

function patArray(F, count) {
  const P = new Pat(F);
  const L = F.layout === 'wide', centers = [];
  // honeycomb rows: alternate long and short rows so towers interlock
  const pattern = L ? [5, 4] : [4, 3], rowsN = [];
  for (let left = count, k = 0; left > 0; k++) { const n = Math.min(left, pattern[k % 2]); rowsN.push(n); left -= n; }
  const sx = L ? 9.4 : 8.8, sz = L ? 8.2 : 7.8;
  rowsN.forEach((n, r) => {
    for (let c = 0; c < n; c++) centers.push([(c - (n - 1) / 2) * sx, (r - (rowsN.length - 1) / 2) * sz]);
  });
  const xs = centers.map((c) => c[0]), zs = centers.map((c) => c[1]);
  const bx0 = Math.min(...xs) - 5, bx1 = Math.max(...xs) + 5, bz0 = Math.min(...zs) - 5, bz1 = Math.max(...zs) + 5;
  for (let i = 0; i < F.N; i++) {
    const x = F.x[i], z = F.z[i];
    const inside = x > bx0 && x < bx1 && z > bz0 && z < bz1;
    P.h[i] = inside ? 0.1 + P.h[i] * 0.4 : -0.45 + P.h[i];
  }
  P.line([[bx0, bz0], [bx1, bz0], [bx1, bz1], [bx0, bz1], [bx0, bz0]], Math.max(0.5, F.s), (i) => P.set(i, 0.28, 0.4, K_FUEL));
  const towers = centers.map(([cx, cz], g) => {
    const top = 2.1 + hash2(g, 9) * 1.7, list = [];
    P.disc(cx, cz, 3.3, (i, d) => {
      if (d < 2.55) { P.set(i, top + (hash2(i, 3) - 0.5) * 0.08, 0.85, K_NODE, g); list.push(i); }
      else P.set(i, 0.45, 0.22, K_FUEL, g);
    });
    P.anchor('tw' + g, cx, top + 0.35, cz, 'tower');
    return { list, top, c: [cx, cz] };
  });
  P.meta = { towers };
  return P.finish();
}

const LOG_NODES = { gogo: [10, 200], spray: [15, 238], neutron: [10, 322], malefic: [15, 292], h1: [20, 146], h2: [20, 108], h3: [15, 62], rep: [20, 16] };
function patSignal(F) {
  const P = new Pat(F);
  const rings = [];
  for (const r of [5, 10, 15, 20]) {
    const list = [];
    P.disc(0, 0, r + 0.6, (i, d) => { if (d > r - 0.35) { P.set(i, 0.3, 0.32, K_FUEL); list.push(i); } });
    rings.push(list);
  }
  const center = [];
  P.disc(0, 0, 2.7, (i) => { P.set(i, 1.3, 1, K_NODE); center.push(i); });
  const nodes = {};
  Object.entries(LOG_NODES).forEach(([key, [r, deg]]) => {
    const a = deg * Math.PI / 180, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const abs = key === 'h1' || key === 'h2';
    P.line([[Math.cos(a) * 2.8, Math.sin(a) * 2.8], [x, z]], Math.max(0.42, F.s * 0.8), (i) => { if (P.k[i] === K_BASE) P.set(i, 0.16, 0.18, K_FUEL); });
    const list = [];
    P.disc(x, z, 1.6, (i) => { P.set(i, abs ? 1.3 : 1.0, abs ? 0.1 : 1, abs ? K_ABS : K_NODE); list.push(i); });
    nodes[key] = { list, p: [x, z] };
    const label = key === 'rep' ? 'rep' : key;
    P.anchor('lg_' + label, x, abs ? 1.5 : 1.2, z, (abs ? 'cold ' : '') + (x < -1 || (key === 'rep' && F.layout === 'wide') ? 'left' : ''));
  });
  nodes.loop = { list: center, p: [0, 0] };
  P.anchor('lg_loop', 0, 1.5, 0);
  const sweep = [];
  rings.forEach((l) => l.forEach((i) => sweep.push([i, Math.atan2(F.z[i], F.x[i])])));
  sweep.sort((a, b) => a[1] - b[1]);
  P.meta = { rings, center, nodes, sweep };
  return P.finish();
}

function patIslands(F) {
  const P = new Pat(F);
  const coords = [[-25, 2, 6.2], [0, -3, 6.4], [25, 2, 6.2], [-14, 11, 5.2], [14, 11, 5.2]];
  const isl = coords.map(([u, v, rad], k) => {
    const [x, z] = F.map(u, v);
    const list = [];
    P.disc(x, z, rad, (i, d) => {
      const step = Math.floor(d / 1.35);
      P.set(i, 1.9 - step * 0.32, step === 0 ? 1 : 0.42, step === 0 ? K_NODE : K_SCAF);
      list.push(i);
    });
    P.anchor('ex' + k, x, 2.4, z, 'island' + ((k === 2 || k === 4) && F.layout === 'wide' ? ' left' : ''));
    return { list, c: [x, z] };
  });
  P.meta = { isl };
  return P.finish();
}

/* ---------- reactor core shell (Goldberg polyhedron) ---------- */
const v3 = {
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
};
function goldberg(n) {
  const g = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(v3.norm);
  const Fc = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const verts = [], keys = new Map(), faces = [];
  const vid = (p) => {
    const q = v3.norm(p), k = q.map((x) => Math.round(x * 1e4)).join(',');
    let id = keys.get(k);
    if (id === undefined) { id = verts.length; verts.push(q); keys.set(k, id); }
    return id;
  };
  for (const [a, b, c] of Fc) {
    const A = V[a], B = V[b], C = V[c];
    const P = (i, j) => vid([0, 1, 2].map((d) => A[d] + (B[d] - A[d]) * i / n + (C[d] - A[d]) * j / n));
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      faces.push([P(i, j), P(i + 1, j), P(i, j + 1)]);
      if (i + j < n - 1) faces.push([P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
    }
  }
  const inc = verts.map(() => []), adj = verts.map(() => new Set());
  faces.forEach((f, fi) => {
    f.forEach((v) => inc[v].push(fi));
    adj[f[0]].add(f[1]).add(f[2]); adj[f[1]].add(f[0]).add(f[2]); adj[f[2]].add(f[0]).add(f[1]);
  });
  const cent = faces.map((f) => v3.norm(v3.add(v3.add(verts[f[0]], verts[f[1]]), verts[f[2]])));
  return verts.map((c, vi) => {
    const up = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = v3.norm(v3.cross(up, c)), w = v3.cross(c, u);
    const pts = inc[vi].map((fi) => cent[fi]).sort((p, q) => Math.atan2(v3.dot(p, w), v3.dot(p, u)) - Math.atan2(v3.dot(q, w), v3.dot(q, u)));
    return { c, pts, nb: Array.from(adj[vi]) };
  });
}

class Shell {
  constructor(tiles) {
    this.tiles = tiles; const n = tiles.length;
    this.n = n;
    this.off = new Float32Array(n); this.v = new Float32Array(n); this.heat = new Float32Array(n); this.refr = new Float32Array(n);
    this.data = new Float32Array(256 * 4);
    this.heap = new Heap(4096);
    this.open = 0; this.t = 0;
  }
  fire(i, e) {
    if (this.t < this.refr[i]) return;
    this.refr[i] = this.t + 0.8;
    this.heat[i] = Math.min(2, this.heat[i] + e);
    this.v[i] += 0.9 * e;
    const ne = e * 0.82;
    if (ne < 0.25) return;
    for (const j of this.tiles[i].nb) if (rnd() < 0.42) this.heap.push(this.t + 0.05 + rnd() * 0.05, j, ne, 0, 0);
  }
  kick(e = 1) { this.fire((rnd() * this.n) | 0, e); }
  update(dt) {
    this.t += dt;
    const H = this.heap;
    while (H.n > 0 && H.t[0] <= this.t) { H.pop(); this.fire(H.oi, H.oe); }
    const dec = Math.exp(-dt * 2.6);
    for (let i = 0; i < this.n; i++) {
      const tg = this.open * (0.24 + 0.1 * Math.sin(i * 1.7)) + this.heat[i] * 0.07;
      this.v[i] += ((tg - this.off[i]) * 70 - this.v[i] * 11) * dt;
      this.off[i] += this.v[i] * dt;
      this.heat[i] *= dec;
      this.data[i * 4] = this.off[i]; this.data[i * 4 + 1] = this.heat[i];
    }
  }
}

/* ==========================================================================
   4. Shaders
   ========================================================================== */
const GLSL_HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const GLSL_COMMON = `
uniform float uTime;
uniform vec3 uCam;
uniform vec2 uFog;
uniform float uOut;
uniform float uKey;
uniform vec3 uCoreP;
uniform float uCoreI;
vec3 heatRamp(float h) {
  h = max(h, 0.0);
  vec3 c = vec3(1.0, 0.045, 0.02) * smoothstep(0.0, 0.45, h) * 2.2;
  c += vec3(1.6, 0.42, 0.1) * smoothstep(0.35, 1.0, h) * 2.0;
  c += vec3(2.2, 1.5, 1.05) * smoothstep(0.95, 1.8, h) * 2.4;
  return c;
}
vec3 fogCol(vec3 rd) {
  float hz = exp(-abs(rd.y + 0.06) * 7.0);
  return vec3(0.034, 0.006, 0.005) * hz + vec3(0.0022, 0.0018, 0.0018);
}
vec3 env(vec3 R, float rough) {
  float w = 0.05 + rough * 0.25;
  vec3 S = normalize(vec3(-0.42, 0.74, -0.52));
  vec3 e = vec3(0.9, 0.86, 0.84) * smoothstep(1.0 - w * 1.7, 1.0 - w * 0.25, dot(R, S)) * 0.34;
  vec3 S2 = normalize(vec3(0.62, 0.34, -0.7));
  e += vec3(1.0, 0.08, 0.04) * smoothstep(1.0 - w * 2.6, 1.0 - w * 0.4, dot(R, S2)) * 0.22;
  e += vec3(0.8, 0.03, 0.02) * exp(-abs(R.y - 0.04) * 16.0) * 0.16;
  e += vec3(0.012, 0.01, 0.011) * smoothstep(-0.2, 1.0, R.y);
  return e;
}
float ggx(vec3 N, vec3 V, vec3 L, float rough) {
  vec3 H = L + V;
  float hl2 = dot(H, H);
  H = hl2 > 1e-8 ? H * inversesqrt(hl2) : N;
  float NH = clamp(dot(N, H), 0.0, 1.0), NV = clamp(dot(N, V), 1e-3, 1.0), NL = clamp(dot(N, L), 0.0, 1.0);
  float a = rough * rough, a2 = a * a;
  float d = NH * NH * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159 * d * d + 1e-6);
  float k = (rough + 1.0); k = k * k / 8.0;
  float G = NV / (NV * (1.0 - k) + k) * NL / (NL * (1.0 - k) + k);
  float vh = clamp(1.0 - dot(V, H), 0.0, 1.0);
  float vh2 = vh * vh;
  float F = 0.04 + 0.96 * vh2 * vh2 * vh;
  return D * G * F / (4.0 * NV * NL + 1e-4) * NL;
}
vec3 shade(vec3 P, vec3 N, vec3 V, vec3 base, float rough, float envK) {
  vec3 L = normalize(vec3(-0.45, 0.8, -0.3));
  float NL = max(dot(N, L), 0.0);
  vec3 col = (base / 3.14159 * NL + ggx(N, V, L, rough)) * vec3(0.85, 0.85, 0.92) * uKey;
  vec3 Lc = uCoreP - P; float d2 = max(dot(Lc, Lc), 1e-4); Lc *= inversesqrt(d2);
  float NLc = max(dot(N, Lc), 0.0);
  col += (base / 3.14159 * NLc + ggx(N, V, Lc, rough)) * vec3(2.6, 0.45, 0.16) * uCoreI * 40.0 / (d2 + 4.0);
  float nv = clamp(1.0 - dot(N, V), 0.0, 1.0);
  float nv2 = nv * nv;
  float fr = 0.04 + 0.96 * nv2 * nv2 * nv;
  col += env(reflect(-V, N), rough) * fr * envK;
  return col;
}
float fogF(vec3 P) {
  return clamp(1.0 - exp(-max(length(P - uCam) - uFog.x, 0.0) * uFog.y), 0.0, 1.0);
}
vec3 fogged(vec3 c, vec3 P) {
  vec3 dp = P - uCam;
  vec3 d = dp * inversesqrt(max(dot(dp, dp), 1e-6));
  return mix(c, fogCol(d), fogF(P));
}
`;

const SH = {};
SH.pinsV = GLSL_HEAD + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in float aPart;
uniform mat4 uVP;
uniform sampler2D uState;
uniform ivec2 uGrid;
uniform vec2 uStep;
uniform float uRad;
uniform float uBottom;
uniform vec4 uCursor;
uniform float uHover;
centroid out vec3 vW; out vec3 vN; centroid out vec2 vL; centroid out float vPart; out vec4 vSt; out float vSeed; out vec2 vUV; out float vHov;
float hash(float n) { return fract(sin(n) * 43758.5453123); }
void main() {
  int id = gl_InstanceID;
  ivec2 cr = ivec2(id % uGrid.x, id / uGrid.x);
  vec4 st = texelFetch(uState, cr, 0);
  float kind = mod(st.a, 8.0);
  float group = floor(st.a / 8.0 + 0.01) - 1.0;
  vec2 c = vec2((float(cr.x) - float(uGrid.x - 1) * 0.5 + (float(cr.y & 1) - 0.5) * 0.5) * uStep.x,
                (float(cr.y) - float(uGrid.y - 1) * 0.5) * uStep.y);
  float h = st.r;
  float dc = length(c - uCursor.xz);
  float lift = uCursor.w * exp(-dc * dc * 0.09);
  float hov = (group >= 0.0 && abs(group - uHover) < 0.5) ? 1.0 : 0.0;
  h += lift * 0.5 + hov * 0.7;
  float y = aPart > 2.5 ? uBottom : h + aPos.y * uRad;
  vec3 w = vec3(c.x + aPos.x * uRad, y, c.y + aPos.z * uRad);
  vW = w; vN = aNor; vL = aPos.xz; vPart = aPart;
  vSt = vec4(h, st.g, st.b, kind);
  vSeed = hash(float(id) * 1.731 + 0.37);
  vUV = (vec2(cr) + 0.5) / vec2(uGrid);
  vHov = hov + lift * 0.35;
  gl_Position = uVP * vec4(w, 1.0);
}`;
SH.pinsF = GLSL_HEAD + GLSL_COMMON + `
centroid in vec3 vW; in vec3 vN; centroid in vec2 vL; centroid in float vPart; in vec4 vSt; in float vSeed; in vec2 vUV; in float vHov;
uniform sampler2D uHeat;
out vec4 o;
float hexD(vec2 p) { p = abs(p); return max(p.x, 0.5 * p.x + 0.8660254 * p.y) / 0.8660254; }
void main() {
  float heat = vSt.g, fuel = vSt.b, kind = vSt.a;
  bool top = vPart < 0.5, bevel = vPart > 0.5 && vPart < 1.5, side = vPart > 1.5;
  vec3 N = normalize(vN);
  if (top) {
    vec2 tl = (vec2(vSeed, fract(vSeed * 7.13)) - 0.5) * 0.08;
    N = normalize(vec3(tl.x, 1.0, tl.y));
  }
  vec3 V = normalize(uCam - vW);
  bool absb = abs(kind - 2.0) < 0.5;
  vec3 base = absb ? vec3(0.42, 0.405, 0.39) : vec3(0.022, 0.019, 0.019);
  float rough = absb ? 0.42 : (top ? 0.3 : (bevel ? 0.22 : 0.55));
  vec3 col = shade(vW, N, V, base, rough, side ? 0.1 : 1.0);
  float depth = max(vSt.r - vW.y, 0.0);
  float hb = textureLod(uHeat, vUV, 2.6).r * 0.65 + textureLod(uHeat, vUV, 1.2).r * 0.35;
  col += vec3(1.0, 0.1, 0.04) * hb * (side ? 0.7 : 0.16) * (absb ? 3.0 : 1.0);
  if (side) col *= exp(-depth * 1.7) * 0.92 + 0.015;
  float hp = max(heat, 0.0);
  vec3 em = vec3(0.0);
  float flick = 0.86 + 0.14 * sin(uTime * 2.7 + vSeed * 40.0);
  vec3 red = vec3(1.0, 0.055, 0.025);
  if (top) {
    float hd = hexD(vL);
    float ring = smoothstep(0.07, 0.0, abs(hd - 0.6));
    float core = 1.0 - smoothstep(0.0, 0.55, hd);
    em += red * fuel * (ring * 1.2 + 0.42 + core * 0.32) * flick;
    em += heatRamp(hp) * (0.5 + 0.5 * core + ring * 0.6);
    if (kind > 2.5 && kind < 3.5) em += red * fuel * smoothstep(0.2, 0.0, abs(hd - 0.32)) * 1.2;
  } else if (bevel) {
    em += red * fuel * 1.1 * flick + heatRamp(hp) * 0.85;
  } else {
    float g = exp(-depth * 2.2);
    em += (red * fuel * 0.4 + heatRamp(hp) * 0.95) * g;
  }
  if (heat < 0.0) em += vec3(1.7, 1.6, 1.55) * (-heat) * (top ? 1.0 : 0.6) * (side ? exp(-depth * 2.0) : 1.0);
  if (kind > 3.5) em *= 0.55 + 0.45 * step(0.45, fract(uTime * 0.9 + vSeed * 3.0));
  em += red * vHov * (top ? 0.9 : 0.5);
  col += em;
  o = vec4(fogged(col, vW) * uOut, 1.0);
}`;

SH.shellV = GLSL_HEAD + `
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec4 aTile;
layout(location = 3) in vec2 aPart;
uniform mat4 uVP;
uniform mat4 uModel;
uniform sampler2D uTiles;
centroid out vec3 vW; out vec3 vN; centroid out vec2 vPart; out float vHeat;
void main() {
  vec4 td = texelFetch(uTiles, ivec2(int(aTile.w + 0.5), 0), 0);
  vec3 p = aPos + aTile.xyz * td.r;
  vec4 w = uModel * vec4(p, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(uModel) * aNor);
  vPart = aPart; vHeat = td.g;
  gl_Position = uVP * w;
}`;
SH.shellF = GLSL_HEAD + GLSL_COMMON + `
centroid in vec3 vW; in vec3 vN; centroid in vec2 vPart; in float vHeat;
out vec4 o;
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vW);
  float part = vPart.x, e = clamp(vPart.y, 0.0, 1.0);
  vec3 base = vec3(0.024, 0.021, 0.021);
  vec3 col = shade(vW, N, V, base, part < 0.5 ? 0.26 : 0.38, part > 1.5 ? 0.3 : 1.0);
  vec3 red = vec3(1.0, 0.06, 0.025);
  if (part > 1.5) {
    col *= 0.35;
    col += vec3(2.8, 0.42, 0.12) * uCoreI * pow(max(e, 1e-4), 1.6) * 1.6 + heatRamp(vHeat) * 0.6;
  } else if (part < 0.5) {
    float ring = smoothstep(0.09, 0.0, abs(e - 0.74));
    col += red * ring * (0.22 + vHeat * 2.2) * (0.6 + uCoreI * 0.4) + heatRamp(vHeat) * (1.0 - e) * 0.55;
  } else {
    col += red * (0.16 + vHeat * 1.2) * (0.5 + uCoreI * 0.5);
  }
  o = vec4(fogged(col, vW) * uOut, 1.0);
}`;

SH.plasmaV = GLSL_HEAD + `
layout(location = 0) in vec3 aPos;
uniform mat4 uVP;
uniform mat4 uModel;
out vec3 vO; out vec3 vW; out vec3 vN;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vO = aPos; vW = w.xyz; vN = normalize(mat3(uModel) * aPos);
  gl_Position = uVP * w;
}`;
SH.plasmaF = GLSL_HEAD + GLSL_COMMON + `
in vec3 vO; in vec3 vW; in vec3 vN;
out vec4 o;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 p = normalize(vO);
  float t = uTime * 0.35;
  float n = n3(p * 3.0 + vec3(0.0, t, t * 0.6)) * 0.55 + n3(p * 6.5 - vec3(t * 1.3, 0.0, t)) * 0.3 + n3(p * 13.0 + t * 2.0) * 0.15;
  vec3 N = normalize(vN), V = normalize(uCam - vW);
  float nv = clamp(1.0 - dot(N, V), 0.0, 1.0);
  float fr = nv * nv;
  vec3 c = mix(vec3(1.4, 0.06, 0.02), vec3(3.6, 0.9, 0.22), smoothstep(0.42, 0.72, n));
  float sn = smoothstep(0.62, 0.9, n);
  c += vec3(5.0, 2.6, 1.4) * (sn * sn);
  c *= 0.55 + fr * 1.3;
  o = vec4(c * uCoreI * uOut, 1.0);
}`;

SH.ringV = GLSL_HEAD + `
layout(location = 0) in vec2 aA;
uniform mat4 uVP;
uniform mat4 uModel;
uniform vec2 uRad;
out vec2 vA; out vec3 vW;
void main() {
  float r = uRad.x + aA.y * uRad.y;
  vec4 w = uModel * vec4(cos(aA.x) * r, 0.0, sin(aA.x) * r, 1.0);
  vW = w.xyz; vA = aA;
  gl_Position = uVP * w;
}`;
SH.ringF = GLSL_HEAD + GLSL_COMMON + `
in vec2 vA; in vec3 vW;
uniform float uRingI;
uniform float uSeed;
out vec4 o;
void main() {
  float a = vA.x / 6.28318, r = vA.y;
  float ticks = step(0.7, fract(a * 144.0)) * step(0.35, r) * step(r, 0.8);
  float edge = smoothstep(0.2, 0.0, abs(r - 0.1)) + smoothstep(0.18, 0.0, abs(r - 0.94)) * 0.55;
  float arcs = step(0.1, fract(a * 3.0 + uTime * 0.03 + uSeed));
  float scan = pow(clamp(fract(a - uTime * 0.12 + uSeed), 1e-4, 1.0), 22.0) * 4.0;
  vec3 c = vec3(1.6, 0.1, 0.04) * (edge * 0.7 + ticks * 0.5 + scan * (edge + ticks)) * arcs;
  o = vec4(c * (1.0 - fogF(vW)) * uRingI * uOut, 1.0);
}`;

SH.partV = GLSL_HEAD + `
layout(location = 0) in vec3 aO;
layout(location = 1) in vec3 aV;
layout(location = 2) in vec4 aM;
layout(location = 3) in float aSeed;
uniform mat4 uVP;
uniform float uTime;
uniform float uPx;
uniform float uOut;
out vec3 vC;
vec3 heatRamp(float h) {
  h = max(h, 0.0);
  vec3 c = vec3(1.0, 0.045, 0.02) * smoothstep(0.0, 0.45, h) * 2.2;
  c += vec3(1.6, 0.42, 0.1) * smoothstep(0.35, 1.0, h) * 2.0;
  c += vec3(2.2, 1.5, 1.05) * smoothstep(0.95, 1.8, h) * 2.4;
  return c;
}
void main() {
  float age = uTime - aM.x, life = aM.y;
  if (age < 0.0 || age > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vC = vec3(0.0); return; }
  float k = age / life, kind = aM.w, sz = aM.z;
  vec3 p; vec3 c;
  if (kind < 0.5) {
    p = aO + aV * age + vec3(sin(age * 2.1 + aSeed * 31.0), 0.0, cos(age * 1.7 + aSeed * 17.0)) * 0.9 * age + vec3(0.5, 0.42, -0.25) * age * age;
    c = heatRamp(1.3 - k * 1.15) * (1.0 - k);
    sz *= 1.0 - k * 0.6;
  } else if (kind < 1.5) {
    p = aO + aV * age + vec3(0.0, -4.5 * age * age, 0.0);
    c = heatRamp(1.7 - k * 1.3) * (1.0 - k) * 1.5;
    sz *= 1.0 - k * 0.8;
  } else {
    p = aO + aV * age + vec3(0.0, -3.0 * age * age, 0.0);
    c = vec3(3.4, 1.4, 1.0) * (0.5 + 0.5 * (1.0 - k)) * (kind > 2.5 ? 0.45 : 1.0);
  }
  vec4 clip = uVP * vec4(p, 1.0);
  gl_Position = clip;
  gl_PointSize = clamp(sz * uPx / max(clip.w, 0.1), 1.0, 48.0);
  vC = c * uOut;
}`;
SH.partF = GLSL_HEAD + `
in vec3 vC;
out vec4 o;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float a = exp(-dot(d, d) * 16.0);
  o = vec4(vC * a, 1.0);
}`;

SH.dustV = GLSL_HEAD + `
layout(location = 0) in vec4 aP;
uniform mat4 uVP;
uniform float uTime;
uniform float uPx;
uniform vec3 uBoxC;
uniform vec3 uBox;
uniform vec3 uCoreP;
uniform float uCoreI;
uniform float uDust;
uniform float uOut;
out vec3 vC;
void main() {
  vec3 q = fract(aP.xyz + vec3(uTime * 0.004, uTime * 0.0065 * (0.5 + aP.w), uTime * -0.003) + vec3(0.5));
  vec3 p = uBoxC + (q - 0.5) * uBox;
  vec4 clip = uVP * vec4(p, 1.0);
  float d = length(p - uCoreP);
  float tw = 0.6 + 0.4 * sin(uTime * (1.0 + aP.w * 2.0) + aP.w * 60.0);
  vC = (vec3(0.5, 0.12, 0.08) * 0.06 + vec3(2.0, 0.4, 0.15) * uCoreI * 2.0 / (1.0 + d * d * 0.05)) * tw * uDust * uOut;
  gl_Position = clip;
  gl_PointSize = clamp((0.05 + aP.w * 0.08) * uPx / max(clip.w, 0.1), 1.0, 6.0);
}`;

SH.quadV = GLSL_HEAD + `
out vec2 vUV;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUV = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
SH.bgF = GLSL_HEAD + GLSL_COMMON + `
in vec2 vUV;
uniform vec3 uCF; uniform vec3 uCR; uniform vec3 uCU;
uniform vec4 uTan;
out vec4 o;
void main() {
  vec2 n = vUV * 2.0 - 1.0 - uTan.zw;
  vec3 rd = normalize(uCF + uCR * n.x * uTan.x + uCU * n.y * uTan.y);
  o = vec4(fogCol(rd) * uOut, 1.0);
}`;
SH.downF = GLSL_HEAD + `
in vec2 vUV;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uFirst;
uniform float uThresh;
out vec4 o;
vec3 S(vec2 uv) {
  vec3 c = texture(uSrc, uv).rgb;
  if (any(isnan(c)) || any(isinf(c))) return vec3(0.0);
  return clamp(c, vec3(0.0), vec3(256.0));
}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec2 t = uTexel, uv = vUV;
  vec3 a = S(uv + t * vec2(-2, -2)), b = S(uv + t * vec2(0, -2)), c = S(uv + t * vec2(2, -2));
  vec3 d = S(uv + t * vec2(-2, 0)), e = S(uv), f = S(uv + t * vec2(2, 0));
  vec3 g = S(uv + t * vec2(-2, 2)), h = S(uv + t * vec2(0, 2)), i = S(uv + t * vec2(2, 2));
  vec3 j = S(uv + t * vec2(-1, -1)), k = S(uv + t * vec2(1, -1)), l = S(uv + t * vec2(-1, 1)), m = S(uv + t * vec2(1, 1));
  vec3 col;
  if (uFirst > 0.5) {
    vec3 g0 = (a + b + d + e) * 0.25, g1 = (b + c + e + f) * 0.25, g2 = (d + e + g + h) * 0.25, g3 = (e + f + h + i) * 0.25, g4 = (j + k + l + m) * 0.25;
    float w0 = 0.125 / (1.0 + lum(g0)), w1 = 0.125 / (1.0 + lum(g1)), w2 = 0.125 / (1.0 + lum(g2)), w3 = 0.125 / (1.0 + lum(g3)), w4 = 0.5 / (1.0 + lum(g4));
    col = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / max(w0 + w1 + w2 + w3 + w4, 1e-5);
    float br = max(col.r, max(col.g, col.b));
    float knee = uThresh * 0.6;
    float soft = clamp(br - uThresh + knee, 0.0, 2.0 * knee);
    soft = soft * soft / (4.0 * knee + 1e-4);
    col *= max(soft, br - uThresh) / max(br, 1e-4);
  } else {
    col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  o = vec4(col, 1.0);
}`;
SH.upF = GLSL_HEAD + `
in vec2 vUV;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uW;
out vec4 o;
vec3 S(vec2 uv) {
  vec3 c = texture(uSrc, uv).rgb;
  if (any(isnan(c)) || any(isinf(c))) return vec3(0.0);
  return clamp(c, vec3(0.0), vec3(256.0));
}
void main() {
  vec2 t = uTexel, uv = vUV;
  vec3 c = S(uv) * 4.0
    + (S(uv + vec2(-t.x, 0.0)) + S(uv + vec2(t.x, 0.0)) + S(uv + vec2(0.0, -t.y)) + S(uv + vec2(0.0, t.y))) * 2.0
    + S(uv + vec2(-t.x, -t.y)) + S(uv + vec2(t.x, -t.y)) + S(uv + vec2(-t.x, t.y)) + S(uv + vec2(t.x, t.y));
  o = vec4(c / 16.0 * uW, 1.0);
}`;
SH.compF = GLSL_HEAD + `
in vec2 vUV;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomI, uExpo, uTilt, uTiltY, uFlash, uCA, uGrain, uVig, uInv, uTime;
uniform vec4 uBlast;
uniform float uAspect;
out vec4 o;
vec3 safe(vec3 c) {
  if (any(isnan(c)) || any(isinf(c))) return vec3(0.0);
  return clamp(c, vec3(0.0), vec3(256.0));
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 uv = vUV, dc = uv - 0.5;
  // The legacy finale's expanding pulse, with a lens shockwave and a hot core.
  vec2 blastP = (uv - uBlast.xy) * vec2(uAspect, 1.0);
  float blastR = length(blastP), age = uBlast.z;
  float ring = 0.0;
  if (uBlast.w > 0.0 && age >= 0.0) {
    float wave = age * 0.48;
    float band = (blastR - wave) / 0.028;
    ring = exp(-band * band) * exp(-age * 0.8);
    uv -= blastP / max(blastR, 0.001) / vec2(uAspect, 1.0) * ring * 0.012;
  }
  float r2 = dot(dc, dc);
  float lod = uTilt > 0.0 ? smoothstep(0.14, 0.5, abs(uv.y - uTiltY)) * uTilt : 0.0;
  vec2 off = dc * uCA * (0.25 + r2 * 2.5) * 0.01;
  vec3 col = safe(vec3(textureLod(uScene, uv + off, lod).r, textureLod(uScene, uv, lod).g, textureLod(uScene, uv - off, lod).b)) * uInv;
  col += safe(texture(uBloom, uv).rgb) * uInv * uBloomI;
  if (uBlast.w > 0.0) {
    float charge = clamp((age + 0.8) / 0.8, 0.0, 1.0);
    float radius = age < 0.0 ? 0.006 + charge * 0.016 : 0.025 + 0.14 * (1.0 - exp(-age * 2.8));
    float fade = age < 0.0 ? charge : exp(-age * 0.8);
    float turbulence = sin(atan(blastP.y, blastP.x) * 11.0 + blastR * 90.0 - uTime * 3.0) * 0.06;
    float core = exp(-pow(blastR / max(radius, 0.001), 2.0) * (2.4 + turbulence));
    float glow = exp(-blastR / (radius * 2.6));
    col += (vec3(8.0, 3.2, 1.05) * core + vec3(1.4, 0.14, 0.025) * glow) * fade;
    col += vec3(2.2, 0.45, 0.1) * ring;
  }
  col += vec3(1.0, 0.32, 0.22) * uFlash;
  col = aces(col * uExpo);
  col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
  col *= mix(1.0, smoothstep(1.05, 0.22, r2 * 2.2), uVig);
  float n = fract(sin(dot(uv * vec2(1733.3, 977.7) + fract(uTime * 7.1) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += n * uGrain;
  o = vec4(col, 1.0);
}`;

/* ==========================================================================
   5. Renderer
   ========================================================================== */
function createRenderer(canvas, cfg) {
  const gl = canvas.getContext('webgl2', {
    antialias: false, alpha: false, depth: false, stencil: false,
    powerPreference: 'high-performance', preserveDrawingBuffer: DEBUG,
  });
  if (!gl) return null;
  let FLOAT = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  let OUT = FLOAT ? 1 : 0.25;
  let IFMT = FLOAT ? gl.RGBA16F : gl.RGBA8, TYPE = FLOAT ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  };
  const P = {
    pins: prog(SH.pinsV, SH.pinsF), shell: prog(SH.shellV, SH.shellF), plasma: prog(SH.plasmaV, SH.plasmaF),
    ring: prog(SH.ringV, SH.ringF), part: prog(SH.partV, SH.partF), dust: prog(SH.dustV, SH.partF),
    bg: prog(SH.quadV, SH.bgF), down: prog(SH.quadV, SH.downF), up: prog(SH.quadV, SH.upF), comp: prog(SH.quadV, SH.compF),
  };

  // ---- geometry helpers
  const vao = (attribs, data, index) => {
    const a = gl.createVertexArray(); gl.bindVertexArray(a);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, data.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    const stride = attribs.reduce((s, n) => s + n, 0) * 4;
    let off = 0;
    attribs.forEach((n, loc) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off); off += n * 4; });
    let count = data.length / (stride / 4);
    if (index) {
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      count = index.length;
    }
    gl.bindVertexArray(null);
    return { a, b, count, u32: index instanceof Uint32Array };
  };
  const mesh = (stride) => {
    const V = [], I = [];
    return {
      V, I,
      add(...f) { V.push(...f); return V.length / stride - 1; },
      pos(i) { return [V[i * stride], V[i * stride + 1], V[i * stride + 2]]; },
      tri(a, b, c, n) {
        const pa = this.pos(a), cr = v3.cross(v3.sub(this.pos(b), pa), v3.sub(this.pos(c), pa));
        if (v3.dot(cr, n) < 0) I.push(a, c, b); else I.push(a, b, c);
      },
    };
  };

  // hex prism, unit circumradius, pointy along z
  const prism = (() => {
    const m = mesh(7), b = 0.14, drop = 0.12, run = b * 0.866;
    const ang = (k) => Math.PI / 6 + (k % 6) * Math.PI / 3;
    const pt = (k, r, y) => [Math.cos(ang(k)) * r, y, Math.sin(ang(k)) * r];
    const up = [0, 1, 0];
    const c = m.add(0, 0, 0, 0, 1, 0, 0), ring = [];
    for (let k = 0; k < 6; k++) ring.push(m.add(...pt(k, 1 - b, 0), ...up, 0));
    for (let k = 0; k < 6; k++) m.tri(c, ring[k], ring[(k + 1) % 6], up);
    for (let k = 0; k < 6; k++) {
      const am = ang(k) + Math.PI / 6, nh = [Math.cos(am), 0, Math.sin(am)];
      const nb = v3.norm([nh[0] * drop, run, nh[2] * drop]);
      const i0 = m.add(...pt(k, 1 - b, 0), ...nb, 1), i1 = m.add(...pt(k + 1, 1 - b, 0), ...nb, 1);
      const o0 = m.add(...pt(k, 1, -drop), ...nb, 1), o1 = m.add(...pt(k + 1, 1, -drop), ...nb, 1);
      m.tri(i0, o0, o1, nb); m.tri(i0, o1, i1, nb);
      const s0 = m.add(...pt(k, 1, -drop), ...nh, 2), s1 = m.add(...pt(k + 1, 1, -drop), ...nh, 2);
      const d0 = m.add(...pt(k, 1, -1), ...nh, 3), d1 = m.add(...pt(k + 1, 1, -1), ...nh, 3);
      m.tri(s0, d0, d1, nh); m.tri(s0, d1, s1, nh);
    }
    return vao([3, 3, 1], new Float32Array(m.V), new Uint16Array(m.I));
  })();

  // core shell from the Goldberg tiles
  const tiles = goldberg(4);
  const shellGeo = (() => {
    const m = mesh(12), R1 = 0.83, inset = 0.9, bev = 0.12, drop = 0.03;
    tiles.forEach((T, id) => {
      const c = T.c, n = T.pts.length;
      const ring = T.pts.map((p) => { const q = v3.norm(v3.add(c, v3.mul(v3.sub(p, c), inset))); return v3.mul(q, 1 / v3.dot(q, c)); });
      const inner = ring.map((q) => v3.add(c, v3.mul(v3.sub(q, c), 1 - bev)));
      const outer = ring.map((q) => v3.sub(q, v3.mul(c, drop)));
      const add = (p, nn, part, e) => m.add(...p, ...nn, ...c, id, part, e);
      const ci = add(c, c, 0, 0), ii = inner.map((p) => add(p, c, 0, 1));
      for (let k = 0; k < n; k++) m.tri(ci, ii[k], ii[(k + 1) % n], c);
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n;
        const mid = v3.mul(v3.add(outer[k], outer[k2]), 0.5);
        const out = v3.norm(v3.sub(mid, v3.mul(c, v3.dot(mid, c))));
        const nb = v3.norm(v3.add(v3.mul(c, 0.75), v3.mul(out, 0.66)));
        const a0 = add(inner[k], nb, 1, 0), a1 = add(inner[k2], nb, 1, 0), b0 = add(outer[k], nb, 1, 0), b1 = add(outer[k2], nb, 1, 0);
        m.tri(a0, b0, b1, nb); m.tri(a0, b1, a1, nb);
        const s0 = add(outer[k], out, 2, 0), s1 = add(outer[k2], out, 2, 0);
        const d0 = add(v3.mul(outer[k], R1), out, 2, 1), d1 = add(v3.mul(outer[k2], R1), out, 2, 1);
        m.tri(s0, d0, d1, out); m.tri(s0, d1, s1, out);
      }
    });
    return vao([3, 3, 4, 2], new Float32Array(m.V), new Uint16Array(m.I));
  })();

  const sphereGeo = (() => {
    const n = 8, V = [], I = [], keys = new Map();
    const g = (1 + Math.sqrt(5)) / 2;
    const B = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(v3.norm);
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const vid = (p) => {
      const q = v3.norm(p), k = q.map((x) => Math.round(x * 1e4)).join(',');
      let id = keys.get(k);
      if (id === undefined) { id = V.length / 3; V.push(...q); keys.set(k, id); }
      return id;
    };
    for (const [a, b, c] of F) {
      const A = B[a], Bb = B[b], C = B[c];
      const Pp = (i, j) => vid([0, 1, 2].map((d) => A[d] + (Bb[d] - A[d]) * i / n + (C[d] - A[d]) * j / n));
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
        I.push(Pp(i, j), Pp(i + 1, j), Pp(i, j + 1));
        if (i + j < n - 1) I.push(Pp(i + 1, j), Pp(i + 1, j + 1), Pp(i, j + 1));
      }
    }
    // outward winding
    for (let t = 0; t < I.length; t += 3) {
      const p = (i) => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]];
      const a = p(I[t]), cr = v3.cross(v3.sub(p(I[t + 1]), a), v3.sub(p(I[t + 2]), a));
      if (v3.dot(cr, a) < 0) { const s = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = s; }
    }
    return vao([3], new Float32Array(V), new Uint16Array(I));
  })();

  const ringGeo = (() => {
    const S = 320, V = [], I = [];
    for (let k = 0; k <= S; k++) { const a = k / S * Math.PI * 2; V.push(a, 0, a, 1); }
    for (let k = 0; k < S; k++) { const a = k * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    return vao([2], new Float32Array(V), new Uint16Array(I));
  })();

  // particles: ring buffer [origin3, vel3, t0, life, size, kind, seed]
  const PS = 11, PCAP = cfg.particles;
  const pData = new Float32Array(PCAP * PS);
  pData.dynamic = true;
  for (let i = 0; i < PCAP; i++) pData[i * PS + 6] = -1e4;
  const partGeo = vao([3, 3, 4, 1], pData);
  let pHead = 0, pStart = 0, pCount = 0;
  const spawn = (kind, ox, oy, oz, vx, vy, vz, t0, life, size) => {
    const i = pHead, o = i * PS;
    pHead = (pHead + 1) % PCAP;
    if (pCount === 0) pStart = i;
    pCount = Math.min(pCount + 1, PCAP);
    pData[o] = ox; pData[o + 1] = oy; pData[o + 2] = oz; pData[o + 3] = vx; pData[o + 4] = vy; pData[o + 5] = vz;
    pData[o + 6] = t0; pData[o + 7] = life; pData[o + 8] = size; pData[o + 9] = kind; pData[o + 10] = Math.random();
  };
  const flushParticles = () => {
    if (!pCount) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, partGeo.b);
    const end = pStart + pCount;
    if (end <= PCAP) gl.bufferSubData(gl.ARRAY_BUFFER, pStart * PS * 4, pData, pStart * PS, pCount * PS);
    else {
      gl.bufferSubData(gl.ARRAY_BUFFER, pStart * PS * 4, pData, pStart * PS, (PCAP - pStart) * PS);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pData, 0, (end - PCAP) * PS);
    }
    pCount = 0;
  };

  const dustGeo = (() => {
    const n = cfg.dust, d = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) d[i] = Math.random();
    return vao([4], d);
  })();

  // ---- textures & targets
  const tex = (w, h, ifmt, fmt, type, filter, levels = 1) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, ifmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    t.w = w; t.h = h; t.fmt = fmt; t.type = type;
    return t;
  };
  const fbo = (t, depth) => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    return f;
  };
  let field = null, stateTex = null, heatTex = null, heatLv = 1;
  const tileTex = tex(256, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
  const setField = (F) => {
    field = F;
    if (stateTex) gl.deleteTexture(stateTex);
    if (heatTex) gl.deleteTexture(heatTex);
    stateTex = tex(F.C, F.R, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    heatLv = Math.floor(Math.log2(Math.max(F.C, F.R))) + 1;
    heatTex = tex(F.C, F.R, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR, heatLv);
  };

  let W = 0, H = 0, samples = 0, reqMsaa = -1, tiltMips = 1;
  let sceneTex = null, sceneFB = null, depthRB = null, msFB = null, msRB = null, msDepth = null;
  const blooms = [];
  const kill = () => {
    [sceneTex, ...blooms.map((b) => b.t)].forEach((t) => t && gl.deleteTexture(t));
    [sceneFB, msFB, ...blooms.map((b) => b.f)].forEach((f) => f && gl.deleteFramebuffer(f));
    [depthRB, msRB, msDepth].forEach((r) => r && gl.deleteRenderbuffer(r));
    blooms.length = 0; msFB = msRB = msDepth = null;
  };
  const resize = (w, h, msaa, levels, tilt) => {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0);
    if (w === W && h === H && msaa === reqMsaa && levels === blooms.length && (tilt ? 1 : 0) === (tiltMips > 1 ? 1 : 0)) return false;
    kill();
    W = w; H = h; reqMsaa = msaa; canvas.width = w; canvas.height = h;
    tiltMips = tilt ? Math.min(5, Math.floor(Math.log2(Math.max(w, h))) + 1) : 1;
    sceneTex = tex(w, h, IFMT, gl.RGBA, TYPE, tiltMips > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, tiltMips);
    depthRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depthRB);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    sceneFB = fbo(sceneTex, depthRB);
    if (FLOAT && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      FLOAT = false; OUT = 0.25; IFMT = gl.RGBA8; TYPE = gl.UNSIGNED_BYTE;
      gl.deleteFramebuffer(sceneFB); gl.deleteTexture(sceneTex);
      sceneTex = tex(w, h, IFMT, gl.RGBA, TYPE, tiltMips > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, tiltMips);
      sceneFB = fbo(sceneTex, depthRB);
    }
    samples = 0;
    const fmtSamples = gl.getInternalformatParameter ? gl.getInternalformatParameter(gl.RENDERBUFFER, IFMT, gl.SAMPLES) : null;
    const maxS = (fmtSamples && fmtSamples.length ? fmtSamples[0] : gl.getParameter(gl.MAX_SAMPLES)) || 0;
    if (msaa > 0 && maxS > 0) {
      const s = Math.min(msaa, maxS);
      msRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msRB);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, IFMT, w, h);
      msDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msDepth);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, w, h);
      msFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msFB);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msRB);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msDepth);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) samples = s;
      else { gl.deleteFramebuffer(msFB); gl.deleteRenderbuffer(msRB); gl.deleteRenderbuffer(msDepth); msFB = msRB = msDepth = null; }
    }
    let bw = w, bh = h;
    for (let i = 0; i < levels; i++) {
      bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1);
      const t = tex(bw, bh, IFMT, gl.RGBA, TYPE, gl.LINEAR);
      blooms.push({ t, f: fbo(t), w: bw, h: bh });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return true;
  };

  const common = (p, f) => {
    const u = p.u;
    gl.uniform1f(u.uTime, f.time); gl.uniform3fv(u.uCam, f.cam); gl.uniform2fv(u.uFog, f.fog);
    gl.uniform1f(u.uOut, OUT); gl.uniform1f(u.uKey, f.key); gl.uniform3fv(u.uCoreP, f.coreP); gl.uniform1f(u.uCoreI, f.coreI);
  };
  const bindTex = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };

  const render = (f, F, shell) => {
    if (gl.isContextLost()) return;
    // uploads
    gl.bindTexture(gl.TEXTURE_2D, stateTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, F.C, F.R, gl.RGBA, gl.FLOAT, F.st);
    gl.bindTexture(gl.TEXTURE_2D, heatTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, F.C, F.R, gl.RED, gl.UNSIGNED_BYTE, F.heatTex);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (f.coreOn) { gl.bindTexture(gl.TEXTURE_2D, tileTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.FLOAT, shell.data); }
    flushParticles();

    gl.bindFramebuffer(gl.FRAMEBUFFER, samples ? msFB : sceneFB);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1); gl.clearDepth(1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);

    // background haze
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P.bg.p); common(P.bg, f);
    gl.uniform3fv(P.bg.u.uCF, f.camF); gl.uniform3fv(P.bg.u.uCR, f.camR); gl.uniform3fv(P.bg.u.uCU, f.camU);
    gl.uniform4f(P.bg.u.uTan, f.tanX, f.tanY, f.shift[0], f.shift[1]);
    gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);

    // pins
    const pp = P.pins;
    gl.useProgram(pp.p); common(pp, f);
    gl.uniformMatrix4fv(pp.u.uVP, false, f.vp);
    bindTex(0, stateTex, pp.u.uState); bindTex(1, heatTex, pp.u.uHeat);
    gl.uniform2i(pp.u.uGrid, F.C, F.R); gl.uniform2f(pp.u.uStep, F.dx, F.dz);
    gl.uniform1f(pp.u.uRad, F.s * 0.93); gl.uniform1f(pp.u.uBottom, -7.5);
    gl.uniform4fv(pp.u.uCursor, f.cursor); gl.uniform1f(pp.u.uHover, f.hover);
    gl.bindVertexArray(prism.a);
    gl.drawElementsInstanced(gl.TRIANGLES, prism.count, gl.UNSIGNED_SHORT, 0, F.N);

    if (f.coreOn) {
      const sp = P.shell;
      gl.useProgram(sp.p); common(sp, f);
      gl.uniformMatrix4fv(sp.u.uVP, false, f.vp); gl.uniformMatrix4fv(sp.u.uModel, false, f.coreM);
      bindTex(0, tileTex, sp.u.uTiles);
      gl.bindVertexArray(shellGeo.a); gl.drawElements(gl.TRIANGLES, shellGeo.count, gl.UNSIGNED_SHORT, 0);
      const pl = P.plasma;
      gl.useProgram(pl.p); common(pl, f);
      gl.uniformMatrix4fv(pl.u.uVP, false, f.vp); gl.uniformMatrix4fv(pl.u.uModel, false, f.plasmaM);
      gl.bindVertexArray(sphereGeo.a); gl.drawElements(gl.TRIANGLES, sphereGeo.count, gl.UNSIGNED_SHORT, 0);
    }

    // additive layers
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    if (f.coreOn && f.ringI > 0.01) {
      const rp = P.ring;
      gl.useProgram(rp.p); common(rp, f);
      gl.uniformMatrix4fv(rp.u.uVP, false, f.vp); gl.uniform1f(rp.u.uRingI, f.ringI);
      gl.bindVertexArray(ringGeo.a);
      f.rings.forEach((r, k) => {
        gl.uniformMatrix4fv(rp.u.uModel, false, r.m); gl.uniform2fv(rp.u.uRad, r.rad); gl.uniform1f(rp.u.uSeed, k * 0.37);
        gl.drawElements(gl.TRIANGLES, ringGeo.count, gl.UNSIGNED_SHORT, 0);
      });
    }
    const pt = P.part;
    gl.useProgram(pt.p);
    gl.uniformMatrix4fv(pt.u.uVP, false, f.vp); gl.uniform1f(pt.u.uTime, f.time); gl.uniform1f(pt.u.uPx, f.px); gl.uniform1f(pt.u.uOut, OUT);
    gl.bindVertexArray(partGeo.a); gl.drawArrays(gl.POINTS, 0, PCAP);
    if (f.dust > 0.01) {
      const dp = P.dust;
      gl.useProgram(dp.p);
      gl.uniformMatrix4fv(dp.u.uVP, false, f.vp); gl.uniform1f(dp.u.uTime, f.time); gl.uniform1f(dp.u.uPx, f.px);
      gl.uniform3fv(dp.u.uBoxC, f.dustC); gl.uniform3fv(dp.u.uBox, f.dustBox);
      gl.uniform3fv(dp.u.uCoreP, f.coreP); gl.uniform1f(dp.u.uCoreI, f.coreI); gl.uniform1f(dp.u.uDust, f.dust); gl.uniform1f(dp.u.uOut, OUT);
      gl.bindVertexArray(dustGeo.a); gl.drawArrays(gl.POINTS, 0, dustGeo.count);
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);

    if (samples) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneFB);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    if (tiltMips > 1) { gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.generateMipmap(gl.TEXTURE_2D); }

    // bloom
    const dn = P.down;
    gl.useProgram(dn.p);
    gl.uniform1f(dn.u.uThresh, f.thresh * OUT);
    let src = sceneTex, sw = W, sh = H;
    blooms.forEach((B, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, B.w, B.h);
      bindTex(0, src, dn.u.uSrc); gl.uniform2f(dn.u.uTexel, 1 / sw, 1 / sh); gl.uniform1f(dn.u.uFirst, i === 0 ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      src = B.t; sw = B.w; sh = B.h;
    });
    const upP = P.up;
    gl.useProgram(upP.p);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = blooms.length - 1; i > 0; i--) {
      const d = blooms[i - 1], s = blooms[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h);
      bindTex(0, s.t, upP.u.uSrc); gl.uniform2f(upP.u.uTexel, 1 / s.w, 1 / s.h); gl.uniform1f(upP.u.uW, 0.9);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    // composite
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    const cp = P.comp;
    gl.useProgram(cp.p);
    bindTex(0, sceneTex, cp.u.uScene); bindTex(1, blooms.length ? blooms[0].t : sceneTex, cp.u.uBloom);
    gl.uniform1f(cp.u.uBloomI, blooms.length ? f.bloom : 0); gl.uniform1f(cp.u.uExpo, f.expo);
    gl.uniform1f(cp.u.uTilt, tiltMips > 1 ? f.tilt : 0); gl.uniform1f(cp.u.uTiltY, f.tiltY);
    gl.uniform1f(cp.u.uFlash, f.flash); gl.uniform1f(cp.u.uCA, f.ca); gl.uniform1f(cp.u.uGrain, f.grain);
    gl.uniform1f(cp.u.uVig, f.vig); gl.uniform1f(cp.u.uInv, 1 / OUT); gl.uniform1f(cp.u.uTime, f.time);
    gl.uniform4fv(cp.u.uBlast, f.blast); gl.uniform1f(cp.u.uAspect, W / H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    gl, FLOAT, setField, resize, render, spawn, tiles,
    get size() { return [W, H]; },
    info() {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    },
  };
}

/* ==========================================================================
   6. Interface
   ========================================================================== */
const pad2 = (n) => String(n).padStart(2, '0');
const GLYPHS = '01<>/\\[]{}=+*#%&ABCDEFHKMNPRSTUVXZ';
const CJK = '链式反应攻防渗透漏洞恶联网面壁黑板推理验证开源';
const isCJK = (ch) => /[㐀-鿿]/.test(ch);
let scrTok = 0;
function scramble(el, dur = 650) {
  if (REDUCED || !el) return;
  const final = el.textContent, chars = Array.from(final), tok = ++scrTok, start = performance.now();
  el._scr = tok;
  const step = (now) => {
    if (el._scr !== tok) return;
    const k = clamp((now - start) / dur, 0, 1), n = Math.floor(k * chars.length);
    let s = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      s += i < n || ch === ' ' ? ch : isCJK(ch) ? CJK[(Math.random() * CJK.length) | 0] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = s;
    if (k < 1) requestAnimationFrame(step); else { el.textContent = final; el._scr = 0; }
  };
  requestAnimationFrame(step);
}

let blogItems = FALLBACK_BLOGS.slice();
const starCounts = {};
let activeCat = 'all';
const CATS = [
  { id: 'all', key: 'cat.all', match: () => true },
  { id: 'recon', key: 'cat.recon', match: (p) => p.tag === 'PRE-EXPLOIT' },
  { id: 'post', key: 'cat.post', match: (p) => p.tag === 'POST-EXPLOIT' || p.tag === 'NETWORK' },
  { id: 'engine', key: 'cat.engine', match: (p) => p.tag === 'LIBRARY' || p.tag === 'TOOL' },
  { id: 'agent', key: 'cat.agent', match: (p) => p.tag === 'AI AGENT' },
];
function matchToolCat(p, catId = activeCat) {
  const def = CATS.find((c) => c.id === catId) || CATS[0];
  return def.match(p);
}
function cleanBlogExcerpt(raw) {
  let s = String(raw || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_`~#]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/([\u4e00-\u9fa5])\s+([\u4e00-\u9fa5])/g, '$1$2')
    .replace(/^[，。、；：,.!?\s-]+/, '')
    .trim();
  if (s.length <= 72) return s;
  const cut = s.slice(0, 70);
  const punct = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'), cut.lastIndexOf('，'), cut.lastIndexOf(', '), cut.lastIndexOf(' '));
  return (punct >= 36 ? cut.slice(0, punct) : cut).replace(/[，、；：,\s-]+$/, '') + '…';
}
function formatBlogDate(href, rawDate) {
  const m = String(href || '').match(/\/(\d{4})\/(\d{2})\/(\d{2})\//);
  if (m) return m[1] + '.' + m[2] + '.' + m[3];
  const d = rawDate ? new Date(rawDate) : null;
  if (d && !isNaN(d.getTime())) return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  return rawDate || 'RESEARCH';
}
function renderBlog() {
  const box = $('#blogList');
  if (!box) return;
  box.textContent = '';
  blogItems.forEach((b) => {
    const a = document.createElement('a');
    a.className = 'blog-item'; a.href = b.href; a.target = '_blank'; a.rel = 'noopener';
    const d = document.createElement('span'); d.className = 'blog-date'; d.textContent = b.date;
    const src = document.createElement('span'); src.className = 'blog-source';
    src.textContent = b.source === 'oss' ? tr('blog.sourceOss') : tr('blog.sourceJournal');
    const wrap = document.createElement('span'); wrap.className = 'blog-content';
    const tt = document.createElement('span'); tt.className = 'blog-title'; tt.textContent = (lang === 'ja' && b.titleJa) ? b.titleJa : b.title; wrap.appendChild(tt);
    const exText = (lang === 'ja' && b.excerptJa) ? b.excerptJa : (lang === 'en' && b.excerptEn) ? b.excerptEn : b.excerpt;
    if (exText) { const ex = document.createElement('span'); ex.className = 'blog-excerpt'; ex.textContent = exText; wrap.appendChild(ex); }
    const arr = document.createElement('span'); arr.className = 'blog-arrow'; arr.textContent = '↗';
    a.append(d, src, wrap, arr);
    box.appendChild(a);
  });
}
function refreshLiveMeta() {
  const fetchJson = (url) => {
    const ctrl = window.AbortController ? new AbortController() : null;
    const tm = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then((r) => { if (!r.ok) throw new Error('bad'); return r.json(); })
      .finally(() => { if (tm) clearTimeout(tm); });
  };
  const applyStars = (repo, count) => {
    if (!count) return;
    starCounts[repo] = count;
    (DATA.products || []).forEach((p) => { if (p.repo === repo) p.stars = count; });
    $$('[data-repo="' + repo + '"] [data-stars]').forEach((n) => { n.textContent = count.toLocaleString('en-US'); });
  };
  fetchJson('https://api.github.com/orgs/chainreactors/repos?per_page=100').then((repos) => {
    if (Array.isArray(repos)) repos.forEach((r) => applyStars(r.name, r.stargazers_count || 0));
    renderChips();
  }).catch(() => {});
  const curatedByPath = new Map(FALLBACK_BLOGS.map((b) => [new URL(b.href).pathname.replace(/\/+$/, ''), b]));
  fetch('https://www.chainreactors.ai/blog/').then((r) => { if (!r.ok) throw new Error('bad'); return r.text(); }).then((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const arts = Array.from(doc.querySelectorAll('article.md-post')).slice(0, 6);
    if (!arts.length) return;
    blogItems = arts.map((art) => {
      const titleEl = art.querySelector('h2 a.toclink, h2 a');
      if (!titleEl) return null;
      const href = new URL(titleEl.getAttribute('href') || '/blog/', 'https://www.chainreactors.ai/blog/').href;
      const key = new URL(href).pathname.replace(/\/+$/, '');
      const known = curatedByPath.get(key);
      if (known) return Object.assign({}, known, { href });
      const tm = art.querySelector('time');
      const title = titleEl.textContent.replace(/\s+/g, ' ').trim();
      const isOss = /(iom|rem|gogo|spray|zombie|malefic|neutron|fingers|proxyclient)/i.test(href + ' ' + title);
      let excerpt = '';
      for (const p of art.querySelectorAll('.md-post__content > p')) {
        const tx = cleanBlogExcerpt(p.textContent);
        if (tx.length > 16) { excerpt = tx; break; }
      }
      return { date: formatBlogDate(href, tm ? tm.textContent.trim() : ''), source: isOss ? 'oss' : 'journal', title, excerpt, href };
    }).filter(Boolean);
    if (blogItems.length) renderBlog();
  }).catch(() => {});
}

const secs = $$('[data-scene]');
function renderCopy() {
  root.lang = lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja' : 'en';
  root.dataset.lang = lang;
  document.title = tr('title');
  const metaDesc = $('meta[name="description"]');
  if (metaDesc && COPY[lang] && COPY[lang].description) metaDesc.setAttribute('content', COPY[lang].description);
  $$('[data-t]').forEach((el) => { el._scr = 0; el.textContent = fmt(tr(el.dataset.t)); });
  $$('[data-th]').forEach((el) => { el.innerHTML = fmt(tr(el.dataset.th)); });
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  renderFilters(); renderChips(); renderProductsOverview(); renderBlog(); renderRail();
  if (anchorsUI.ready) anchorsUI.relabel();
  if (drawerId) fillDrawer(drawerId);
  hud.cells.textContent = field ? field.N.toLocaleString('en-US') : '—';
  setHudStatus(hud.state, true);
}

function buildProductCard(item, k) {
  const c = item[lang] || item.zh;
  const a = document.createElement('a');
  a.className = 'xcard' + (item.soon ? ' xcard-soon' : '');
  a.href = item.href;
  a.dataset.product = item.id;
  a.innerHTML = '<span class="bar"></span><div class="xi"><span></span><b></b></div><div class="product-media" aria-hidden="true"><img class="product-poster" alt="" decoding="async"><canvas class="product-preview"></canvas></div><h3></h3><div class="xfoot"><span></span><span class="xgo"></span></div>';
  a.querySelector('.xi span').textContent = item.code;
  a.querySelector('.xi b').textContent = c.badge;
  a.querySelector('.product-poster').src = item.img;
  const h = a.querySelector('h3');
  h.textContent = c.name;
  const sub = document.createElement('small');
  sub.textContent = c.sub;
  h.appendChild(sub);
  a.querySelector('.xfoot span').textContent = c.meta;
  a.querySelector('.xgo').textContent = c.cta;
  a.addEventListener('mouseenter', () => dir.islandHot(k));
  a.addEventListener('focus', () => dir.islandHot(k));
  return a;
}

function renderProductsOverview() {
  const box = $('#prodGrid');
  if (box) {
    box.textContent = '';
    PRODUCT_OVERVIEW.forEach((item, k) => box.appendChild(buildProductCard(item, k)));
  }
  const upBox = $('#upcomingGrid');
  if (upBox) {
    upBox.textContent = '';
    UPCOMING_PRODUCTS.forEach((item, k) => upBox.appendChild(buildProductCard(item, PRODUCT_OVERVIEW.length + k)));
  }
  window.ReactorProductPreviews?.mount($('#products'));
}

function applyCategoryFilter(catId, pulse) {
  activeCat = catId;
  $$('#modFilters .mod-filter').forEach((b) => {
    const on = b.dataset.cat === catId;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('#chips .chip').forEach((b) => {
    const p = TOOLS[+b.dataset.g];
    b.classList.toggle('dim', activeCat !== 'all' && !matchToolCat(p, activeCat));
  });
  anchorsUI.items.forEach((it) => {
    if (it.g < 0) return;
    const p = TOOLS[it.g];
    it.el.classList.toggle('cold', activeCat !== 'all' && !matchToolCat(p, activeCat));
  });
  if (pulse && activeCat !== 'all') {
    TOOLS.forEach((p, g) => { if (matchToolCat(p, activeCat)) dir.pulseTower(g); });
  }
  dirty = true;
}

function renderFilters() {
  const box = $('#modFilters');
  if (!box) return;
  box.textContent = '';
  CATS.forEach((cat) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.dataset.cat = cat.id;
    b.className = 'mod-filter' + (cat.id === activeCat ? ' on' : '');
    b.setAttribute('aria-selected', String(cat.id === activeCat));
    b.textContent = tr(cat.key);
    b.addEventListener('click', () => applyCategoryFilter(cat.id, true));
    box.appendChild(b);
  });
}

function renderChips() {
  const box = $('#chips');
  if (!box) return;
  box.textContent = '';
  TOOLS.forEach((p, g) => {
    const c = pc(p), b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (activeCat !== 'all' && !matchToolCat(p, activeCat) ? ' dim' : '');
    b.dataset.g = g; b.dataset.id = p.id;
    b.innerHTML = '<span class="cn"></span><span class="chip-top"><span class="cm"></span><span class="cs"></span></span><span class="cr"></span>';
    b.children[0].textContent = p.lang || ('M-' + pad2(g + 1));
    b.querySelector('.cm').textContent = c.name;
    b.querySelector('.cs').textContent = p.stars ? ('★ ' + Number(p.stars).toLocaleString('en-US')) : (p.tag || '');
    b.children[2].textContent = c.summary || c.role;
    b.addEventListener('mouseenter', () => setHover(g, 'chip'));
    b.addEventListener('focus', () => setHover(g, 'chip'));
    b.addEventListener('mouseleave', () => setHover(-1));
    b.addEventListener('blur', () => setHover(-1));
    b.addEventListener('click', () => openDrawer(p.id, b));
    box.appendChild(b);
  });
}

function renderRail() {
  const box = $('#rail'), labels = tr('rail');
  if (!box.children.length) secs.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span class="lb"></span><span class="nm"></span><span class="tk"></span>';
    b.addEventListener('click', () => goTo(i, true));
    box.appendChild(b);
  });
  Array.from(box.children).forEach((b, i) => {
    b.querySelector('.lb').textContent = labels[i];
    b.querySelector('.nm').textContent = pad2(i);
    b.setAttribute('aria-label', pad2(i) + ' ' + labels[i]);
  });
}

const HASH_MAP = {
  '#ignite': 0, '#top': 0,
  '#open-source': 1, '#repos': 1, '#tools': 1,
  '#reactor': 2, '#workflow': 2, '#architecture': 2,
  '#products': 3, '#overview': 3, '#next': 3, '#iom': 3, '#cairn': 3, '#cyber': 3, '#cyberguard': 3, '#cyberhub': 3, '#collider': 3,
  '#blog': 4, '#research': 4, '#log': 4,
  '#critical': 5, '#detonate': 5, '#finale': 5,
};
function sceneIndexFromHash(h = location.hash) {
  if (!h || h === '#') return -1;
  const k = h.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(HASH_MAP, k)) return HASH_MAP[k];
  return secs.findIndex((s) => '#' + s.id === k);
}
function scrollTargetFor(i) {
  if (i <= 0) return 0;
  const s = secs[i];
  if (!s) return 0;
  const maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  if (s.classList.contains('s-bottom')) {
    const content = s.querySelector('.prod-wrap, .crit');
    if (content && content.offsetHeight > innerHeight - 150) {
      return clamp(Math.round(content.getBoundingClientRect().top + scrollY - 94), 0, maxY);
    }
    const sr = s.getBoundingClientRect();
    return clamp(Math.round(sr.bottom + scrollY - innerHeight), 0, maxY);
  }
  const navH = 68, availH = Math.max(240, innerHeight - navH);
  const inner = s.querySelector('.panel') || s;
  const ir = inner.getBoundingClientRect();
  let y;
  if (ir.height <= availH - 20) {
    y = (ir.top + scrollY + ir.height / 2) - (navH + availH / 2);
  } else {
    y = ir.top + scrollY - (navH + 14);
  }
  return clamp(Math.round(y), 0, maxY);
}
function goTo(i, pushHash = false, instant = false) {
  const s = secs[i];
  if (!s) return;
  $$('.reveal', s).forEach((el) => {
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
  });
  if (pushHash && history.replaceState) {
    const nextUrl = i === 0 ? (location.pathname + location.search) : ('#' + s.id);
    history.replaceState(null, '', nextUrl);
  }
  const y = scrollTargetFor(i);
  if (REDUCED || instant) {
    root.style.scrollBehavior = 'auto';
    scrollTo(0, y);
    requestAnimationFrame(() => { root.style.scrollBehavior = ''; });
  } else {
    scrollTo({ top: y, behavior: 'smooth' });
  }
}

/* ---------- drawer ---------- */
let drawerId = null, drawerOpener = null;
const ORDER = () => TOOLS;
function fillDrawer(id) {
  const list = ORDER(), idx = list.findIndex((p) => p.id === id), p = list[idx], c = pc(p);
  if (!p) return;
  const tag = tr('dr.tool') + ' · M-' + pad2(idx + 1) + (p.lang ? ' · ' + p.lang : '');
  $('#drIdx').textContent = tag;
  const body = $('#drBody');
  body.innerHTML = '<p class="kick"></p><h2 id="drTitle"></h2><p class="dr-role"></p><div class="dr-text"></div>' +
    '<div class="dr-sec"><h3></h3><ul class="feat"></ul></div>';
  body.querySelector('.kick').textContent = tag;
  body.querySelector('h2').textContent = c.name;
  body.querySelector('.dr-role').textContent = c.role;
  String(c.body || c.summary || '').split(/\n\n+/).forEach((para) => { const el = document.createElement('p'); el.textContent = para; body.querySelector('.dr-text').appendChild(el); });
  const featSec = body.querySelector('.dr-sec');
  featSec.querySelector('h3').textContent = tr('dr.feat');
  (c.features || []).forEach((f, i) => { const li = document.createElement('li'); li.dataset.n = pad2(i + 1); li.textContent = f; featSec.querySelector('ul').appendChild(li); });
  if (p.url || p.wikiUrl) {
    const act = document.createElement('div');
    act.className = 'dr-actions';
    if (p.url) {
      const gh = document.createElement('a');
      gh.className = 'btn btn-red btn-sm';
      gh.href = p.url; gh.target = '_blank'; gh.rel = 'noopener';
      gh.textContent = tr('dr.github') + (p.stars ? ' · ★ ' + Number(p.stars).toLocaleString('en-US') : '');
      act.appendChild(gh);
    }
    if (p.wikiUrl) {
      const wk = document.createElement('a');
      wk.className = 'btn btn-ghost btn-sm'; wk.href = p.wikiUrl; wk.target = '_blank'; wk.rel = 'noopener';
      wk.textContent = 'Wiki ↗';
      act.appendChild(wk);
    }
    body.appendChild(act);
  }
}
function openDrawer(id, opener) {
  if (!TOOLS.some((p) => p.id === id)) return;
  drawerId = id; drawerOpener = opener || document.activeElement;
  fillDrawer(id);
  const d = $('#drawer'), s = $('#scrim');
  d.hidden = false; s.hidden = false;
  requestAnimationFrame(() => { d.classList.add('on'); s.classList.add('on'); });
  $('#drBody').scrollTop = 0;
  $('#drClose').focus({ preventScroll: true });
  const g = TOOLS.findIndex((p) => p.id === id);
  if (g >= 0) dir.pulseTower(g);
}
function closeDrawer() {
  if (!drawerId) return;
  drawerId = null;
  const d = $('#drawer'), s = $('#scrim');
  d.classList.remove('on'); s.classList.remove('on');
  setTimeout(() => { if (!drawerId) { d.hidden = true; s.hidden = true; } }, REDUCED ? 0 : 500);
  if (drawerOpener && drawerOpener.focus) drawerOpener.focus({ preventScroll: true });
}
function stepDrawer(k) {
  const list = ORDER(), i = list.findIndex((p) => p.id === drawerId);
  const n = list[(i + k + list.length) % list.length];
  drawerId = n.id; fillDrawer(n.id); $('#drBody').scrollTop = 0;
}

function tickLog() {}

/* ---------- hud ---------- */
const hud = {
  el: $('#hud'), k: $('#hK'), rate: $('#hRate'), st: $('#hSt'), stT: $('#hStT'), cells: $('#hCells'), gen: $('#hGen'), t: $('#hT'),
  spark: $('#spark'), hint: $('#hint'), hist: new Float32Array(84), acc: 0, last: [0, 0], kE: 0, rE: 0, state: 'sub',
};
function setHudStatus(s, force) {
  if (s === hud.state && !force) return;
  hud.state = s;
  hud.st.className = 'st' + (s === 'crit' ? ' is-crit' : s === 'super' ? ' is-super' : '');
  hud.stT.textContent = tr(s === 'crit' ? 'hud.crit' : s === 'super' ? 'hud.super' : 'hud.sub');
}
function tickHud(dt, F, clock) {
  hud.acc += dt;
  if (hud.acc < 0.1 || !F) return;
  const w = hud.acc; hud.acc = 0;
  const s = F.stats, df = s.fis - hud.last[0], dk = s.kids - hud.last[1];
  hud.last = [s.fis, s.kids];
  const rate = df / w, k = df > 3 ? dk / df : 0;
  hud.rE += (rate - hud.rE) * 0.35;
  hud.kE += (k - hud.kE) * (df > 3 ? 0.3 : 0.08);
  hud.k.textContent = hud.kE.toFixed(3);
  hud.rate.textContent = Math.round(hud.rE).toLocaleString('en-US');
  hud.gen.textContent = s.gen;
  const sec = clock | 0;
  hud.t.textContent = pad2((sec / 60) | 0) + ':' + pad2(sec % 60);
  setHudStatus(hud.rE > 900 ? 'super' : hud.rE > 40 ? 'crit' : 'sub');
  hud.hist.copyWithin(0, 1); hud.hist[hud.hist.length - 1] = hud.rE;
  const cv = hud.spark, ctx = cv.getContext('2d');
  if (!cv.offsetWidth) return;
  const W = cv.width, H = cv.height, n = hud.hist.length;
  let mx = 60; for (let i = 0; i < n; i++) mx = Math.max(mx, hud.hist[i]);
  ctx.clearRect(0, 0, W, H);
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let i = 0; i < n; i++) ctx.lineTo(i / (n - 1) * W, H - 2 - (hud.hist[i] / mx) * (H - 6));
  ctx.lineTo(W, H); ctx.closePath();
  ctx.fillStyle = 'rgba(255,45,45,0.16)'; ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * W, y = H - 2 - (hud.hist[i] / mx) * (H - 6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.strokeStyle = '#ff2d2d'; ctx.lineWidth = 2; ctx.stroke();
}

/* ---------- reveal, counters, nav ---------- */
function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = '1';
  const target = +el.dataset.target || +el.textContent, t0 = performance.now();
  const step = (now) => {
    const k = clamp((now - t0) / 900, 0, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US');
    if (k < 1) requestAnimationFrame(step);
  };
  if (REDUCED) el.textContent = target.toLocaleString('en-US'); else requestAnimationFrame(step);
}
const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
  ents.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('.kick', e.target).forEach((k) => scramble(k, 700));
    $$('[data-count]', e.target).forEach(countUp);
    revealIO.unobserve(e.target);
  });
}, { threshold: 0.18 }) : null;
function observeReveals() {
  $$('.reveal:not(.in)').forEach((el) => { if (revealIO) revealIO.observe(el); else el.classList.add('in'); });
}

/* ---------- reticle ---------- */
const reticle = { el: $('#reticle'), x: -100, y: -100, tx: -100, ty: -100, mode: '' };
const isUI = (el) => !!(el && el.closest && el.closest('a,button,input,select,textarea,label,.panel,.drawer,.scrim,.nav,.rail,.xcard,.next-head,.prod-wrap,.crit,.foot,.tip,.anc.tower,.anc.island,.hero-copy,.contact-grid'));
function tickReticle() {
  if (COARSE || REDUCED) return;
  reticle.x += (reticle.tx - reticle.x) * 0.3;
  reticle.y += (reticle.ty - reticle.y) * 0.3;
  reticle.el.style.transform = 'translate3d(' + reticle.x.toFixed(1) + 'px,' + reticle.y.toFixed(1) + 'px,0)';
}

/* ==========================================================================
   7. Director: quality, scenes, camera, scripts
   ========================================================================== */
const DEG = Math.PI / 180;
const TIERS = [
  { dpr: 2, px: 4.4e6, msaa: 4, grid: 0, particles: 6000, dust: 1400, bloom: 6, tilt: true, glass: true },
  { dpr: 1.5, px: 3.3e6, msaa: 4, grid: 0, particles: 4500, dust: 1000, bloom: 6, tilt: true, glass: true },
  { dpr: 1.5, px: 2.4e6, msaa: 2, grid: 1, particles: 3000, dust: 700, bloom: 5, tilt: true, glass: false },
  { dpr: 1.25, px: 1.8e6, msaa: 0, grid: 1, particles: 1800, dust: 420, bloom: 5, tilt: false, glass: false },
  { dpr: 1, px: 1.1e6, msaa: 0, grid: 2, particles: 900, dust: 200, bloom: 4, tilt: false, glass: false },
];
const GRIDS = { wide: { W: 132, g: [[152, 96], [120, 76], [96, 60]] }, narrow: { W: 86, g: [[100, 140], [76, 106], [60, 84]] } };
const LOOK0 = { expo: 1, bloom: 0.9, tilt: 1.2, key: 0.75, dust: 0.5, thresh: 0.9, fog: [60, 0.014], ca: 0.35, vig: 0.85, grain: 0.035 };
const look = (o) => Object.assign({}, LOOK0, o);
// camera: t target, yaw/pitch (deg), fov (deg), fit [world width, world height], shift (ndc lens shift)
const SCENES = [
  { id: 'ignite', pat: 1, core: 0, amb: 6, ox: 0,
    w: { t: [0, 0, 1.2], yaw: 0, pitch: 57, fov: 26, fit: [140, 0], shift: [0, 0.25] },
    n: { t: [0, 0, 1], yaw: 0, pitch: 64, fov: 36, fit: [80, 0], shift: [0, 0.26] },
    look: look({ tilt: 1.7, key: 0.8, dust: 0.45, fog: [80, 0.011] }) },
  { id: 'open-source', pat: 5, core: 0, amb: 3,
    w: { t: [0, 1.6, 1], yaw: -10, pitch: 33, fov: 30, fit: [116, 0], shift: [0.35, 0.02] },
    n: { t: [0, 1.4, 0], yaw: 0, pitch: 48, fov: 40, fit: [44, 0], shift: [0, 0.36] },
    look: look({ tilt: 0.9, key: 0.7, fog: [50, 0.016] }) },
  { id: 'reactor', pat: 2, core: 1, amb: 2.2,
    w: { t: [0, 2.4, 0], yaw: -30, pitch: 21, fov: 34, fit: [48, 0], shift: [-0.34, -0.02] },
    n: { t: [0, 2.6, 0], yaw: -28, pitch: 24, fov: 46, fit: [30, 0], shift: [0, 0.32] },
    look: look({ bloom: 1.05, tilt: 0.5, key: 0.55, dust: 1, thresh: 0.85, fog: [36, 0.02] }) },
  { id: 'products', pat: 7, core: 0, amb: 3.2,
    w: { t: [0, 0.8, 0], yaw: 0, pitch: 40, fov: 30, fit: [84, 0], shift: [0, 0.28] },
    n: { t: [0, 0.8, 0], yaw: 0, pitch: 52, fov: 40, fit: [36, 0], shift: [0, 0.38] },
    look: look({ tilt: 1.0 }) },
  { id: 'blog', pat: 6, core: 0, amb: 2,
    w: { t: [0, 0, 0], yaw: -16, pitch: 56, fov: 30, fit: [96, 0], shift: [0.40, 0.02] },
    n: { t: [0, 0, 0], yaw: 0, pitch: 64, fov: 40, fit: [48, 0], shift: [0, 0.36] },
    look: look({ tilt: 1.05, fog: [45, 0.016] }) },
  { id: 'critical', pat: 1, core: 0, amb: 9,
    w: { t: [0, 0, 1.5], yaw: 0, pitch: 56, fov: 26, fit: [130, 0], shift: [0, 0.36] },
    n: { t: [0, 0, 1], yaw: 0, pitch: 62, fov: 36, fit: [84, 0], shift: [0, 0.38] },
    look: look({ expo: 1.1, bloom: 1.15, tilt: 1.4, fog: [90, 0.01] }) },
];

let R = null, field = null, shell = null, tier = 1, tierLocked = false, layout = 'wide', lost = false;
let clock = 0;

function pickTier() {
  const mobile = COARSE || Math.min(screen.width, screen.height) < 600;
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  let t = mobile ? 3 : 1;
  if (!mobile && cores >= 8 && mem >= 8) t = 0;
  if (cores <= 4 || mem <= 2) t = Math.min(4, t + 1);
  return t;
}
const computeLayout = () => (innerWidth / innerHeight < 0.82 ? 'narrow' : 'wide');

function buildField() {
  const g = GRIDS[layout], [C, Rr] = g.g[TIERS[tier].grid];
  const F = new Field(C, Rr, g.W, layout);
  F.pats = [patEmpty(F), patName(F), patCore(F), patChain(F), patTree(F), patArray(F, TOOLS.length || 14), patSignal(F), patIslands(F)];
  F.onSpark = (i, e) => fx.sparks(i, e);
  F.instant = REDUCED;
  return F;
}
Field.prototype.reset = function (pid) {
  const P = this.pats[pid];
  for (let i = 0; i < this.N; i++) {
    this.cur[i] = this.pend[i] = pid;
    this.tgt[i] = this.h[i] = P.h[i]; this.v[i] = 0;
    this.fuel[i] = this.fuelT[i] = P.f[i]; this.kind[i] = P.k[i]; this.group[i] = P.g[i];
  }
  this.update(0);
};

/* ---------- 3D labels ---------- */
function labelFor(key) {
  const L = COPY[lang].lab;
  if (L[key]) return L[key];
  if (key.startsWith('tw')) { const g = +key.slice(2), c = pc(TOOLS[g]); return [c.name || '', 'M-' + pad2(g + 1)]; }
  if (key.startsWith('lg_')) {
    const k = key.slice(3);
    if (k === 'loop' || k === 'rep') return L[k];
    if (/^h\d$/.test(k)) return [k.toUpperCase(), k === 'h3' ? (lang === 'zh' ? '保留 · KEPT' : lang === 'ja' ? '採用 · KEPT' : 'KEPT') : (lang === 'zh' ? '已排除 · ABSORBED' : lang === 'ja' ? '棄却 · ABSORBED' : 'ABSORBED')];
    return [pc(prodById(k)).name || k, lang === 'zh' ? '模块 · MODULE' : lang === 'ja' ? 'モジュール · MODULE' : 'MODULE'];
  }
  if (key.startsWith('ex')) {
    const p = ALL_PRODUCTS[+key.slice(2)];
    if (!p) return ['', ''];
    const c = p[lang] || p.zh;
    return [c.name, p.code];
  }
  return [key, ''];
}
const anchorsUI = {
  ready: false, items: [], box: $('#anchors'), v: new Float32Array(4),
  build(F) {
    this.box.textContent = ''; this.items = [];
    SCENES.forEach((S, si) => {
      if (S.id === 'critical' || S.id === 'ignite' || S.id === 'blog') return;
      F.pats[S.pat].anchors.forEach((a) => {
        const el = document.createElement('div');
        el.className = 'anc ' + a.cls;
        el.innerHTML = '<i></i><span class="ln"></span><span class="tx"><b></b><small></small></span>';
        if (a.cls.includes('tower')) {
          const g = +a.key.slice(2);
          el.addEventListener('mouseenter', () => setHover(g, 'tower'));
          el.addEventListener('mouseleave', () => setHover(-1));
          el.addEventListener('click', () => { if (TOOLS[g]) openDrawer(TOOLS[g].id); });
        } else if (a.cls.includes('island')) {
          const k = +a.key.slice(2);
          el.addEventListener('mouseenter', () => dir.islandHot(k));
          el.addEventListener('click', () => { const p = ALL_PRODUCTS[k]; if (p && p.href) location.href = p.href; });
        }
        this.box.appendChild(el);
        this.items.push({ el, a, si, on: false, g: a.cls.includes('tower') ? +a.key.slice(2) : -1 });
      });
    });
    this.ready = true;
    this.relabel();
  },
  relabel() {
    this.items.forEach((it) => { const [t, s] = labelFor(it.a.key); it.el.querySelector('b').textContent = t; it.el.querySelector('small').textContent = s; });
  },
  project(p, out) {
    const m = VP, x = p[0], y = p[1], z = p[2];
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw < 0.1) return false;
    out[0] = (cx / cw * 0.5 + 0.5) * innerWidth; out[1] = (0.5 - cy / cw * 0.5) * innerHeight;
    return out[0] > -40 && out[0] < innerWidth + 40 && out[1] > -40 && out[1] < innerHeight + 40;
  },
  update(active, since) {
    const v = this.v;
    for (const it of this.items) {
      let show = it.si === active && since > 0.6 && !drawerId;
      if (show) {
        const p = [it.a.p[0], it.a.p[1] + (it.g >= 0 && it.g === dir.hover ? 0.7 : 0), it.a.p[2]];
        if (field && it.a.key.startsWith('tw')) p[1] = Math.max(p[1], 0.4);
        show = this.project(p, v);
        if (show) it.el.style.transform = 'translate3d(' + v[0].toFixed(1) + 'px,' + v[1].toFixed(1) + 'px,0)';
        if (show && it.g >= 0 && it.g === dir.hover) tip.place(v[0], v[1]);
      }
      if (show !== it.on) { it.on = show; it.el.classList.toggle('on', show); }
    }
  },
  hit(key, dur = 0.8) {
    this.items.forEach((it) => {
      if (it.a.key !== key || it.si !== dir.scene) return;
      it.el.classList.add('hit');
      clearTimeout(it.tm);
      it.tm = setTimeout(() => it.el.classList.remove('hit'), dur * 1000);
    });
  },
};

const tip = {
  el: $('#tip'), g: -1,
  show(g) {
    this.g = g;
    if (g < 0 || !TOOLS[g]) { this.el.classList.remove('on'); return; }
    const c = pc(TOOLS[g]);
    this.el.querySelector('.tn').textContent = c.name;
    this.el.querySelector('.tr').textContent = c.role;
    this.el.querySelector('.ts').textContent = c.summary;
    this.el.querySelector('.tk').textContent = tr('tip.click');
    this.el.classList.add('on');
  },
  place(x, y) {
    if (this.g < 0) return;
    const w = 280;
    this.el.style.left = clamp(x - w / 2, 12, innerWidth - w - 12) + 'px';
    this.el.style.top = clamp(y + 70, 80, innerHeight - 230) + 'px';
  },
};
function setHover(g, src) {
  if (g === dir.hover && src === dir.hoverSrc) return;
  dir.hover = g; dir.hoverSrc = g < 0 ? '' : src;
  $$('#chips .chip').forEach((c) => c.classList.toggle('on', +c.dataset.g === g));
  anchorsUI.items.forEach((it) => it.el.classList.toggle('hl', it.g >= 0 && it.g === g));
  tip.show(SCENES[dir.scene] && SCENES[dir.scene].id === 'open-source' && !COARSE ? g : -1);
  dirty = true;
}

/* ---------- particles ---------- */
const fx = {
  sparks(i, e) {
    if (!R || REDUCED) return;
    const F = field, n = e > 1 ? 3 : 1;
    for (let k = 0; k < n; k++) {
      R.spawn(1, F.x[i] + (rnd() - 0.5) * F.s, F.h[i] + 0.05, F.z[i] + (rnd() - 0.5) * F.s,
        (rnd() - 0.5) * 2.6, 2.2 + rnd() * 3.4 * Math.min(e, 1.6), (rnd() - 0.5) * 2.6, clock, 0.45 + rnd() * 0.6, 0.15 + rnd() * 0.1);
    }
  },
  ember(i) {
    const F = field;
    R.spawn(0, F.x[i] + (rnd() - 0.5) * F.s, F.h[i] + 0.05, F.z[i] + (rnd() - 0.5) * F.s, (rnd() - 0.5) * 1.8, 0.5 + rnd() * 0.9, (rnd() - 0.5) * 1.8, clock, 1.5 + rnd() * 1.5, 0.1 + rnd() * 0.09);
  },
  neutron(ox, oy, oz, vx, vy, vz, T) {
    if (!R || REDUCED) return;
    R.spawn(2, ox, oy, oz, vx, vy, vz, clock, T, 0.36);
    for (let k = 1; k <= 5; k++) R.spawn(3, ox, oy, oz, vx, vy, vz, clock + k * 0.024, T, 0.3 - k * 0.035);
  },
  ring(x, y, z, n = 56, sp = 7) {
    if (!R || REDUCED) return;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + rnd() * 0.1, s = sp * (0.8 + rnd() * 0.4);
      R.spawn(1, x, y, z, Math.cos(a) * s, 1.5 + rnd() * 2.5, Math.sin(a) * s, clock, 0.6 + rnd() * 0.3, 0.2);
    }
  },
};

/* ---------- director ---------- */
const dir = {
  blastStart: -99, blastPhase: '',
  scene: -1, since: 0, tok: 0, amb: 0, neut: 0, hover: -1, hoverSrc: '', coreVis: 0, pulse: 0, flash: 0, shake: 0, sweep: 0, sweepK: 0, lastUser: -99, lastAuto: 0,
  corePos(out) {
    const y = lerp(-9.5, 3.5, smooth(clamp(this.coreVis, 0, 1))) + Math.sin(clock * 0.9) * 0.15;
    out[0] = 0; out[1] = y; out[2] = 0;
    return out;
  },
  origin(i) {
    const F = field, P = F.pats[SCENES[i].pat], a = P.anchors;
    const find = (k) => { const x = a.find((q) => q.key === k); return x ? [x.p[0], x.p[2]] : [0, 0]; };
    switch (SCENES[i].id) {
      case 'iom': return find('trig');
      case 'cairn': return find('goal');
      default: return [0, 0];
    }
  },
  enter(i, opt = {}) {
    const prev = this.scene, F = field;
    this.scene = i; this.since = 0;
    this.blastStart = -99; this.flash = 0; this.shake = 0;
    this.setBlastPhase('ready');
    $('#igniteBtn2').disabled = false;
    const tok = ++this.tok, S = SCENES[i];
    const [ox, oz] = opt.origin || this.origin(i);
    const pg = { speed: opt.speed || 36 };
    if (prev >= 0 && SCENES[prev].core && !S.core) pg.hold = [9.5, 1.0];
    if (S.core && prev >= 0) pg.speed = 30;
    if (opt.instant) F.reset(S.pat); else F.program(S.pat, ox, oz, pg);
    this.sweepK = 0;
    if (S.id === 'critical' && !REDUCED) {
      F.after(opt.instant ? 0.75 : 1.35, () => { if (tok === this.tok && field === F) this.supercritical(); });
    } else if (S.id === 'critical') {
      for (let j = 0; j < F.N; j++) F.heat[j] = 1.5 * Math.exp(-Math.hypot(F.x[j], F.z[j]) / 22);
    }
    $$('.links a[data-sc]').forEach((a) => a.classList.toggle('on', +a.dataset.sc === i));
    $$('#rail button').forEach((b, k) => b.classList.toggle('on', k === i));
    const showHud = i === 0 || S.id === 'critical';
    hud.el.classList.toggle('min', !showHud);
    hud.el.classList.toggle('off', !showHud);
    tip.show(S.id === 'open-source' && !COARSE ? this.hover : -1);
    dirty = true;
  },
  loop(tok, first, every, fn) {
    const run = () => { if (tok !== this.tok || REDUCED) return; fn(); field.after(every, run); };
    field.after(first, run);
  },
  burst(list, e, at, m = M_SCRIPT) { list.forEach((i) => field.hit(i, e, m, at + rnd() * 0.06)); },
  run(seg, at, v) { seg.forEach((o) => field.hit(o.i, 0.9, M_SCRIPT, at + o.s / v)); return at + seg.len / v; },
  later(key, at) { field.after(at, () => anchorsUI.hit(key)); },
  chainPulse() {
    const M = field.pats[3].meta, v = 15;
    this.burst(M.nodes[0], 1.15, 0); this.later('trig', 0);
    const t1 = this.run(M.segs[0], 0.25, v);
    this.burst(M.nodes[1], 1.15, t1); this.later('s1', t1);
    const tb = this.run(M.bra, t1 + 0.1, v);
    this.burst(M.subNode, 1.1, t1 + 0.1 + M.bra.len / v / 2); this.later('s1b', t1 + 0.1 + M.bra.len / v / 2);
    const t2 = Math.max(this.run(M.segs[1], t1 + 0.1, v), tb);
    this.burst(M.nodes[2], 1.15, t2); this.later('s2', t2);
    const t3 = this.run(M.segs[2], t2 + 0.1, v);
    this.burst(M.nodes[3], 1.15, t3); this.burst(M.gate, 1.1, t3 + 0.15); this.later('s3', t3);
    const t4 = this.run(M.segs[3], t3 + 0.8, v);
    this.burst(M.nodes[4], 1.6, t4); this.later('s4', t4);
    field.after(t4, () => { const i = M.nodes[4][M.nodes[4].length >> 1]; fx.ring(field.x[i], 1.4, field.z[i], 40, 5); });
  },
  treePulse() {
    const M = field.pats[4].meta, v = 13;
    this.burst(M.nGoal, 1.2, 0); this.later('goal', 0);
    const t0 = this.run(M.trunk, 0.2, v);
    const tH = M.br.map((b, k) => { const tt = this.run(b, t0, v); this.burst(M.nH[k], 1.1, tt); this.later('h' + (k + 1), tt); return tt; });
    M.twigs.slice(0, 3).forEach((tw, k) => this.run(tw, tH[k] + 0.1, v));
    M.prune.forEach((b, k) => { const tt = this.run(b, tH[k] + 0.3, v); this.burst(M.nX[k], 1.2, tt); this.later('x' + (k + 1), tt); });
    const tv = this.run(M.win, tH[2] + 0.3, v);
    this.burst(M.nV, 1.2, tv); this.later('ver', tv);
    this.run(M.twigs[3], tv + 0.1, v);
    const te = this.run(M.fin, tv + 0.35, v);
    this.burst(M.nE, 1.7, te); this.later('end', te);
    field.hit(M.nE[M.nE.length >> 1], 1.1, M_NEUT, te + 0.08);
  },
  logEvent(d) {
    if (!field || SCENES[this.scene].id !== 'log') return;
    const node = field.pats[6].meta.nodes[d.node];
    if (!node) return;
    const [x, z] = node.p, T = 0.45;
    if (d.node !== 'loop') this.fly(0, 1.6, 0, x, 1.2, z, T);
    this.burst(node.list, d.cls === 'drop' ? 1.2 : 1.05, d.node === 'loop' ? 0 : T);
    this.later('lg_' + d.node, d.node === 'loop' ? 0 : T);
    if (d.cls === 'done') field.hit(node.list[node.list.length >> 1], 1.15, M_NEUT, T + 0.05);
  },
  fly(ox, oy, oz, tx, ty, tz, T) {
    const vx = (tx - ox) / T, vy = (ty - oy + 3 * T * T) / T, vz = (tz - oz) / T;
    fx.neutron(ox, oy, oz, vx, vy, vz, T);
  },
  neutron() {
    const F = field, P = F.pats[2];
    let i;
    if (rnd() < 0.65 && P.meta.targets.length) i = P.meta.targets[(rnd() * P.meta.targets.length) | 0];
    else { const a = rnd() * Math.PI * 2, r = 9 + rnd() * 22; i = F.nearest(Math.cos(a) * r, Math.sin(a) * r); }
    if (i < 0) return;
    const cp = this.corePos([0, 0, 0]), tx = F.x[i], ty = F.h[i] + 0.1, tz = F.z[i];
    let dx = tx - cp[0], dz = tz - cp[2];
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const ox = cp[0] + dx * 3.3, oy = cp[1] + (rnd() - 0.3) * 0.8, oz = cp[2] + dz * 3.3;
    const T = 0.45 + Math.hypot(tx - ox, ty - oy, tz - oz) / 34;
    this.fly(ox, oy, oz, tx, ty, tz, T);
    F.hit(i, 1.0, M_NEUT, T);
    shell.kick(0.6);
    this.pulse = Math.min(1.5, this.pulse + 0.35);
  },
  ambient(S) {
    const F = field, P = F.pats[S.pat], pick = (l) => (l && l.length ? l[(rnd() * l.length) | 0] : -1);
    switch (S.id) {
      case 'ignite': case 'critical': F.hit(pick(P.meta.fuel), 0.85, M_AMB); break;
      case 'open-source': { const tw = pick(P.meta.towers.map((t, k) => k)); if (tw >= 0) F.hit(pick(P.meta.towers[tw].list), 0.9, M_AMB); break; }
      case 'products': { const is = P.meta.isl[(rnd() * P.meta.isl.length) | 0]; if (is) F.hit(pick(is.list), 0.8, M_AMB); break; }
      case 'blog': F.hit(pick(P.meta.rings[(rnd() * P.meta.rings.length) | 0]), 0.6, M_AMB); break;
      default: { const i = (rnd() * F.N) | 0; if (F.fuelT[i] > 0.3) F.hit(i, 0.75, M_AMB); }
    }
  },
  ignite(x, z, big) {
    if (!field) return;
    const i = field.nearest(x, z);
    this.lastUser = clock;
    field.ignite(i, M_USER, big ? 1.7 : 1.5);
    this.flash = Math.max(this.flash, big ? 0.45 : 0.22); this.shake = Math.max(this.shake, big ? 0.7 : 0.35);
    if (i >= 0) fx.ring(field.x[i], field.h[i] + 0.3, field.z[i]);
    hud.hint.classList.add('gone');
    dirty = true;
  },
  supercritical() {
    if (!field || REDUCED || SCENES[this.scene]?.id !== 'critical' || clock - this.blastStart < 7) return;
    const F = field, tok = this.tok;
    this.blastStart = clock;
    this.lastUser = clock;
    this.setBlastPhase('charging');
    $('#igniteBtn2').disabled = true;
    F.after(0.8, () => {
      if (tok !== this.tok || field !== F) return;
      F.refr.fill(0);
      F.ignite(F.nearest(0, 0), M_SUPER, 2.0);
      const w = F.W * 0.22;
      F.after(0.14, () => {
        if (tok !== this.tok || field !== F) return;
        F.ignite(F.nearest(-w, 0), M_SUPER, 1.75);
        F.ignite(F.nearest(w, 0), M_SUPER, 1.75);
      });
      this.flash = 1.15; this.shake = 1.15;
      fx.ring(0, 1.2, 0, 110, 13);
      fx.ring(0, 1.8, 0, 64, 22);
      this.setBlastPhase('blast');
    });
    hud.hint.classList.add('gone');
    dirty = true;
  },
  setBlastPhase(phase) {
    this.blastPhase = phase;
    const status = $('#criticalStatus');
    status.dataset.t = 'crit.' + phase;
    status.textContent = tr(status.dataset.t);
    $('#critical').dataset.detonation = phase;
  },
  pulseTower(g) {
    if (!field || SCENES[this.scene].id !== 'open-source') return;
    const tw = field.pats[5].meta.towers[g];
    if (tw) { this.burst(tw.list, 1.3, 0); fx.ring(tw.c[0], tw.top + 0.4, tw.c[1], 24, 3.5); }
  },
  islandHot(k) {
    if (!field || SCENES[this.scene].id !== 'products') return;
    const is = field.pats[7].meta.isl[k];
    if (is) { field.ignite(is.list[0], M_AMB, 1.25); this.burst(is.list.slice(0, 7), 1.25, 0); anchorsUI.hit('ex' + k); }
  },
  update(dt) {
    const F = field;
    if (this.scene < 0) return;
    const S = SCENES[this.scene];
    this.since += dt;
    const blastAge = clock - this.blastStart - 0.8;
    if (S.id === 'critical' && !REDUCED && blastAge >= 0 && blastAge < 4) {
      const radius = blastAge * 38, previous = Math.max(0, blastAge - dt) * 38;
      for (let j = 0; j < F.N; j++) {
        const distance = Math.hypot(F.x[j], F.z[j]);
        if (distance >= previous && distance < radius) {
          F.heat[j] = Math.max(F.heat[j], 2.2 - distance / F.W);
          F.v[j] += 16 * Math.exp(-distance / F.W);
        }
      }
    }
    if (S.id === 'critical' && this.blastPhase === 'blast' && blastAge >= 6.2) {
      this.setBlastPhase('settled');
      $('#igniteBtn2').disabled = false;
    }
    if (!REDUCED) {
      this.amb += S.amb * dt;
      while (this.amb >= 1) { this.amb -= 1; this.ambient(S); }
    }
    // hero: an occasional self-started cascade when nobody is clicking
    if ((S.id === 'ignite' || S.id === 'critical') && !REDUCED && this.since > 3.5 && clock - this.lastUser > 8 && clock - this.lastAuto > 7.5) {
      this.lastAuto = clock;
      const l = F.pats[1].meta.fuel;
      if (l.length) F.ignite(l[(rnd() * l.length) | 0], M_NEUT, 1.35);
    }
    const want = S.core && (this.since > 0.45 || REDUCED) ? 1 : 0;
    this.coreVis = REDUCED ? want : this.coreVis + (want - this.coreVis) * (1 - Math.exp(-dt * (want ? 1.3 : 2.8)));
    shell.open = 0.32 + Math.sin(clock * 0.7) * 0.14 + this.pulse * 0.08;
    if (S.core && this.coreVis > 0.7 && !REDUCED) {
      this.neut += dt * 5.5;
      while (this.neut >= 1) { this.neut -= 1; this.neutron(); }
      if (rnd() < dt * 2.2) shell.kick(1);
    }
    this.pulse *= Math.exp(-dt * 2.4);
    if (S.id === 'blog' && !REDUCED) {
      const sw = F.pats[6].meta.sweep, a = ((clock * 1.15) % (Math.PI * 2)) - Math.PI;
      if (a < this.sweep) this.sweepK = 0;
      this.sweep = a;
      while (this.sweepK < sw.length && sw[this.sweepK][1] <= a) { const i = sw[this.sweepK][0]; if (F.heat[i] < 0.5 && F.cur[i] === 6) F.heat[i] = 0.5; this.sweepK++; }
    }
    if (this.hover >= 0 && S.id === 'open-source') {
      const tw = F.pats[5].meta.towers[this.hover];
      if (tw) tw.list.forEach((i) => { if (F.heat[i] < 0.5) F.heat[i] = 0.5; });
    }
    this.flash *= Math.exp(-dt * 4.5);
    this.shake *= Math.exp(-dt * 3.5);
    if (!REDUCED) for (let k = 0; k < 28; k++) { const i = (Math.random() * F.N) | 0; if (F.heat[i] > 0.8 && Math.random() < 0.25) fx.ember(i); }
  },
};

/* ---------- scroll → scene ---------- */
let centers = [];
function measure() { centers = secs.map((s) => { const r = s.getBoundingClientRect(); return r.top + scrollY + r.height / 2; }); }
function scenePos() {
  const v = scrollY + innerHeight / 2;
  if (!centers.length || v <= centers[0]) return [0, 0];
  for (let i = 0; i < centers.length - 1; i++) if (v < centers[i + 1]) return [i, (v - centers[i]) / (centers[i + 1] - centers[i])];
  return [centers.length - 1, 0];
}

/* ---------- camera ---------- */
const VP = M4.create(), PM = M4.create(), VM = M4.create();
const cam = { t: [0, 0, 0], yaw: 0, pitch: 1, dist: 120, fov: 0.5, shift: [0, 0], eye: [0, 0, 0], F: [0, 0, -1], Rt: [1, 0, 0], U: [0, 1, 0], tanX: 1, tanY: 1, ready: false };
const camGoal = { t: [0, 0, 0], yaw: 0, pitch: 1, dist: 120, fov: 0.5, shift: [0, 0] };
const lookNow = Object.assign({}, LOOK0, { fog: [60, 0.014] });
const mouse = { x: 0, y: 0, sx: 0, sy: 0, cx: -1, cy: -1, on: false, w: 0 };
function keyOf(S, aspect) {
  const k = S[layout === 'narrow' ? 'n' : 'w'], fov = k.fov * DEG;
  const tanY = Math.tan(fov / 2), tanX = tanY * aspect;
  const d = Math.max(k.fit[0] ? k.fit[0] / 2 / tanX : 0, k.fit[1] ? k.fit[1] / 2 / tanY : 0, 10);
  return { t: k.t, yaw: k.yaw * DEG, pitch: k.pitch * DEG, dist: d, fov, shift: k.shift };
}
function setGoal(i, f, aspect) {
  const a = keyOf(SCENES[i], aspect), b = keyOf(SCENES[Math.min(i + 1, SCENES.length - 1)], aspect);
  const e = smooth(clamp((f - 0.2) / 0.6, 0, 1));
  for (let k = 0; k < 3; k++) camGoal.t[k] = lerp(a.t[k], b.t[k], e);
  camGoal.yaw = lerp(a.yaw, b.yaw, e); camGoal.pitch = lerp(a.pitch, b.pitch, e);
  camGoal.dist = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), e));
  camGoal.fov = lerp(a.fov, b.fov, e);
  camGoal.shift[0] = lerp(a.shift[0], b.shift[0], e); camGoal.shift[1] = lerp(a.shift[1], b.shift[1], e);
  const la = SCENES[i].look, lb = SCENES[Math.min(i + 1, SCENES.length - 1)].look;
  for (const k of Object.keys(LOOK0)) {
    if (k === 'fog') { lookNow.fog[0] = lerp(la.fog[0], lb.fog[0], e); lookNow.fog[1] = lerp(la.fog[1], lb.fog[1], e); }
    else lookNow[k] = lerp(la[k], lb[k], e);
  }
}
function updateCamera(dt, aspect) {
  const k = cam.ready && !REDUCED ? 1 - Math.exp(-dt * 3.2) : 1;
  for (let j = 0; j < 3; j++) cam.t[j] += (camGoal.t[j] - cam.t[j]) * k;
  cam.yaw += (camGoal.yaw - cam.yaw) * k; cam.pitch += (camGoal.pitch - cam.pitch) * k;
  cam.dist = Math.exp(lerp(Math.log(cam.dist), Math.log(camGoal.dist), k));
  cam.fov += (camGoal.fov - cam.fov) * k;
  cam.shift[0] += (camGoal.shift[0] - cam.shift[0]) * k; cam.shift[1] += (camGoal.shift[1] - cam.shift[1]) * k;
  cam.ready = true;
  const mk = 1 - Math.exp(-dt * 2.5);
  mouse.sx += ((REDUCED || COARSE ? 0 : mouse.x) - mouse.sx) * mk; mouse.sy += ((REDUCED || COARSE ? 0 : mouse.y) - mouse.sy) * mk;
  const drift = REDUCED ? 0 : 1;
  const yaw = cam.yaw + (mouse.sx * 2.2 + Math.sin(clock * 0.06) * 1.1 * drift) * DEG;
  const pitch = clamp(cam.pitch + (mouse.sy * 1.3 + Math.sin(clock * 0.045) * 0.6 * drift) * DEG, 6 * DEG, 85 * DEG);
  const sh = dir.shake * cam.dist * 0.0025;
  const t = [cam.t[0] + (Math.random() - 0.5) * sh, cam.t[1] + (Math.random() - 0.5) * sh, cam.t[2] + (Math.random() - 0.5) * sh];
  const cp = Math.cos(pitch);
  cam.eye[0] = t[0] + cam.dist * Math.sin(yaw) * cp; cam.eye[1] = t[1] + cam.dist * Math.sin(pitch); cam.eye[2] = t[2] + cam.dist * Math.cos(yaw) * cp;
  M4.persp(PM, cam.fov, aspect, 0.5, 900);
  PM[8] = -cam.shift[0]; PM[9] = -cam.shift[1];
  M4.lookAt(VM, cam.eye, t, [0, 1, 0]);
  M4.mul(VP, PM, VM);
  cam.F = v3.norm(v3.sub(t, cam.eye)); cam.Rt = v3.norm(v3.cross(cam.F, [0, 1, 0])); cam.U = v3.cross(cam.Rt, cam.F);
  cam.tanY = Math.tan(cam.fov / 2); cam.tanX = cam.tanY * aspect;
}
function pick(clientX, clientY, planeY) {
  const nx = (clientX / innerWidth) * 2 - 1 - cam.shift[0], ny = 1 - (clientY / innerHeight) * 2 - cam.shift[1];
  const d = v3.norm(v3.add(cam.F, v3.add(v3.mul(cam.Rt, nx * cam.tanX), v3.mul(cam.U, ny * cam.tanY))));
  if (d[1] > -1e-3) return null;
  const s = (planeY - cam.eye[1]) / d[1];
  return [cam.eye[0] + d[0] * s, cam.eye[2] + d[2] * s];
}

/* ---------- frame ---------- */
const fr = {
  vp: VP, cam: cam.eye, camF: [0, 0, -1], camR: [1, 0, 0], camU: [0, 1, 0], tanX: 1, tanY: 1, shift: cam.shift,
  time: 0, fog: [60, 0.014], key: 0.8, coreP: [0, -20, 0], coreI: 0, coreOn: false, coreM: M4.create(), plasmaM: M4.create(),
  rings: [{ m: M4.create(), rad: [4.3, 0.26] }, { m: M4.create(), rad: [5.3, 0.16] }], ringI: 0,
  cursor: [0, 0, 0, 0], hover: -10, px: 800, dust: 0.5, dustC: [0, 4, 0], dustBox: [90, 16, 60],
  bloom: 0.9, expo: 1, tilt: 1, tiltY: 0.5, flash: 0, ca: 0.3, grain: 0.03, vig: 0.85, thresh: 0.9,
  blast: [0.5, 0.65, 0, 0],
};
let dirty = true;
function frameUniforms() {
  const [W, H] = R.size;
  fr.camF = cam.F; fr.camR = cam.Rt; fr.camU = cam.U; fr.tanX = cam.tanX; fr.tanY = cam.tanY; fr.cam = cam.eye;
  fr.time = clock; fr.fog = lookNow.fog; fr.key = lookNow.key;
  dir.corePos(fr.coreP);
  fr.coreOn = dir.coreVis > 0.01;
  fr.coreI = smooth(clamp(dir.coreVis, 0, 1)) * (0.85 + dir.pulse * 0.35 + Math.sin(clock * 3.1) * 0.05);
  if (fr.coreOn) {
    M4.compose(fr.coreM, fr.coreP, clock * 0.21, 0.35 + Math.sin(clock * 0.17) * 0.25, 0.12, 3.2);
    M4.compose(fr.plasmaM, fr.coreP, -clock * 0.3, 0.2, 0, 3.2 * 0.8);
    M4.compose(fr.rings[0].m, fr.coreP, clock * 0.32, 1.25, 0.25, 1);
    M4.compose(fr.rings[1].m, fr.coreP, -clock * 0.22 + 1.2, 1.9, -0.4, 1);
    fr.ringI = smooth(clamp(dir.coreVis, 0, 1));
  } else fr.ringI = 0;
  mouse.w += ((mouse.on && !REDUCED ? 1 : 0) - mouse.w) * 0.12;
  if (mouse.w > 0.01) {
    const p = pick(mouse.cx, mouse.cy, 0.6);
    if (p) { fr.cursor[0] = p[0]; fr.cursor[2] = p[1]; }
  }
  fr.cursor[3] = mouse.w;
  fr.hover = SCENES[dir.scene] && SCENES[dir.scene].id === 'open-source' && dir.hover >= 0 ? dir.hover : -10;
  fr.px = H / (2 * Math.tan(cam.fov / 2));
  fr.dust = REDUCED ? 0 : lookNow.dust;
  fr.dustC[0] = cam.t[0]; fr.dustC[1] = cam.t[1] + 5; fr.dustC[2] = cam.t[2];
  fr.bloom = lookNow.bloom; fr.expo = lookNow.expo; fr.tilt = lookNow.tilt; fr.tiltY = 0.5 + cam.shift[1] * 0.5;
  fr.flash = dir.flash * 0.6; fr.ca = lookNow.ca + dir.flash * 2.5; fr.grain = lookNow.grain; fr.vig = lookNow.vig; fr.thresh = lookNow.thresh;
  const age = clock - dir.blastStart - 0.8;
  fr.blast[2] = age;
  fr.blast[3] = !REDUCED && SCENES[dir.scene]?.id === 'critical' && age >= -0.8 && age < 7 ? 1 : 0;
  if (fr.blast[3]) {
    const position = [0, 0];
    anchorsUI.project([0, 1.2, 0], position);
    fr.blast[0] = position[0] / innerWidth; fr.blast[1] = 1 - position[1] / innerHeight;
  }
  return fr;
}

const perf = { acc: 0, n: 0, warm: 2.5, last: 0 };
function sizeRenderer() {
  if (!R) return;
  const T = TIERS[tier];
  let dpr = Math.min(devicePixelRatio || 1, T.dpr);
  const px = innerWidth * innerHeight * dpr * dpr;
  if (px > T.px) dpr *= Math.sqrt(T.px / px);
  const msaa = params.get('msaa') !== null ? +params.get('msaa') : T.msaa;
  const tilt = params.get('tilt') !== null ? params.get('tilt') !== '0' : T.tilt;
  const changed = R.resize(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr), msaa, T.bloom, tilt);
  dirty = true;
  if (changed && field && shell && !lost && cam.ready) {
    const aspect = innerWidth / innerHeight;
    const [si, sf] = scenePos();
    setGoal(si, sf, aspect);
    updateCamera(0, aspect);
    R.render(frameUniforms(), field, shell);
  }
}
function rebuildField() {
  const sc = dir.scene;
  field = buildField();
  field.reset(sc >= 0 ? SCENES[sc].pat : 0);
  R.setField(field);
  anchorsUI.build(field);
  hud.cells.textContent = field.N.toLocaleString('en-US');
  if (sc >= 0) dir.enter(sc, { instant: true });
}
function downgrade() {
  if (tier >= TIERS.length - 1) return;
  const g0 = TIERS[tier].grid;
  tier++;
  root.classList.toggle('glass', TIERS[tier].glass);
  if (TIERS[tier].grid !== g0) rebuildField();
  sizeRenderer();
  perf.warm = 2;
}

let lastNow = 0, activeScene = -1;
function step(dt, draw) {
  clock += dt;
  const aspect = innerWidth / innerHeight;
  const [si, sf] = scenePos();
  setGoal(si, sf, aspect);
  const act = sf < 0.5 ? si : Math.min(si + 1, SCENES.length - 1);
  if (dir.scene >= 0 && act !== dir.scene) dir.enter(act);
  dir.update(dt);
  field.update(dt);
  shell.update(dt);
  updateCamera(dt, aspect);
  tickLog(dt);
  tickHud(dt, field, clock);
  if (draw) {
    R.render(frameUniforms(), field, shell);
    anchorsUI.update(dir.scene, dir.since);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (lost) return;
  const raw = lastNow ? (now - lastNow) / 1000 : 1 / 60;
  lastNow = now;
  const dt = clamp(raw, 0, 0.05);
  tickReticle();
  if (REDUCED) {
    if (!dirty && dir.scene === activeScene) return;
    activeScene = dir.scene; dirty = false;
    field.instant = true;
    step(0, true);
    return;
  }
  step(dt, true);
  if (!tierLocked && raw < 0.25) {
    perf.warm -= raw;
    if (perf.warm <= 0) {
      perf.acc += raw; perf.n++;
      if (perf.n >= 90) {
        const avg = perf.acc / perf.n;
        perf.acc = 0; perf.n = 0;
        if (avg > 1 / 38) downgrade();
      }
    }
  }
}

/* ==========================================================================
   8. Boot & wiring
   ========================================================================== */
function bindUI() {
  $$('.lang button').forEach((b) => b.addEventListener('click', (e) => {
    if (b.dataset.lang === lang) return;
    lang = b.dataset.lang;
    if (e && e.isTrusted) {
      try { localStorage.setItem('cr-lang', lang); localStorage.setItem('cr-sustain-lang', lang); } catch (_) { /* ignore */ }
    }
    renderCopy();
    measure();
  }));
  $$('.links a').forEach((a) => a.addEventListener('mouseenter', () => scramble(a, 380)));
  $$('a[href^="#"]').forEach((a) => {
    if (a.classList.contains('skip')) return;
    a.addEventListener('click', (e) => {
      const idx = a.dataset.sc !== undefined ? +a.dataset.sc : sceneIndexFromHash(a.getAttribute('href'));
      if (idx >= 0 && secs[idx]) {
        e.preventDefault();
        goTo(idx, true);
      }
    });
  });
  addEventListener('hashchange', () => {
    const idx = sceneIndexFromHash();
    if (idx >= 0) goTo(idx, false);
  });
  $('#igniteBtn').addEventListener('click', () => { if (field) dir.ignite(0, 0, true); });
  if ($('#igniteBtn2')) $('#igniteBtn2').addEventListener('click', () => dir.supercritical());
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openDrawer(b.dataset.open, b)));
  $('#drClose').addEventListener('click', closeDrawer);
  $('#scrim').addEventListener('click', closeDrawer);
  $('#drPrev').addEventListener('click', () => stepDrawer(-1));
  $('#drNext').addEventListener('click', () => stepDrawer(-1 * -1));
  document.addEventListener('keydown', (e) => {
    if (!drawerId) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); }
    else if (e.key === 'ArrowRight') stepDrawer(1);
    else if (e.key === 'ArrowLeft') stepDrawer(-1);
    else if (e.key === 'Tab') {
      const f = $$('#drawer button, #drawer a').filter((el) => el.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1;
    mouse.cx = e.clientX; mouse.cy = e.clientY;
    reticle.tx = e.clientX; reticle.ty = e.clientY;
    const ui = isUI(e.target) || !!drawerId;
    mouse.on = !ui && e.pointerType === 'mouse';
    const mode = drawerId ? '' : ui ? 'ui' : 'field';
    if (mode !== reticle.mode) { reticle.mode = mode; reticle.el.className = 'reticle live ' + mode; }
    const isOpenSourceScene = SCENES[dir.scene] && SCENES[dir.scene].id === 'open-source';
    if (field && isOpenSourceScene && !ui && dir.hoverSrc !== 'chip') {
      const p = pick(e.clientX, e.clientY, 2.6);
      let g = -1;
      if (p) {
        let bd = 3.4 * 3.4;
        field.pats[5].meta.towers.forEach((tw, k) => { const d = (tw.c[0] - p[0]) ** 2 + (tw.c[1] - p[1]) ** 2; if (d < bd) { bd = d; g = k; } });
      }
      if (g !== dir.hover) setHover(g, 'field');
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.on = false; reticle.el.classList.remove('live'); });
  addEventListener('click', (e) => {
    if (e.button !== 0 || isUI(e.target) || drawerId || !field || !R) return;
    if (SCENES[dir.scene] && SCENES[dir.scene].id === 'open-source' && dir.hover >= 0 && dir.hoverSrc === 'field') { openDrawer(TOOLS[dir.hover].id); return; }
    const p = pick(e.clientX, e.clientY, 0.6);
    if (p) dir.ignite(p[0], p[1]);
  });
  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      measure();
      if (!R) return;
      const L = computeLayout();
      if (L !== layout) { layout = L; rebuildField(); }
      sizeRenderer();
    }, 120);
  });
  addEventListener('scroll', () => { dirty = true; $('.scroll-cue').style.opacity = scrollY > 40 ? '0' : ''; }, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe($('main'));
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => hud.el.classList.toggle('foot-on', e[0].isIntersecting)).observe($('.foot'));
  mqReduced.addEventListener && mqReduced.addEventListener('change', () => location.reload());
}

function bootSequence(done) {
  const box = $('#bootLines'), bar = $('#bootBar'), L = tr('boot');
  const vals = [field.N.toLocaleString('en-US'), '×' + (field.pats[2].meta.targets.length ? 6 : 0), 'k = 1.000', ''];
  let k = 0;
  const tick = () => {
    if (k < L.length) {
      const p = document.createElement('p');
      p.innerHTML = '&gt; <span></span> <b></b> <em></em>';
      p.children[0].textContent = L[k]; p.children[1].textContent = vals[k]; p.children[2].textContent = k < L.length - 1 ? 'OK' : '▲';
      box.appendChild(p);
      bar.style.width = ((k + 1) / L.length * 100) + '%';
      k++;
      setTimeout(tick, 210);
    } else setTimeout(done, 180);
  };
  tick();
}

function init3D() {
  if (params.has('nogl')) return false;
  const q = params.get('tier');
  if (q !== null && /^[0-4]$/.test(q)) { tier = +q; tierLocked = true; } else tier = pickTier();
  layout = computeLayout();
  try { R = createRenderer($('#gl'), TIERS[tier]); } catch (e) { console.warn('[reactor] webgl init failed', e); R = null; }
  if (!R) return false;
  if (!tierLocked && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(R.info())) tier = 4;
  root.classList.toggle('glass', TIERS[tier].glass);
  field = buildField();
  field.reset(0);
  R.setField(field);
  shell = new Shell(R.tiles);
  anchorsUI.build(field);
  hud.cells.textContent = field.N.toLocaleString('en-US');
  sizeRenderer();
  const cv = $('#gl');
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    root.classList.add('no-gl');
  });
  cv.addEventListener('webglcontextrestored', () => {
    try {
      if (!tierLocked && tier < 3) tier = 3;
      root.classList.toggle('glass', TIERS[tier].glass);
      R = createRenderer(cv, TIERS[tier]);
      if (R) {
        R.setField(field);
        lost = false;
        root.classList.remove('no-gl');
        sizeRenderer();
        return;
      }
    } catch (e) { /* fallback to reload */ }
    location.reload();
  });
  return true;
}

async function boot() {
  root.classList.add('booting');
  await loadData();
  renderCopy();
  refreshLiveMeta();
  observeReveals();
  bindUI();
  measure();
  if (document.fonts && document.fonts.load) {
    await Promise.race([document.fonts.load('600 100px Teko'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  }
  measure();
  const hashIdx = sceneIndexFromHash();
  const ok = init3D();
  if (!ok) {
    root.classList.add('no-gl');
    root.classList.remove('booting');
    observeReveals();
    if (hashIdx >= 0) goTo(hashIdx, false, true);
    return;
  }
  if (hashIdx >= 0) {
    goTo(hashIdx, false, true);
    measure();
  }
  const [si] = scenePos();
  setGoal(si, 0, innerWidth / innerHeight);
  updateCamera(0, innerWidth / innerHeight);
  requestAnimationFrame(frame);
  const start = () => {
    $('#boot').classList.add('done');
    root.classList.remove('booting');
    if (hashIdx >= 0) {
      goTo(hashIdx, false, true);
      measure();
    }
    const [i, f] = scenePos(), act = hashIdx >= 0 ? hashIdx : (f < 0.5 ? i : i + 1);
    if (act === 0 && !REDUCED) {
      dir.enter(0, { origin: [layout === 'narrow' ? 0 : -field.W * 0.44, layout === 'narrow' ? -field.D * 0.3 : 0], speed: 44 });
      field.after(0.15, () => { const p = field.pats[1].meta.fuel; if (p.length) field.ignite(p[0], M_AMB, 1.2); });
    } else dir.enter(Math.min(act, SCENES.length - 1), { instant: REDUCED || hashIdx >= 0 });
  };
  if (REDUCED || hashIdx >= 0) start(); else bootSequence(start);
  if (DEBUG) {
    window.__rx = {
      get state() { return { tier, layout, N: field.N, scene: dir.scene, renderer: R.info(), float: R.FLOAT, size: R.size, clock, blastAge: clock - dir.blastStart, blastPhase: dir.blastPhase }; },
      step(sec = 1, dt = 1 / 30) { for (let t = 0; t < sec; t += dt) step(dt, false); step(0, true); },
      ignite: (x, z) => dir.ignite(x, z),
      supercritical: () => dir.supercritical(),
      hover: (g) => setHover(g, 'chip'),
      open: (id) => openDrawer(id),
    };
  }
}
boot();
})();
