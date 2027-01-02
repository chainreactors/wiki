// 首屏的地球和时间轴、大事件图、台账筛选。上半部分构建时也会用到，顶层不能碰 DOM
import { months, FIRST } from './months.js';
const ARROW = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5"/></svg>';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const LV = ['critical', 'high', 'medium', 'low'];
export const label = (pair, t) => t(...pair);
// 按语言挑一份：say(lang)(中文, 英文, 日文)
export const say = lang => (zh, en, ja) => lang === 'zh' ? zh : lang === 'ja' ? ja : en;
export const num = (n, lang) => n.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB');
// 大数字：[数值, 单位]
export const big = (n, lang) => { const f = (v, u) => [v >= 100 ? Math.round(v).toLocaleString('en') : String(+v.toFixed(v >= 10 ? 1 : 2)), u]; return lang !== 'en' ? n >= 1e8 ? f(n / 1e8, lang === 'ja' ? '億' : '亿') : n >= 1e4 ? f(n / 1e4, '万') : [num(n, lang), ''] : n >= 1e9 ? f(n / 1e9, 'bn') : n >= 1e6 ? f(n / 1e6, 'm') : n >= 1e4 ? f(n / 1e3, 'k') : [num(n, lang), '']; };
// 日期写法
export const md = (d, lang) => lang === 'zh' ? `${+d.slice(5, 7)} 月 ${+d.slice(8)} 日` : lang === 'ja' ? `${+d.slice(5, 7)}月${+d.slice(8)}日` : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const ymd = (d, lang) => say(lang)(`${d.slice(0, 4)} 年 ${md(d, lang)}`, `${md(d, lang)} ${d.slice(0, 4)}`, `${d.slice(0, 4)}年${md(d, lang)}`);
export const span = (a, b, lang) => a === b ? md(a, lang) : a.slice(0, 7) === b.slice(0, 7) ? say(lang)(`${md(a, lang)}至 ${+b.slice(8)} 日`, `${+a.slice(8)}–${md(b, lang)}`, `${md(a, lang)}〜${+b.slice(8)}日`) : say(lang)(`${md(a, lang)}至 ${md(b, lang)}`, `${md(a, lang)} to ${md(b, lang)}`, `${md(a, lang)}〜${md(b, lang)}`);
// “今年”从哪天算到哪天，last 是统计截止那天。新的一年满 30 天以前先用上一年全年，不然今年的数比近 30 天还小。首屏的数、图、名单筛选和损失合计都用这一处
export const yearOf = last => { const y = +last.slice(0, 4); return Date.parse(last) - Date.parse(`${y}-01-01`) >= 29 * 864e5 ? { year: y, from: `${y}-01-01`, to: last } : { year: y - 1, from: `${y - 1}-01-01`, to: `${y - 1}-12-31` }; };
// 名单“披露时间”选的那一档从哪天到哪天，和首屏的统计区间一致，都截止到昨天
const PAIR = /^\d{4}-\d\d-\d\d~\d{4}-\d\d-\d\d$/;
export const within = (d, last) => { if (PAIR.test(d)) return d.split('~'); if (d === 'y') { const y = yearOf(last); return [y.from, y.to]; } return [new Date(Date.parse(last) - (d - 1) * 864e5).toISOString().slice(0, 10), last]; };
const tight = s => s.replaceAll(' ', '\u00a0'); // 日期不从中间断开
export const short = s => s.replace(/\s*[（(].*$/, '').trim() || s; // 名单和图上只写机构名，括号里的说明留给详情
// 机构名的换行点：只在词的前面断，单字跟着相邻的词，“与、和、及”跟后面的词；短括号整块换行。样式里配 keep-all，别处不会断
const cut = globalThis.Intl?.Segmenter && new Intl.Segmenter('zh', { granularity: 'word' }), han = /[\u3040-\u30ff\u4e00-\u9fff]/, mark = /[^\p{L}\p{N}]$/u, and = /^[与和及]$/;
const glue = /(印度尼西亚|马来西亚|塔斯马尼亚|昆士兰州|内布拉斯加州|道格拉斯县|印第安纳州|得克萨斯州|约翰内斯堡|伊莱克斯|冬奥会|再保险|(?:账|编|(?:银行|信用|会员)?卡|身份证|证件|护照|驾照)号(?=外))/; // 分词器会从中间切开的。最后一组是怕把“账号外泄”切成“账、号外、泄”
export const words = s => { let out = '', prev = '', lone = false; for (const x of s.split(glue).flatMap((p, i) => i % 2 || !cut ? [p] : [...cut.segment(p)].map(c => c.segment))) { if (!x) continue; if (prev && !lone && (x.length > 1 || and.test(x)) && !mark.test(x) && !mark.test(prev) && (han.test(x) || han.test(prev))) out += '<wbr>'; lone = x.length === 1 && han.test(x) && (and.test(x) || and.test(prev) || !han.test(prev)); out += esc(x); prev = x; } return out; };
// 日文的断点不在这里加：整段画好以后统一过一遍 phrase.js 的 breakJa
export const title = (s, lang) => lang === 'ja' ? esc(s) : han.test(s) ? s.split(/(（[^（）]{1,14}）)/).map((x, i) => i % 2 ? `<wbr><span class="in-unit">${words(x)}</span>` : words(x)).join('') : esc(s);
export const attacks = (n, lang) => say(lang)(`${n} 起`, `${n} attack${n === 1 ? '' : 's'}`, `${n}件`);
// 日文页上还没有日文的内容先放英文，标好语言。中英文页不会带这个标记
const en = e => e.en ? ' lang="en"' : '', eng = (e, html) => e.en ? `<span lang="en">${html}</span>` : html, as = (s, lang) => lang ? `<span lang="${lang}">${esc(s)}</span>` : esc(s);

const safe = url => /^https?:\/\//.test(url) ? esc(url) : '#';
const link = (url, text) => `<a href="${safe(url)}" target="_blank" rel="noopener nofollow">${text}</a>`;
// 受影响的数量。how：0 准数，1 约，2 至少，3 最多，4 最多约。maybe 是来源只说“可能”
const HOW = { zh: ['', '约 ', '至少 ', '最多 ', '最多约 '], en: ['', 'about ', 'at least ', 'up to ', 'up to about '], ja: ['', '約', '少なくとも', '最大', '最大約'] };
const size = (e, w, exact) => { if (!e.a) return ''; const [n, unit, how, maybe] = e.a, [v, u] = exact || n < 1e6 ? [num(n, w.lang), ''] : big(n, w.lang), q = HOW[w.lang][how]; return say(w.lang)(`${maybe ? '可能' : ''}${q || (maybe ? ' ' : '')}${v} ${u}${w.unit[unit]}`, `${maybe ? 'possibly ' : ''}${q}${v}${u} ${w.unit[unit]}`, `${q}${v}${u}${w.unit[unit].length > 2 ? '<wbr>' : ''}${w.unit[unit]}${maybe ? 'の<wbr>可能性' : ''}`); };

const sources = (e, t) => e.src.map(([, pub, url, , , origin, archive, dead, , tongue]) => `<span>${link(dead && archive ? archive : url, as(pub, tongue))}${origin && origin !== 'org' ? t(`（转自${esc(origin)}）`, ` (from ${esc(origin)})`, `（${esc(origin)}より）`) : ''}${dead ? archive ? t('（原链接失效，这是存档）', ' (original gone, archived copy)', '（元のページは削除、保存版）') : t('（链接已失效）', ' (link gone)', '（リンク切れ）') : ''}</span>`).join(t('、', ', ', '、'));
// 确认状态、来源和核对日期：不用点开就能看到
export function cite(e, w) {
  const t = say(w.lang), src = sources(e, t);
  return `<p class="in-cite">${e.r ? `<b>${t(`${e.r[0]} 撤回：${esc(e.r[1])}`, `Retracted ${e.r[0]}: ${esc(e.r[1])}`, `撤回（${e.r[0]}）：${eng(e, esc(e.r[1]))}`)}</b>` : ''}<span class="in-st">${w.status[e.st]}</span><span>${t('来源：', 'Source: ', '出典：')}${src}${e.iv < 2 && e.st === 'media' ? t('（只有这一个来源）', ' (single source)', '（情報源はこの1件のみ）') : ''}</span><span>${t(`${e.ck} 核对`, `Checked ${e.ck}`, `確認日：<time>${e.ck}</time>`)}</span></p>`;
}
// 一起事件的简介，首屏和大事件图共用
export function brief(e, w, h = 'h3', dated = false) {
  const t = say(w.lang), much = size(e, w) || (e.l ? t(`损失 ${esc(e.l)}`, `${esc(e.l)} lost`, `損失${esc(e.l)}`) : '');
  return `<div><p class="in-meta"><span class="in-tag in-t-${e.s}">${w.severity[e.s]}</span><span>${[dated ? tight(ymd(e.d[1], w.lang)) : '', esc(w.country[e.c] ?? e.c), w.industry[e.i], w.type[e.t]].filter(Boolean).join(t('，<wbr>', ', ', '、'))}</span></p><${h}${en(e)}>${title(e.n, w.lang)}</${h}>${much ? `<p class="in-size">${much}</p>` : ''}</div>
    <div><p class="in-sum"${en(e)}>${esc(e.x)}</p>${cite(e, w)}<p class="in-go"><a href="?e=${esc(e.id)}#ledger" data-open="${esc(e.id)}">${t('看完整记录', 'Full entry', '詳細を見る')}</a><span>${t('摘要由 AI 起草', 'Summary drafted by AI', '要約はAIが作成')}</span></p></div>`;
}
// 地球上那张小卡片：名称、日期、等级和信源，不用再点一次
export const card = (e, w) => { const t = say(w.lang); return `<div class="in-shown"><p class="in-meta"><span class="in-tag in-t-${e.s}">${w.severity[e.s]}</span><span>${[tight((e.d[1].slice(0, 4) === w.last.slice(0, 4) ? md : ymd)(e.d[1], w.lang)), esc(w.country[e.c] ?? e.c), w.type[e.t]].join(t('，<wbr>', ', ', '、'))}</span></p><p class="in-title"><b${en(e)}>${title(e.n, w.lang)}</b></p>${cite(e, w)}<p class="in-go"><a href="?e=${esc(e.id)}#ledger" data-open="${esc(e.id)}">${t('看完整记录', 'Full entry', '詳細を見る')}</a></p></div>`; };
// 在野利用的漏洞，同一天同一产品是一组：k 是 [列入的日子, 厂商, 产品, [[编号, 目录里的英文名, 是否已知被勒索软件利用], …]]。只写目录里有的，不写怎么利用
export const flaws = (n, lang) => say(lang)(`${n} 个漏洞`, `${n} flaw${n === 1 ? '' : 's'}`, `脆弱性${n}件`);
// 目录里没写具体产品、只写“多个产品”的
const KINDS = { Products: ['产品', '製品'], Chipsets: ['芯片组', 'チップセット'], Firewalls: ['防火墙', 'ファイアウォール'] }, named = (x, lang) => lang === 'en' ? x : x.replace(/ Multiple (Products|Chipsets|Firewalls)$/, (_, k) => say(lang)(` 多款${KINDS[k][0]}`, '', `の複数${KINDS[k][1]}`));
export const CATALOG = 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog';
export const lift = ([day, vendor, name, list], w) => { const t = say(w.lang), d = new Date(day * 864e5).toISOString().slice(0, 10), on = tight((d.slice(0, 4) === w.last.slice(0, 4) ? md : ymd)(d, w.lang)), many = flaws(list.length, w.lang), known = list.some(x => x[2]); return `<div class="in-shown"><p class="in-meta"><span class="in-rise">${t('在野利用', 'Exploited in the wild', '悪用が確認された脆弱性')}</span><span>${t(`${on}列入，<wbr>${many}`, `listed ${on}, ${many}`, `${on}に追加、${list.length}件`)}</span></p><p class="in-title"><b>${esc(named(name, w.lang))}</b></p><ul class="in-cves"${list.length > 3 ? ' tabindex="0"' : ''}>${list.map(([id, title, ransom]) => `<li>${link(`https://nvd.nist.gov/vuln/detail/${id}`, esc(id))}<span lang="en">${esc(title)}</span>${ransom ? `<b>${t('已知被勒索软件利用', 'Known use in ransomware', 'ランサムウェア攻撃での悪用を確認')}</b>` : ''}</li>`).join('')}</ul><p class="in-cite"><span>${t('厂商：', 'Vendor: ', 'ベンダー：')}${esc(vendor)}</span>${known ? '' : `<span>${t('是否被勒索软件利用：未知', 'Use in ransomware: unknown', 'ランサムウェア攻撃での悪用：不明')}</span>`}<span>${t('来源：', 'Source: ', '出典：')}${link(CATALOG, 'CISA KEV')}</span></p></div>`; };
// 名单从新到旧，同一天里按这个比轻重：先看等级；同级里看公布了多少人、账号或记录，只比量级（几亿、几千万、几百万……）。口径不同，同一量级分不出高下，字也一样大。
// 只公布了机构数、设备数或金额的，跟人数没法比，排在同级后面；什么都没公布的再往后。都不替它估
const COUNTED = ['people', 'accounts', 'records'];
export const tier = e => COUNTED.includes(e.a?.[1]) ? String(Math.round(e.a[0])).length - 1 : -1;
const told = e => e.a || e.o || e.l ? 1 : 0;
const heft = (x, y) => LV.indexOf(x.s) - LV.indexOf(y.s) || tier(y) - tier(x) || (tier(x) < 0 ? told(y) - told(x) : y.a[0] - x.a[0]) || x.id.localeCompare(y.id); // 同一量级里再按数字和编号，只为每次打开顺序都一样
export const fresh = (x, y) => y.d[1].localeCompare(x.d[1]) || heft(x, y);
// 名单里的日期，每起是 [开头的小日期, 跟在后面的]。最近这几个月一天总有好几起，一天一个日期，后面不再写；再往前零零散散的，就一年一个，后面写月日。list 要先从新到旧排好
export const dates = (list, w) => {
  const t = say(w.lang), now = w.last.slice(0, 4), month = e => e.d[1].slice(0, 7), en = (d, o) => new Date(d).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
  const busy = [...Map.groupBy(list, month)].map(([m, l]) => [m, l.length / new Set(l.map(e => e.d[1])).size]); let i = 1; while (busy[i]?.[1] >= 5) i++; const from = busy[i - 1][0], to = +from.slice(5) - 1; // 从 from 这个月起一天一个，最新的一个月总是
  const year = y => y !== from.slice(0, 4) ? t(`${y} 年`, y, `${y}年`) : to === 1 ? t(`${y} 年 1 月`, `January ${y}`, `${y}年1月`) : t(`${y} 年 1 至 ${to} 月`, `January to ${en(`${y}-${String(to).padStart(2, 0)}`, { month: 'long' })} ${y}`, `${y}年1〜${to}月`);
  return new Map(list.map(e => { const d = e.d[1], y = d.slice(0, 4); return [e.id, month(e) >= from ? [(y === now ? md : ymd)(d, w.lang), ''] : [year(y), w.lang === 'en' ? en(d, { day: 'numeric', month: 'short' }) : md(d, w.lang)]]; }));
};
// 最近几天的直接写在页面里：没脚本的时候看这份。有脚本时 cloud.js 先拿它排出头几屏，再等完整数据
// 一个数：限定词和单位小，数本身大。金额和数量两种颜色，没坐实的暗一档。m 是 [限定词, 数, 单位, 标记]，见 tools/intel/harm.mjs 的 figures
export const digits = ([a, b, c, k], more = '') => `<i class="in-num${k & 1 ? ' in-cash' : ''}${k & 2 ? ' in-dim' : ''}"${more}>${a && `<small>${esc(a)}</small>`}${esc(b)}${c && `<small>${esc(c)}</small>`}</i>`;
export const listing = (list, when, range, t, lang) => [...Map.groupBy(list, e => when.get(e.id)[0])].map(([head, l]) => `<h3>${head}</h3><ol>${l.map(e => { const [a, b] = range(e), k = (b - a) / 900, tail = when.get(e.id)[1]; return `<li class="in-t-${e.s}${e.st === 'media' ? ' in-press' : ''}"${e.m.length ? ` data-m="${esc(JSON.stringify(e.m))}"` : ''} style="--s:clamp(${a}px,${(a - 375 * k).toFixed(1)}px + ${(k * 100).toFixed(2)}vw,${b}px)"><a href="?e=${esc(e.id)}#ledger"><b${en(e)}>${title(short(e.n), lang)}</b>${tail && ` <time>${tail}</time>`}${e.m.map(m => ` ${digits(m, en(e))}`).join('')}</a><noscript><p>${t('来源：', 'Source: ', '出典：')}${sources(e, t)}</p></noscript></li>`; }).join('')}</ol>`).join('');

// 报错的信：标题和正文先填好，留两栏给对方写。没弹出邮件软件的，点完旁边会冒出复制的办法
export const report = (e, w) => { const t = say(w.lang), name = short(e.n), entry = `${w.home}?e=${e.id}#ledger`; return { subject: t(`这条有误：${name}（${e.id}）`, `Error in an entry: ${name} (${e.id})`, `記録の誤り：${name}（${e.id}）`), body: t(`编号：${e.id}\n机构：${e.n}\n记录：${entry}\n\n哪里不对：\n\n\n能证明的链接：\n`, `ID: ${e.id}\nOrganisation: ${e.n}\nEntry: ${entry}\n\nWhat is wrong:\n\n\nLink that proves it:\n`, `ID：${e.id}\n組織名：${e.n}\n記録：${entry}\n\n誤っている点：\n\n\n根拠になるリンク：\n`) }; };
const mailto = ({ subject, body }, w) => `mailto:${w.mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;

export function row(e, w, open = false, dated = false) {
  const t = say(w.lang), claimed = e.st === 'claimed', outside = t('（第三方统计）', ' (third-party count)', '（第三者の集計）'), much = size(e, w, true), sep = t('、', ', ', '、');
  // 每项说法后面标来源序号，和来源列表对应
  const ref = k => (e.ev[k] ?? []).map(i => `<sup>${i + 1}</sup>`).join('');
  const about = { affected: t('数量', 'Figures', '数'), type: t('攻击类型', 'Type', '攻撃の種類'), personalData: t('个人数据', 'Personal data', '個人情報'), actor: t('谁干的', 'Who did it', '攻撃者'), date: t('日期', 'Date', '日付'), loss: t('损失', 'Loss', '損失'), confirm: t('是否属实', 'Whether it happened', '事実かどうか'), other: t('说法不一', 'Accounts differ', 'その他') };
  const facts = [
    [t('受影响', 'Affected', '影響'), much && much + (e.a[4] ? outside : ''), 'affected'],
    [t('泄露个人数据', 'Personal data exposed', '個人情報の流出'), e.p !== 'unknown' && w.personalData[e.p], 'personalData'],
    [t('攻击类型', 'Type', '攻撃の種類'), e.t !== 'undisclosed' && w.type[e.t], 'type'],
    [t('攻击者', 'Attacker', '攻撃者'), e.by && eng(e, `${esc(e.by[0])}${t(`（${esc(e.by[1])}）`, ` (${esc(e.by[1])})`, `（${esc(e.by[1])}）`)}`), 'actor'],
    [t('攻击日期', 'Attack date', '攻撃日'), e.d[0], 'attack'],
    ...(e.o ? [[t('波及机构', 'Organisations hit', '影響を受けた組織'), t(`${e.o[1] ? '至少 ' : ''}${e.o[0]} 家`, `${e.o[1] ? 'at least ' : ''}${e.o[0]}`, `${e.o[1] ? '少なくとも' : ''}${e.o[0]}`) + (e.o[2] ? outside : ''), 'orgs']] : []),
    ...(e.l ? [[t('损失', 'Loss', '損失'), esc(e.l), 'loss']] : []),
    [t('首次披露', 'First disclosed', '初公表日'), `${e.d[1]}${e.db === 'earliest' ? t('（按找到的最早报道）', ' (earliest report found)', '（確認できた最も早い報道）') : ''}`, 'disclosed'],
    [t('确认状态', 'Status', '確認状況'), t(`${w.status[e.st]}，${e.iv} 个独立来源`, `${w.status[e.st]}, ${e.iv} independent source${e.iv === 1 ? '' : 's'}`, `${w.status[e.st]}、独立した情報源${e.iv}件`)],
    [t('定级依据', 'Severity basis', '深刻度の根拠'), e.b.map(b => w.basis[b]).join(t('；', '; ', '／'))],
  ], gaps = facts.filter(f => !f[1]).map(f => w.lang === 'en' ? f[0].toLowerCase() : f[0]);
  return `<article class="in-row${claimed ? ' in-claimed' : ''}${e.r ? ' in-gone' : ''}${dated ? ' in-dated' : ''}" id="e-${esc(e.id)}"><details${open ? ' open' : ''}><summary>
    ${dated ? `<time datetime="${e.d[1]}">${e.d[1]}</time>` : ''}<span class="in-tag in-t-${e.s}">${e.r ? t('已撤回', 'Retracted', '撤回済み') : claimed ? w.status.claimed : w.severity[e.s]}</span><b${en(e)}>${title(e.n, w.lang)}</b><span class="in-c">${esc(w.country[e.c] ?? e.c)}<i>${t('，', ', ', '、')}${w.industry[e.i]}</i></span><span class="in-k">${w.type[e.t]}</span><span class="in-a">${much}</span></summary>
    <div class="in-full"><div><p${en(e)}>${esc(e.x)}</p>${e.v?.length ? `<p class="in-vic"><b>${t('已确认受影响的下游机构', 'Confirmed downstream organisations', '影響が確認された取引先・利用組織')}${ref('victims')}</b>${eng(e, e.v.map(esc).join(sep))}</p>` : ''}
      ${e.ds ? `<div class="in-diff"><b>${t('来源说法不一致', 'Sources disagree', '情報源による食い違い')}</b>${e.ds.map(([k, sides]) => `<p>${about[k]}${t('：', ': ', '：')}${sides.map(([x, r]) => `${eng(e, esc(w.lang === 'ja' ? x.replace(/。$/, '') : x))}${r.map(i => `<sup>${i + 1}</sup>`).join('')}`).join(t('；', '; ', e.en ? '; ' : '。'))}${t('', '', e.en ? '' : '。')}</p>`).join('')}</div>` : ''}
      <ol class="in-srcs">${e.src.map(([title, pub, url, date, kind, origin, archive, dead, tongue, tongue2]) => `<li>${link(url, as(title, tongue))}<span>${[as(pub, tongue2), w.sourceKind[kind], origin ? origin === 'org' ? t('转载机构公告', 'reprint of the organisation’s notice', '当該組織の発表を転載') : t(`转自${esc(origin)}`, `from ${esc(origin)}`, `${esc(origin)}より`) : '', date ? t(`<time>${esc(date)}</time> 发布`, `published <time>${esc(date)}</time>`, `公開日：<time>${esc(date)}</time>`) : '', dead ? t('链接已失效', 'link gone', 'リンク切れ') : ''].filter(Boolean).join(t('，', ', ', '、'))}${archive ? `${t('，', ', ', '、')}${link(archive, t('存档', 'archived copy', '保存版'))}` : ''}</span></li>`).join('')}</ol>
      ${e.h ? `<div class="in-hist"><b>${t('修改记录', 'Changes', '変更履歴')}</b>${e.h.map(([d, c, url]) => `<p><time>${d}</time> ${eng(e, esc(c))}${url ? ` ${link(url, t('依据', 'Source', '根拠'))}` : ''}</p>`).join('')}</div>` : ''}</div>
      <div><dl>${facts.filter(f => f[1]).map(([k, v, r]) => `<div><dt>${k}</dt><dd>${v}${r ? ref(r) : ''}</dd></div>`).join('')}${gaps.length ? `<div><dt>${t('未披露', 'Not disclosed', '未公表')}</dt><dd class="in-gap">${gaps.join(sep)}</dd></div>` : ''}</dl><p class="in-id"><span>${t('摘要由 AI 起草', 'Summary drafted by AI', '要約はAIが作成')}</span><span>${t('编号', 'ID', 'ID')} ${esc(e.id)}</span><a class="in-err" href="${esc(mailto(report(e, w), w))}">${t('这条有误', 'Report an error', '誤りを報告')}</a></p></div></div></details>${cite(e, w)}</article>`;
}
// 台账：按日期排时，同一天的放在一个日期下面
export function rows(all, w, { from = 0, to = all.length, open, byDay = true, days } = {}) {
  if (byDay && !days) { days = {}; for (const e of all) if (e.st !== 'claimed' && !e.r) days[e.d[1]] = (days[e.d[1]] ?? 0) + 1; } let day; // days：每个日期下面一共几起。只给了一页时由接口带来
  return all.slice(from, to).map(e => { const head = byDay && e.d[1] !== day ? `<h3 class="in-day"><time datetime="${e.d[1]}">${(e.d[1].slice(0, 4) === w.last.slice(0, 4) ? md : ymd)(e.d[1], w.lang)}</time><span>${attacks(+days[e.d[1]] || 0, w.lang)}</span></h3>` : ''; day = e.d[1]; return head + row(e, w, e.id === open, !byDay); }).join('');
}

export function intel() {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], w = JSON.parse($('#in-words').textContent), lang = w.lang, t = say(lang);
  // 日文页：临时画出来的内容也要加好断点再放进页面。这份脚本只有日文页才下载
  let br = s => s, cut = null; const phrase = lang === 'ja' ? import('./phrase.js').then(m => { br = m.breakJa; cut = m.phrases; }) : null;
  const clamp = (n, max) => Math.max(0, Math.min(max, n));

  // 更新中断时如实显示
  const stamp = $('.in-stamp'), late = Math.floor((Date.now() - Date.parse(stamp.dataset.success)) / 864e5);
  if (late >= 2) { stamp.classList.add('in-stale'); stamp.append(`${t('，', ', ', '、')}${stamp.dataset.stale.replace('{n}', late)}`); }

  // 首屏的 RSS：直接点开是一屏代码，像坏了，所以先给完整链接和复制。没有脚本时就是普通链接，按着 ⌘ 或 Ctrl 点也照旧打开
  {
    const a = $('.in-rss a'), wrap = a.parentNode, name = t('复制链接', 'Copy link', 'リンクをコピー'), box = document.createElement('span'); let fade; box.className = box.id = 'in-feed'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', a.textContent);
    box.innerHTML = `<b>${esc(a.dataset.url).replace(/[a-z](?=\/)/, '$&<wbr>')}</b><button type="button">${name}</button><span role="status"></span>`; a.after(box); for (const [k, v] of [['haspopup', 'dialog'], ['controls', box.id], ['expanded', false]]) a.setAttribute(`aria-${k}`, v);
    const [url, button, said] = box.children, tell = (text, ok) => { clearTimeout(fade); said.innerHTML = br(text); box.classList.toggle('in-bad', !!text && !ok); button.textContent = text && ok ? text : name; if (text && ok) fade = setTimeout(tell, 2400, ''); };
    const back = () => a.focus({ preventScroll: true }), show = on => { box.hidden = !on; a.setAttribute('aria-expanded', on); tell(''); if (on) { button.style.minWidth = `${button.offsetWidth}px`; button.focus({ preventScroll: true }); } };
    a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (box.hidden) show(true); else { show(false); back(); } });
    button.addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(a.dataset.url); } catch { const s = getSelection(); s.selectAllChildren(url); ok = document.execCommand('copy'); if (ok) s.removeAllRanges(); } if (!box.hidden) tell(ok ? t('已复制', 'Copied', 'コピーしました') : t('复制失败，请手动复制', 'Could not copy. Please copy it by hand', 'コピーできませんでした。手動でコピーしてください'), ok); }); // 没复制成时链接已经选中，按一下复制键就行
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) { e.stopPropagation(); show(false); back(); } });
    wrap.addEventListener('focusout', e => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) show(false); });
    document.addEventListener('pointerdown', e => { if (box.hidden || wrap.contains(e.target)) return; show(false); const end = new AbortController(), home = () => { end.abort(); setTimeout(() => { const at = document.activeElement; if (!at || at === document.body || at.matches('.in-planet') || box.contains(at)) back(); }); }; for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, home, { capture: true, signal: end.signal }); }, true); // 点到别的按钮就留在那里，点空白才回来。首屏的空白处底下都是地球
  }

  // 台账数据，用到时才去取。走接口还是走整份文件，看页面上写的是哪个，两边给的东西一样
  const list = $('.in-rows'), count = $('.in-count'), box = list.dataset, LOST = t('没加载出来，网络可能不太稳。', 'That did not load. The connection may be unstable.', '読み込めませんでした。通信が不安定な可能性があります。'), AGAIN = t('再试一次', 'Try again', 'もう一度試す');
  let shop; const store = () => shop ??= Promise.all([box.api ? import('./intel-api.js') : import('./intel-file.js'), phrase]).then(([m]) => m.default(box.api ?? box.src, w)).catch(e => { shop = null; throw e; }), warm = () => { if (!box.api) store().then(s => s.warm()).catch(() => {}); };
  const have = new Map(), asked = new Map(), record = id => { if (have.has(id)) return Promise.resolve(have.get(id)); let p = asked.get(id); if (!p) asked.set(id, p = store().then(s => s.item(id)).then(e => { have.set(id, e); return e; }).finally(() => asked.delete(id))); return p; }; // 取过的留着，同一条不问两遍
  // 标签、卡片和名单里会冒出首屏没有的字。字体一份一份到，每到一份浏览器都要重排，落在爆炸中间就是一顿，所以趁画面歇着的时候一次要齐。要哪几份，构建时已经挑好（w.glyphs）
  let inked; const glyphs = () => inked ??= document.fonts.load(`500 16px "${lang === 'ja' ? 'Noto Sans JP' : 'Source Han SC'}"`, w.glyphs || ' ').catch(() => { inked = null; });

  const breathe = () => new Promise(r => setTimeout(r)); // 一段一段做，中间让出来，正在播的画面不会顿

  // 提示框：第一行是数值。内容只用 textContent
  const tip = $('.in-tip'), hide = () => { tip.hidden = true; $$('.in-hot').forEach(x => x.classList.remove('in-hot')); };
  const hint = (el, x, y) => { $$('.in-hot').forEach(n => n !== el && n.classList.remove('in-hot')); el.classList.add('in-hot'); tip.replaceChildren(...el.dataset.tip.split('\n').map((s, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: s, ...(lang === 'ja' && !/[\u3040-\u9fff]/.test(s) && /[a-z]{3}/i.test(s) ? { lang: 'en' } : {}) }))); tip.hidden = false; const b = tip.getBoundingClientRect(); tip.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, x - b.width / 2))}px`; tip.style.top = `${y - b.height - 14 < 76 ? y + 18 : y - b.height - 14}px`; };
  const over = el => { const b = el.getBoundingClientRect(); hint(el, b.left + b.width / 2, b.top); };
  document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-tip]'); if (el) hint(el, e.clientX, e.clientY); else if (!tip.hidden && !e.target.closest?.('.in-map')) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el && el.matches(':focus-visible')) over(el); else hide(); });
  addEventListener('scroll', hide, { passive: true });

  // 首屏以下的几大块，离得远就先不排版：不然首屏换一个数字、一份字体刚到，浏览器都要把整页八千多个元素重排一遍，机器忙的时候一顿就是两三百毫秒。高度照实占着，滚动条不变；快滚到了放出来，页内查找照常
  const lower = $$('#ledger > .in-wrap > *, .in-end > .in-wrap'), eye = new IntersectionObserver(l => { for (const { target: x, isIntersecting: near, boundingClientRect: b } of l) { if (!near) x.style.containIntrinsicHeight = `${b.height}px`; x.style.contentVisibility = near ? '' : 'auto'; } }, { rootMargin: '800px 0px' });
  let nap; const rouse = ms => { clearTimeout(nap); eye.disconnect(); lower.forEach(x => { x.style.contentVisibility = ''; }); nap = setTimeout(() => lower.forEach(x => eye.observe(x)), ms); }; rouse(0); // 要跳过去、窗口变宽变窄时先全放出来，按真实高度算，过一会儿再收
  { let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; rouse(300); } }); }

  // 首屏：点一天（或拖动、左右键），日期、数字和地球一起换
  const hero = $('.in-hero'), when = $('.in-when'), n = $('.in-n'), see = $('.in-see'), sky = $('.in-cloud'), back = $('.in-back'), holdB = $('.in-hold'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (new Date(Date.now() + 288e5).toISOString().slice(0, 10) > hero.dataset.asof) when.textContent = md(w.last, lang); // 页面不是今天生成的，就不写“昨日”
  const kevN = $('.in-kev b'), kevAll = $('.in-kev'), home = { when: when.textContent, n: n.textContent }, same = d => d.slice(0, 4) === w.last.slice(0, 4);
  const month = d => t(`${d.slice(0, 4)} 年 ${+d.slice(5, 7)} 月`, new Date(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), `${d.slice(0, 4)}年${+d.slice(5, 7)}月`);
  const days = (a, b) => a.slice(0, 4) !== b.slice(0, 4) ? t(`${month(a)}至 ${month(b)}`, `${month(a)} to ${month(b)}`, `${month(a)}〜${month(b)}`) : same(a) ? span(a, b, lang) : t(`${a.slice(0, 4)} 年 ${span(a, b, lang)}`, `${span(a, b, lang)} ${a.slice(0, 4)}`, `${a.slice(0, 4)}年${span(a, b, lang)}`);
  let earth, cloud, range = `${w.last}~${w.last}`;
  const show = (a, b) => {
    range = `${a}~${b}`; const first = b === w.last && a === b;
    $$('.in-col').forEach(c => c.classList.toggle('in-on', `${c.dataset.a}~${c.dataset.b}` === range)); back.hidden = first; earth?.day(a, b);
    const k = $('.in-col.in-on').dataset.n.split(',').reduce((x, v) => x + +v, 0); see.hidden = !k; see.href = `?d=${range}#ledger`; $('span', see).textContent = t(`看这 ${k} 起`, k === 1 ? 'See this one' : `See all ${k}`, `この${k}件を見る`);
    when.textContent = first ? home.when : days(a, b); n.textContent = first ? home.n : k; kevAll.open = false; kevN.textContent = +$('.in-col.in-on').dataset.k; kevAll.classList.toggle('in-zero', kevN.textContent === '0');
  };
  see.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); filter({ d: range }); }); // 去下面的记录，只列选中的那几天
  back.addEventListener('click', () => { show(w.last, w.last); sync(); $('.in-field [role=tabpanel]:not([hidden]) .in-bars').focus({ preventScroll: true }); });
  const sync = () => $$('.in-bars').forEach(bars => { const cols = $$('.in-col', bars), i = cols.findIndex(c => c.classList.contains('in-on')), c = cols[i < 0 ? cols.length - 1 : i]; bars.setAttribute('aria-valuenow', cols.indexOf(c) + 1); bars.setAttribute('aria-valuetext', c.dataset.tip.replaceAll('\n', t('，', ', ', '、'))); });
  $$('.in-bars').forEach(bars => {
    const cols = $$('.in-col', bars), set = i => { const c = cols[clamp(i, cols.length - 1)]; if (range !== `${c.dataset.a}~${c.dataset.b}`) show(c.dataset.a, c.dataset.b); sync(); return c; };
    const at = e => { const r = bars.getBoundingClientRect(); return clamp(Math.floor((e.clientX - r.left) / r.width * cols.length), cols.length - 1); };
    let down = false;
    for (const c of cols) { const v = c.dataset.n.split(','), all = v.reduce((x, y) => x + +y, 0); c.dataset.tip = [attacks(all, lang), days(c.dataset.a, c.dataset.b), LV.filter((_, i) => +v[i]).map(l => `${w.severity[l]} ${v[LV.indexOf(l)]}`).join(t('，', ', ', '、')), +c.dataset.k && t(`在野利用新增 ${c.dataset.k} 个`, `Exploited in the wild: ${c.dataset.k} added`, `悪用が確認された脆弱性：${c.dataset.k}件追加`)].filter(Boolean).join('\n'); }
    bars.addEventListener('pointerdown', e => { if (e.button) return; down = true; if (e.pointerType === 'mouse') set(at(e)); });
    bars.addEventListener('pointermove', e => { if (down && e.buttons) set(at(e)); else down = false; });
    bars.addEventListener('click', e => { set(at(e)); });
    bars.addEventListener('keydown', e => { const now = +bars.getAttribute('aria-valuenow') - 1, to = { ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, PageUp: now + 7, PageDown: now - 7, Home: 0, End: cols.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); over(set(to)); });
    bars.go = set; bars.addEventListener('pointerenter', glyphs, { once: true }); bars.addEventListener('focus', glyphs, { once: true });
  });
  // 换标签时柱子从左往右长出来。原来一根柱子跑一个裁切动画，90 天那一页 90 根一起跑，一秒多里每一帧都要重画 90 块；改成整排只裁一次，形状逐帧算，样子不变
  const swift = Array.from({ length: 101 }, (_, i) => { let lo = 0, hi = 1, u = .5; for (let k = 0; k < 24; k++) { u = (lo + hi) / 2; if (3 * (1 - u) ** 2 * u * .22 + 3 * (1 - u) * u * u * .36 + u ** 3 < i / 100) lo = u; else hi = u; } return 1 - (1 - u) ** 3; }); // cubic-bezier(.22, 1, .36, 1)，和样式里的 --go 一样
  let growing = 0; const grow = bars => {
    let row = $('.in-grow', bars); if (!row) { row = document.createElement('div'); row.className = 'in-grow'; row.style.cssText = 'display:flex;flex:1;min-width:0;height:100%'; const cols = $$('.in-col', bars); cols.forEach(c => { c.style.animation = 'none'; }); row.append(...cols); bars.append(row); }
    if (still) return; const cols = [...row.children], n = cols.length, at = cols.map(c => c.style.getPropertyValue('--i') * 420), id = ++growing; let from = 0;
    const step = now => {
      from ||= now; const T = now - from; if (id !== growing || T > at.at(-1) + 800) { row.style.clipPath = ''; return; }
      const x = i => `${(i / n * 100).toFixed(3)}%`; let shape = 'polygon(0 calc(100% + 4px)', last = ''; at.forEach((d, i) => { const e = swift[Math.round(clamp((T - d) / 8, 100))], y = `calc(${(100 - 100 * e).toFixed(2)}% - ${(24 * e).toFixed(2)}px)`; if (y === last) return; shape += `${last && `,${x(i)} ${last}`},${x(i)} ${y}`; last = y; });
      row.style.clipPath = `${shape},100% ${last},100% calc(100% + 4px))`; requestAnimationFrame(step);
    };
    step(performance.now());
  };
  // 标签切换：点击、左右键、Home / End
  const tabs = $$('.in-tabs [role=tab]'), turn = (b, focus) => { tabs.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; }); if (focus) b.focus(); $$('.in-field [role=tabpanel]').forEach(p => { const on = p.id === b.getAttribute('aria-controls'); if (on && p.hidden) grow($('.in-bars', p)); p.hidden = !on; }); $('.in-ctl').dataset.on = b.id; };
  tabs.forEach((b, i) => { b.addEventListener('click', () => turn(b)); b.addEventListener('keydown', e => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); turn(tabs[(to + tabs.length) % tabs.length], true); }); });

  // 名单：全部历史从新到旧，和选中哪一天无关。先拿页面里写好的最近几天接手，快走到底了再一段一段往后要。没接手成，就留着页面里那份
  const ready = $$('.in-flow li', sky).map(li => { const b = $('b', li); return { id: new URL($('a', li).href).searchParams.get('e'), s: li.className.match(/in-t-(\w+)/)[1], n: b.textContent, ...(b.lang ? { en: 1 } : {}), ...(li.classList.contains('in-press') ? { press: 1 } : {}), m: JSON.parse(li.dataset.m ?? '[]'), h: li.parentNode.previousElementSibling.textContent, y: $('time', li)?.textContent ?? '', px: li.style.getPropertyValue('--s').match(/clamp\(([\d.]+)px.*,\s*([\d.]+)px\)/).slice(1).map(Number) }; });
  sky.classList.add('in-soon', 'in-far');
  const up = Promise.all([import('./cloud.js'), phrase, ...[400, 500, 600].map(k => document.fonts.load(`${k} 20px Inter`).catch(() => {}))]).then(([m]) => {
    cloud = m.cloud(sky, {
      list: ready, total: +sky.dataset.n, still, names: w.severity, press: w.status.media, cut, lost: br(LOST), again: AGAIN, end: t(`以上 ${num(+sky.dataset.n, 'zh')} 起`, `All ${num(+sky.dataset.n, 'en')}`, `以上、${num(+sky.dataset.n, 'ja')}件`), tail: t('后面的没加载出来', 'The rest did not load', '続きを読み込めませんでした'),
      brief: e => br(brief(e, w, 'h3', true)), more: async (after, n) => (await store()).cloud(after, n), detail: record,
    });
    if (holdB.getAttribute('aria-pressed') === 'true') cloud.freeze(true);
  });
  up.catch(e => { console.error(e); sky.classList.remove('in-soon', 'in-far'); });
  // 先让首屏：地球亮了、人开始往下滚了，或者等了 5 秒，才换上名单、下载它用的那几块字体，免得和首屏抢
  let settled; const calm = new Promise(r => { settled = r; addEventListener('scroll', r, { once: true, passive: true }); setTimeout(r, 5000); });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); calm.then(() => { sky.classList.remove('in-far'); return up; }).catch(() => {}); } }, { rootMargin: '900px' }).observe(sky); sky.addEventListener('pointerenter', warm, { once: true });

  // 停住画面：地球和名单一起停
  if (!still) { holdB.hidden = false; holdB.addEventListener('click', () => { const v = holdB.getAttribute('aria-pressed') !== 'true'; holdB.setAttribute('aria-pressed', v); earth?.freeze(v); cloud?.freeze(v); }); }

  // 地球：爆点、国家标签和卡片。脚本和落点数据只在这一页加载
  const planet = $('.in-planet'), cardEl = $('.in-card'), tags = $('.in-at'), dayNo = d => Date.parse(d) / 864e5, slim = matchMedia('(max-width: 860px)'); // 和 globe.js 里 camera() 换机位的宽度一致
  const sphere = async () => {
    $('canvas', planet).getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); // 赶在首屏上色之前先要画布：这时两三毫秒就给，等浏览器忙着画首屏再要，得排队等几十毫秒。globe.js 里再要一次，拿到的是同一个，参数以这里的为准
    const [m, j] = await Promise.all([import('./globe.js'), fetch(planet.dataset.src).then(r => { if (!r.ok) throw r.status; return r.json(); }), phrase]), svg = $('.in-dots', planet), cv = $('canvas', planet), seek = +new URLSearchParams(location.hash.slice(1)).get('t') || 0; await breathe(); // 建地球、排标签各占一段，不连成一个长任务。t 是调试用：地址后加 #t=8 直接跳到第 8 秒
    for (const e of j.day ?? []) have.set(e.id, e); const all = j.events.map(([id, n, c, s, day, lat, lon, en], i) => ({ id, n, c, s, day, lat, lon, i, en })), byId = new Map(all.map(e => [e.id, e])), kev = j.kev.map((k, i) => ({ k, i, day: k[0], n: k[3].length, id: `k${i}` })); let a = dayNo(w.last), b = a, pins = [], tour = null, picked = null, set = [], cries = [];
    const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), west = lon => (190 - lon + 360) % 360; // 从日界线往西数，和天亮的顺序一样
    const g = m.globe(cv, { events: all, day: b, still, onframe: () => { pin(); }, onready: () => { planet.classList.add('in-live'); settled(); setTimeout(() => { if (planet.classList.contains('in-live')) svg.style.display = 'none'; }, 700); }, onfail: () => { svg.style.display = ''; planet.classList.remove('in-live'); planet.classList.add('in-flat'); } });
    tags.style.contain = 'strict'; // 标签换来换去，只在自己这一层里排版。静态的坑淡出以后也不再参与排版，地球出错时再放回来
    const flat = () => { svg.innerHTML = m.dots(all, a, b, m.REST, flights().map(q => q.n)); }; if (!g) planet.classList.add('in-flat');
    const today = () => all.filter(e => e.day >= a && e.day <= b), rest = e => ({ lat: e.lat * .62 - (slim.matches ? 12 : 0), lon: e.lon + (slim.matches ? 0 : 10) }), look = (e, k = 1.7) => { if (!g) return; const { lat, lon } = rest(e); g.look(lat, lon, k); // 窄屏时卡片盖着球的下半边，把要看的点抬到上半边
      if (still) g.snap(); };

    // 引爆的先后由 globe.js 里的 agenda 排：当天的全炸，重的自东向西一起一起来，轻的叠在镜头路上炸。按天一轮最好 20 秒、最多 25 秒，按周最重的 40 起、最多 30 秒
    // 看哪一起时镜头对着哪儿：纬度夹一下，正在炸的那处总落在画面空着的地方，不压在柱图、按钮和卡片底下
    const HOLD = 3.5, follow = x => ({ lat: slim.matches ? clampN(x.lat * .3 - 9, x.lat - 18, x.lat + 10) : Math.min(x.lat * .3 + 8, x.lat + 8), lon: x.lon + (slim.matches ? 0 : 8) });
    const plan = on => {
      const top = today().sort((x, y) => x.s - y.s || x.i - y.i).slice(0, 40); if (still) return { list: top.map((e, k) => [e.i, -[1.25, .7 + k % 5 * .5, .8 + k % 7 * .35, 1 + k % 4 * .3][e.s], k < 4]) };
      const wait = on?.wait ?? 0, path = on ? g.trail(on) : [], by = e => path.some(q => q[0] * e.p[0] + q[1] * e.p[1] + q[2] * e.p[2] > .94); // 开场那一组还在天上时，它飞过的地方先不炸，免得看着像它打的
      return m.agenda(top, { on, wait, from: on && boot ? on : { lat: g.at.lat, lon: g.at.lon, v: { ...g.vel } }, open: on ? HOLD + wait : .5, early: on ? wait + 1.4 : .5, stop: follow, sees: mine ? () => () => true : (cam, t) => { const see = g.eye(cam); return e => see(e.p) && !(t < wait + 4.5 && by(e)); }, most: b > a ? 30 : 25 });
    };
    // 升空：一组一个产品，漏洞多的在前。一轮最多四组，天上同时烧着的不超过五枚；其余只记数，卡片里都翻得到
    const rising = () => kev.filter(k => k.day >= a && k.day <= b).sort((x, y) => y.n - x.n || y.k[3].filter(c => c[2]).length - x.k[3].filter(c => c[2]).length || x.i - y.i);
    const flights = () => rising().slice(0, 4).map((k, i, l) => ({ k, id: k.id, n: Math.min(k.n, (slim.matches || l.length > 3 ? 2 : 3) + !i) }));

    // 国家标签：点一下转过去，卡片改成只翻这个国家的
    const label = () => {
      pins = [...Map.groupBy(today(), e => e.c)].sort((x, y) => y[1].length - x[1].length).map(([c, l]) => { const el = document.createElement('button'); el.type = 'button'; el.append(w.country[c], Object.assign(document.createElement('b'), { textContent: l.length })); el.setAttribute('aria-label', `${w.country[c]}${t('，', ', ', '、')}${attacks(l.length, lang)}`); const v = [0, 1, 2].map(k => l.reduce((n, e) => n + m.dir(e.lat, e.lon)[k], 0)), far = Math.hypot(...v), at = v.map(x => x / far), [lat, lon] = l.length > 1 ? j.at[c] : [l[0].lat, l[0].lon], go = () => { stop(); look({ lat, lon }); }; el.addEventListener('focus', () => { if (el.matches(':focus-visible')) go(); }); el.addEventListener('click', () => { go(); const s = l.toSorted((x, y) => x.s - y.s); flip(s[0], s, w.country[c]); }); return { c, el, l, p: at, w: 0 }; });
      cries = []; tags.replaceChildren(...pins.map(p => p.el));
    };
    const measure = l => { const wide = l.map(p => [p.el.offsetWidth, p.el.offsetHeight]); l.forEach((p, i) => { [p.w, p.h] = wide[i]; p.on = null; }); }; // 都放进去了再一起量，只排版一次
    // 炸开时旁边冒出来的机构名，每一轮重新排
    const shout = () => {
      for (const c of cries) c.el.remove(); cries = (still || !g ? [] : tour?.list ?? []).filter(([i]) => all[i].s < 2).map(([i, at]) => { const el = document.createElement('span'); el.className = 'in-cry'; el.setAttribute('aria-hidden', 'true'); el.textContent = all[i].n; if (all[i].en) el.lang = 'en'; return { el, e: all[i], at: tour.t0 + at }; });
      tags.append(...cries.map(c => c.el));
    };
    // 升空的产品名：一组一个，挂在烟柱旁边，点一下看是哪几个漏洞
    let lifts = []; const hail = list => { for (const q of lifts) q.el.remove(); lifts = list.map(q => { const el = document.createElement('button'), n = q.k.n; el.type = 'button'; el.className = 'in-lift'; el.append(Object.assign(document.createElement('b'), { textContent: named(q.k.k[2], lang) }), Object.assign(document.createElement('span'), { textContent: n > 1 ? flaws(n, lang) : q.k.k[3][0][0] })); el.setAttribute('aria-label', `${t('在野利用', 'Exploited in the wild', '悪用を確認')}${t('，', ', ', '、')}${named(q.k.k[2], lang)}${t('，', ', ', '、')}${flaws(n, lang)}`); el.addEventListener('click', () => open(q.k)); return { el, q, w: 0 }; }); tags.append(...lifts.map(q => q.el)); };
    // 标签和升空的路线都不压文字和卡片：它们的位置变了才重新量。文字按字的边量，不按整行
    let boxes = []; const ink = document.createRange(), fence = () => { const o = planet.getBoundingClientRect(); boxes = ['.in-mast', '.in-when', '.in-big', '.in-kev', '.in-see', '.in-few', '.in-year', '.in-card', '.in-tabs', '.in-hold', '.in-back', '.in-key'].map(q => { const x = $(q, hero); if (q === '.in-card' || q === '.in-see') return Object.assign(x.getBoundingClientRect(), { soft: q === '.in-card' }); ink.selectNodeContents(q === '.in-kev' ? $('summary', x) : x); return ink.getBoundingClientRect(); }).filter(r => r.width).map(r => ({ l: r.left - o.left - 10, r: r.right - o.left + 10, t: r.top - o.top - 6, b: r.bottom - o.top + 6, soft: r.soft })); g?.shy(boxes); pin(); }; { const ro = new ResizeObserver(fence); ro.observe(cardEl); ro.observe($('.in-front')); }
    const pin = () => {
      if (!g || !pins.length && !cries.length && !lifts.length) return; const { W, H } = g.view, put = [], most = slim.matches ? 5 : 11, floor = slim.matches ? H - 60 : H - 150;
      const free = b => b.l > 6 && b.r < W - 6 && b.t > 8 && b.b < floor && !boxes.some(o => b.l < o.r && b.r > o.l && b.t < o.b && b.b > o.t) && !put.some(o => b.l < o.r + 6 && b.r > o.l - 6 && b.t < o.b && b.b > o.t);
      const at = (p, ok, spots) => { const got = ok && spots.map(([x, y]) => ({ l: x, r: x + p.w, t: y - (p.h ?? 22) / 2, b: y + (p.h ?? 22) / 2 })).map((b, i) => ({ b, i })).sort((u, v) => (v.i === p.side) - (u.i === p.side)).find(o => free(o.b)); ok = !!got; if (ok) { put.push(got.b); p.side = got.i; p.el.style.transform = `translate(${got.b.l.toFixed(1)}px,${got.b.t.toFixed(1)}px)`; } if (p.on !== ok) { p.on = ok; p.el.classList.toggle('in-seen', ok); } };
      if (lifts.length) { const fly = g.flying(); for (const q of lifts) { const l = fly.filter(f => f.id === q.q.id), f = l[0], up = f && f.u > .1 && f.u < (slim.matches ? 2.1 : 3.5); if (!up) { at(q, false, []); continue; } const p = l.map(x => g.along(x.r, clampN(f.u, 0, slim.matches ? .9 : 1.5))), x0 = Math.min(...p.map(x => x.x)), x1 = Math.max(...p.map(x => x.x)), y = p[0].y; at(q, true, [[x1 + 24, y], [x0 - q.w - 24, y], [x1 + 24, y + 34], [x0 - q.w - 24, y + 34]]); } }
      for (const c of cries) { const s = g.project(c.e.p), age = g.T - c.at; at(c, age > .12 && age < 2.4 && s.face > .12 && !slim.matches && put.length < 3, [[s.x + 16, s.y - 20], [s.x - c.w - 16, s.y - 20]]); }
      for (const p of pins) { const s = g.project(p.p); at(p, s.face > .2 && put.length < most && p.l.some(e => e.due || !(e.t0 > g.T)), [[s.x - p.w / 2, s.y + 26], [s.x + 20, s.y], [s.x - p.w - 20, s.y], [s.x - p.w / 2, s.y - 26]]); }
    };

    const turner = (at, n, name) => `<div class="in-turn"><button type="button" data-turn="-1" aria-label="${t('上一个', 'Previous', '前へ')}">${ARROW}</button><span>${name ? `${esc(name)} ` : ''}${at + 1} / ${n}</span><button type="button" data-turn="1" aria-label="${t('下一个', 'Next', '次へ')}">${ARROW}</button></div>`;
    // 卡片：先写手头有的，信源跟着台账数据一起到
    const paintCard = async e => {
      picked = e; cardEl.hidden = false; const at = set.list.indexOf(e), more = set.list.length > 1 ? turner(at, set.list.length, set.name) : '';
      g?.mark(e.i); const full = have.get(e.id); // 昨天的几起随落点一起来，不用再问
      if (!full && cardEl.dataset.id !== e.id) { const [title] = $$('.in-title b', cardEl); if (title) { title.textContent = e.n; title.lang = e.en ? 'en' : ''; if (!e.en) title.removeAttribute('lang'); } $('.in-shown', cardEl)?.classList.add('in-wait'); }
      const had = document.activeElement?.closest?.('.in-turn') ? document.activeElement.dataset.turn : 0;
      try { const x = full ?? await record(e.id); if (picked !== e) return; cardEl.innerHTML = br(card(x, w)) + more; } catch { if (picked === e) cardEl.innerHTML = `<p class="in-title"><b${en(e)}>${esc(e.n)}</b></p><p class="in-go"><a href="?e=${esc(e.id)}#ledger">${t('看完整记录', 'Full entry', '詳細を見る')}</a></p>${more}`; }
      cardEl.dataset.id = e.id; if (had) $(`[data-turn="${had}"]`, cardEl)?.focus({ preventScroll: true });
    };
    const flip = (e, list, name = '') => { set = { list, name }; (e.k ? paintLift : paintCard)(e); };
    // 在野利用的一组：字段都在手头，不用等
    const paintLift = q => { picked = q; const l = set.list, had = document.activeElement?.closest?.('.in-turn') ? document.activeElement.dataset.turn : 0; g?.mark(-1); cardEl.hidden = false; cardEl.dataset.id = q.id; cardEl.innerHTML = br(lift(q.k, w)) + (l.length > 1 ? turner(l.indexOf(q), l.length) : ''); const list = $('.in-cves', cardEl), more = () => list.classList.toggle('in-long', list.scrollHeight - list.scrollTop - list.clientHeight > 8); list.addEventListener('scroll', more, { passive: true }); more(); if (had) $(`[data-turn="${had}"]`, cardEl)?.focus({ preventScroll: true }); }, open = q => { stop(); flip(q, rising()); };
    $('summary', kevAll).addEventListener('click', e => { e.preventDefault(); const l = rising(); if (l.length) open(l[0]); });
    cardEl.addEventListener('click', e => { const b = e.target.closest('[data-turn]'); if (!b) return; stop(); const l = set.list, x = l[(l.indexOf(picked) + +b.dataset.turn + l.length) % l.length]; if (x.k) return paintLift(x); look(x); paintCard(x); });
    const stop = () => { tour = null; mine = true; calm = Infinity; if (g) { next = g.T + REST; g.spin(0); } }, worst = () => today().sort((x, y) => x.s - y.s || LV.indexOf(x.s) - LV.indexOf(y.s) || x.id.localeCompare(y.id));

    // 一轮：先是第一组升空，镜头停在海上看它冲出大气层；再从东往西炸，其余几组穿插着升；镜头跟着走，停在最重的那一起。过几秒球慢慢转，再歇一会儿来下一轮
    // 人碰过地球以后，镜头和卡片听人的，只接着炸、接着升。时间都按画面里的钟走，停住、切走、滚出画面时一起停
    const LINGER = 5, REST = 20, wrap = x => ((x + 180) % 360 + 360) % 360 - 180; let settle = 0, calm = Infinity, next = Infinity, mine = false, boot = true, sea = null, ahead = null;
    const scene = from => { const q = still || !g ? null : flights()[0], first = q && today().toSorted((x, y) => west(x.lon) - west(y.lon))[0]; if (q) for (let n = q.n; n; n--) { const s = g.stage(n, first ? follow(first) : g.at, from); if (s) return { ...s, n }; } return null; };
    const blast = first => {
      const fl = flights(); let on = mine ? null : ahead ? ahead.on : scene(boot || !first ? undefined : g.at.lon); ahead = null; const far = on && !boot ? Math.abs(wrap(on.lon - g.at.lon)) : 0; if (far > 100) on = null; else if (on) on.wait = far < 15 ? 0 : far < 28 ? Math.log(far / 15) / 1.6 : .4 + (far - 28) / 45; // 换日子时先转到海上再点火；离得太远就不专门转过去，看得见哪片就从哪片升
      // 专门转到海上开场就放不进时间的，不转了
      let run = plan(on); if (on?.wait && run.end > (b > a ? 30 : 25)) { const u = plan(null); if (u.end < run.end) { run = u; on = null; } } const { list: p, where, hold } = run; g.show(b, p, b - a + 1); hail(fl); if (still) { g.fly(fl.map((q, i) => ({ id: q.id, n: q.n, dt: -3.7 + i * .5 }))); tour = null; calm = next = Infinity; return; }
      // 镜头这一轮要停的几处，先都看一眼：哪几处的海看得清、离上一组也隔得够久，其余几组就在那时候升。最后停住的那一处也算，除非这一轮已经够长
      const last = p.at(-1)?.[1] ?? 0, done = p.length ? last + 2.6 : 0, h = worst()[0], home = h && rest(h), stops = []; for (let t = (p.find(o => o[3])?.[1] ?? 99) + .3; t < last + 1; t += .4) { const v = where(t), w = where(t + .5), was = stops.at(-1); if (Math.abs(wrap(w.lon - v.lon)) < 9 && (!was || t - was.t > 1.1)) stops.push({ t, ...v }); }
      if (home) for (const [late, t] of [[15.5, 1.4], [10.5, 5.2]]) if (done < late) stops.push({ t: done + t, ...home }); if (!p.length) for (let t = 4; t < 14; t += 4) stops.push({ t, lat: (on ?? g.at).lat, lon: (on ?? g.at).lon });
      if (on && fl.length > 3) stops.unshift({ t: on.wait + 1.4, lat: on.lat, lon: on.lon, gap: 1 }); // 产品多的日子，开场就从两片海一起升
      const ups = [], used = on ? [on.p] : []; fl.forEach((q, i) => { if (!i && on) return ups.push({ id: q.id, n: on.n, dt: .1 + on.wait, on }); let best = null; for (const v of stops) { if (ups.some(x => Math.abs(x.dt - v.t) < (v.gap ?? 3.6))) continue; let n = q.n, b; while (n && !((b = g.berth(n, v, stops.find(x => x.t > v.t + 2.2) ?? home ?? v, used, g.T + v.t))?.s > -1.2)) { b = null; n--; } const s = b && b.s - (i ? .03 : .15) * v.t; if (b && (!best || s > best.s)) best = { s, b, n, t: v.t }; } if (best) { used.push(best.b.p); ups.push({ id: q.id, n: best.n, dt: best.t, on: best.b }); } }); g.fly(ups);
      if (!p.length && !ups.length) { tour = null; calm = next = Infinity; return; } const end = Math.max(done, ...ups.filter(q => q.dt < done || !done).map(q => q.dt + 3.4)), over = Math.max(end, ...ups.map(q => q.dt + 3.4));
      calm = g.T + over + LINGER; next = calm + REST; if (mine) { calm = Infinity; return; }
      tour = { list: p, t0: g.T, end: g.T + end, on, hold, home: worst()[0] }; if (on && boot) { g.look(on.lat, on.lon); g.snap(); } g.spin(0); g.mark(-1); if (!first) { shout(); measure([...cries, ...lifts]); }
    };
    const begin = () => {
      const l = worst(); mine = false; cardEl.hidden = !l.length; if (!l.length) picked = null; if (!g) { flat(); label(); if (l.length) flip(l[0], l); return; }
      label(); fence(); if (still && l.length) look(l[0]); blast(true); boot = false; shout(); if (l.length) { flip(l[0], l); g.mark(-1); } else cardEl.replaceChildren(); measure([...pins, ...cries, ...lifts]); pin();
    };
    if (g) g.step = T => {
      if (grab) { next = Math.max(next, T + REST); return; } if (T > next) { sea = null; return blast(); }
      if (!tour) { if (T > calm) { calm = Infinity; g.free(); g.spin(2.5); } if (!mine && T > next - 9) { sea ??= scene() ?? false; if (sea && T > next - Math.abs(wrap(sea.lon - g.at.lon)) / 20 - 1.5) g.look(sea.lat, sea.lon, 1.1, 1, m.PAN); } return; } // 快到下一轮了，先慢慢转回海上
      const t = T - tour.t0; if (T > tour.end) { const h = tour.home; tour = null; glyphs(); if (h) { if (Math.abs(wrap(rest(h).lon - g.at.lon)) > 40) g.waft(); look(h, 1.2); g.mark(h.i); } return; } if (tour.on && t < (tour.hold ?? HOLD + tour.on.wait)) return g.look(tour.on.lat, tour.on.lon, 1.6, 1, t < tour.on.wait + .3 ? 45 : m.PAN);
      const go = tour.list.filter(o => o[3]), e = go.filter(o => o[4] <= t).at(-1) ?? go[0]; if (!e) return; const { lat, lon } = follow(all[e[0]]); g.look(lat, lon, 1.15, 1, tour.on && t < go[0][1] ? m.DASH : m.PAN);
    };

    // 拖动、点选、悬停
    const near = (x, y, max) => { if (!g) return null; const r = cv.getBoundingClientRect(); let best = null, far = max; for (const e of all) { if (e.day > b || e.t0 > g.T && !e.due) continue; const s = g.project(e.p); if (s.face < .06) continue; const d = Math.hypot(s.x + r.left - x, s.y + r.top - y) - (e.day >= a ? 6 : 0) - [6, 3, 1, 0][e.s]; if (d < far) { far = d; best = e; } } return best; };
    const aloft = (x, y) => { if (!g) return null; const r = cv.getBoundingClientRect(); for (const f of g.flying()) for (let u = 0; u <= Math.min(f.u, 4.8); u += .25) { const p = g.along(f.r, u); if (Math.hypot(p.x + r.left - x, p.y + r.top - y) < 15) return kev.find(k => k.id === f.id); } return null; }; // 点在烟柱上
    const country = e => all.filter(x => x.c === e.c && x.day <= b).sort((x, y) => y.day - x.day || x.s - y.s), touch = e => { stop(); look(e); flip(e, e.day >= a ? worst() : country(e), e.day >= a ? '' : w.country[e.c]); };
    svg.addEventListener('click', e => { const x = byId.get(e.target.closest('[data-dot]')?.dataset.dot); if (x && !e.metaKey && !e.ctrlKey) { e.preventDefault(); touch(x); } });
    let grab = null; planet.tabIndex = g ? 0 : -1;
    planet.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button') || !g) return; grab = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false }; });
    addEventListener('pointermove', e => {
      if (!grab) { if (g && e.pointerType === 'mouse' && planet.contains(e.target) && !e.target.closest('button')) { const up = aloft(e.clientX, e.clientY), x = !up && near(e.clientX, e.clientY, 12); planet.classList.toggle('in-point', !!(x || up)); if (up) { planet.dataset.tip = [named(up.k[2], lang), t(`在野利用，${flaws(up.n, lang)}`, `Exploited in the wild, ${flaws(up.n, lang)}`, `悪用が確認された脆弱性${up.n}件`)].join('\n'); hint(planet, e.clientX, e.clientY); } else if (x) { planet.dataset.tip = [x.n, [(d => (same(d) ? md : ymd)(d, lang))(new Date(x.day * 864e5).toISOString().slice(0, 10)), w.country[x.c], w.severity[LV[x.s]]].join(t('，', ', ', '、'))].join('\n'); hint(planet, e.clientX, e.clientY); } else if (planet.dataset.tip) { delete planet.dataset.tip; hide(); } } return; }
      if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 6) return; if (!grab.moved) { grab.moved = true; stop(); g.hold(true); planet.classList.add('in-grab'); }
      const k = 57.3 / (g.view.W > 860 ? Math.min(g.view.H * .56, g.view.W * .4) : g.view.W * .56), dx = (e.clientX - grab.x) * k, dy = (e.clientY - grab.y) * k, dt = Math.max(8, performance.now() - grab.t) / 1000; g.at.lon -= dx; g.at.lat = clampN(g.at.lat + (e.pointerType === 'mouse' ? dy : 0), -55, 65); g.vel.lon = g.vel.lon * .6 - dx / dt * .4; g.vel.lat = 0; Object.assign(grab, { x: e.clientX, y: e.clientY, t: performance.now() }); if (still) { g.draw(); pin(); } else g.wake();
    });
    const drop = e => { if (!grab) return; const o = grab; grab = null; planet.classList.remove('in-grab'); if (o.moved) { if (performance.now() - o.t > 90) g.vel.lon = 0; g.free(); g.spin(0); g.hold(false); return; } if (e.type === 'pointerup') { const up = aloft(e.clientX, e.clientY); if (up) return open(up); const x = near(e.clientX, e.clientY, e.pointerType === 'mouse' ? 18 : 28); if (x) touch(x); } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    planet.addEventListener('keydown', e => { if (e.target !== planet || !g) return; const d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (d) { e.preventDefault(); stop(); g.look(clampN(g.at.lat + d[1], -50, 60), g.at.lon + d[0], 3); if (still) g.snap(); else g.wake(); } else if (e.key === 'Enter') { e.preventDefault(); const r = cv.getBoundingClientRect(), v = g.view, c = m.camera(v.W, v.H).C, x = near(r.left + v.W / 2 + c[0] * v.H, r.top + v.H / 2 - c[1] * v.H, 600); if (x) touch(x); } });
    planet.addEventListener('pointerenter', warm, { once: true });

    earth = {
      day(x, y) { a = dayNo(x); b = dayNo(y); clearTimeout(settle); g?.show(b, [], b - a + 1); g?.fly([], true); hail([]); tour = null; sea = null; calm = next = Infinity; cardEl.hidden = false; ahead = null; settle = setTimeout(() => { if (g && !still) { fence(); ahead = { on: scene(g.at.lon) }; } settle = setTimeout(begin, 30); }, 230); }, // 拖着走的时候先换余烬，停下来再引爆。先挑好从哪片海升，隔一下再排标签、点火，不挤在同一帧
      freeze(v) { g?.freeze(v); },
    };
    await breathe(); if (g) { g.look(...m.REST); if (!still) g.snap(); } fence(); begin(); if (seek && g) { g.jump(seek); g.freeze(true); planet.classList.add('in-live'); pin(); } if (g) { g.run(); if (still) pin(); }
  };
  sphere().catch(e => { console.error(e); planet.classList.add('in-flat'); }).then(() => { if (planet.classList.contains('in-flat')) settled(); });

  // 历年大事件：点最近的一个方格，或用方向键按时间走。下面按国家或行业筛的时候，同类的亮着，别的暗下去，翻也只在亮着的里面翻
  const map = $('.in-map'), dots = $$('.in-dot', map).sort((a, b) => a.dataset.k - b.dataset.k), read = $('.in-read'), step = $('.in-step'), alike = $('.in-same'); let at = dots.findIndex(d => d.classList.contains('in-on')), pool = dots.map((_, i) => i), lit = '|';
  const zoomer = $('.in-zoom'), yr = $('b', zoomer), ym = (d, en) => say(lang)(`${d.slice(0, 4)} 年 ${+d.slice(5, 7)} 月`, new Date(d).toLocaleDateString('en-GB', { ...en, month: 'short', timeZone: 'UTC' }), `${d.slice(0, 4)}年${+d.slice(5, 7)}月`);
  const axis = months({ map, dots, lang, still, soft: s => br(title(s, lang)), stampYear: d => ym(d, { year: 'numeric' }), stampDay: d => lang === 'en' ? ym(d, { day: 'numeric' }) : md(d, lang) });
  phrase?.then(() => axis.reword(), () => {});
  const mark = () => { const k = pool.indexOf(at) + 1; $('span', step).textContent = `${k} / ${pool.length}`; map.setAttribute('aria-valuemax', pool.length); map.setAttribute('aria-valuenow', k); }, walk = k => go(pool[clamp(k, pool.length - 1)]), here = () => pool.indexOf(at);
  const tales = new Map($$('.in-all article').map(x => [$('[data-open]', x).dataset.open, x])); // 每起的简介，下面“按年份列出”里都写着，不用另外要
  const go = i => { if (i === at) { axis.pick(i); sign(); return mark(); } dots[at].classList.remove('in-on'); at = i; const d = dots[i]; d.classList.add('in-on'); mark(); map.setAttribute('aria-valuetext', d.dataset.name.replaceAll('\n', t('，', ', ', '、'))); const e = tales.get(d.dataset.id); if (e) read.innerHTML = e.innerHTML.replace(/<(\/?)h6/g, '<$1h4'); axis.pick(i); sign(); };
  // 年和月。换到哪年，就看那年亮着的里面最大的一起；那年没有就不换，图空着
  const loft = k => parseFloat(dots[k].style.getPropertyValue('--y')) || 9, peak = l => l.toSorted((x, y) => loft(x) - loft(y) || y - x)[0];
  const sign = () => { const on = axis.monthly; zoomer.classList.toggle('in-open', on); yr.textContent = on ? axis.year : ''; $$('[data-by]', zoomer).forEach(b => b.setAttribute('aria-pressed', !!b.dataset.by === on)); const [a, b] = $$('[data-yr]', zoomer); a.disabled = axis.year <= FIRST; b.disabled = axis.year >= axis.last; };
  const toYear = (y, open) => { if (open) axis.zoom(true, y); else axis.turn(y); hide(); if (axis.of(at) !== axis.year) { const l = pool.filter(i => axis.of(i) === axis.year); if (l.length) go(peak(l)); } sign(); };
  zoomer.hidden = false; sign(); zoomer.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.yr) toYear(axis.year + +b.dataset.yr); else if (!!b.dataset.by !== axis.monthly) { axis.zoom(!axis.monthly); hide(); sign(); } });
  const light = ({ c = '', i = '' }) => {
    const got = c || i ? dots.flatMap((d, k) => (!c || d.dataset.c === c) && (!i || d.dataset.i === i) ? [k] : []) : [], n = got.length; if (lit === `${c}|${i}`) return n; lit = `${c}|${i}`; pool = n ? got : dots.map((_, k) => k);
    const on = new Set(got.map(k => dots[k].dataset.id)); map.classList.toggle('in-some', n > 0); dots.forEach(d => d.classList.toggle('in-lit', on.has(d.dataset.id))); $$('.in-names span', map).forEach(x => x.classList.toggle('in-lit', on.has(x.dataset.of)));
    if (pool.includes(at)) mark(); else go(peak(got)); alike.hidden = !n; if (n) $('span', alike).textContent = `${[c && w.country[c], i && w.industry[i]].filter(Boolean).join(t('，', ', ', '、'))}${t(`，${n} 起亮着`, `: ${n} lit`, `：${n}件を点灯中`)}`; return n;
  };
  const near = (e, max) => axis.near(e.clientX, e.clientY, max, pool), peek = d => { d.dataset.tip = d.dataset.name; over(d); delete d.dataset.tip; };
  map.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return hide(); const y = axis.axis(e.clientX, e.clientY), i = y ? -1 : near(e, 28); axis.glow(y); axis.point(i); if (i < 0) hide(); else peek(dots[i]); }); map.addEventListener('pointerleave', () => { axis.glow(0); axis.point(-1); hide(); }); addEventListener('scroll', () => axis.point(-1), { passive: true });
  map.addEventListener('click', e => { const y = axis.axis(e.clientX, e.clientY); if (y) { axis.glow(0); axis.point(-1); return toYear(y, true); } const i = near(e, 60); if (i >= 0) go(i); });
  map.addEventListener('keydown', e => { const k = here(), to = { ArrowRight: k + 1, ArrowUp: k + 1, ArrowLeft: k - 1, ArrowDown: k - 1, Home: 0, End: pool.length - 1 }[e.key], y = axis.monthly && { PageUp: -1, PageDown: 1 }[e.key]; if (to != null) { e.preventDefault(); walk(to); if (still || !axis.monthly) peek(dots[at]); else hide(); } else if (y) { e.preventDefault(); toYear(axis.year + y); } else if (e.key === 'Escape' && axis.monthly) { axis.zoom(false); hide(); sign(); } else if (e.key === 'Enter') $('[data-open]', read).click(); });
  step.hidden = false; step.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) walk(here() + +b.dataset.step); });

  // 台账
  const form = $('.in-filter'), pager = $('.in-pager'), win = $('.in-win'), SIZE = 20;
  let page = 0, target = '', turnNo = 0, asking, redo;
  const state = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim().slice(0, 100)]).filter(([, v]) => v));
  // 不带条件的第一页就写在页面里，一共几起也写着，不用问；断网时它也还在
  $('noscript', list)?.remove(); const first = { page: 0, n: +box.n, claimed: +box.claimed, gone: +box.gone, pages: Math.ceil(box.n / SIZE), html: list.innerHTML, ids: new Set($$('.in-row', list).map(x => x.id.slice(2))) }; let here1 = true; // here1：现在摆着的就是它
  const put = (k, v) => { const x = form.elements[k]; if (k === 'd' && PAIR.test(v)) { $('[data-extra]', x)?.remove(); const o = new Option(days(...v.split('~')), v); o.dataset.extra = ''; x.append(o); } x.value = v; if (x.tagName === 'SELECT' && x.selectedIndex < 0) x.value = ''; };
  const busy = v => { list.classList.toggle('in-busy', v); list.setAttribute('aria-busy', v); };
  const tell = ({ n, claimed, gone, pages }) => {
    const sum = n - claimed - gone, down = $('[data-down]', alike), half = form.elements.d.value === '182';
    count.textContent = t(`${num(sum, 'zh')} 起${claimed ? `，另有 ${claimed} 起仅攻击者声称，没算进去` : ''}${gone ? `，${gone} 起已撤回` : ''}`, `${num(sum, 'en')} incident${sum === 1 ? '' : 's'}${claimed ? `, plus ${claimed} attacker-only claim${claimed === 1 ? '' : 's'}, not counted` : ''}${gone ? `, ${gone} retracted` : ''}`, `${num(sum, 'ja')}件${claimed ? `。ほかに攻撃者の主張のみが${claimed}件（件数に含めず）` : ''}${gone ? `、撤回済み${gone}件` : ''}`);
    pager.hidden = pages < 2; $('span', pager).textContent = `${page + 1} / ${pages}`; $('[data-go="-1"]', pager).disabled = !page; $('[data-go="1"]', pager).disabled = page >= pages - 1;
    down.hidden = !n; down.textContent = t(`看下面${half ? '近半年的' : ''} ${n} 条记录`, `See the ${n} ${n === 1 ? 'entry' : 'entries'} ${half ? 'from the past six months' : 'below'}`, `${half ? '直近半年の' : '下の'}${n}件の記録を見る`);
  };
  // 没取到：原来的位置换成一句话和重试。翻页时翻页那排还在，能翻回去
  const lost = () => { here1 = false; count.textContent = ''; $('[data-down]', alike).hidden = true; list.innerHTML = br(`<div class="in-none" role="alert"><p>${LOST}</p><button type="button" class="in-again">${AGAIN}</button></div>`); if (page) { $('[data-go="-1"]', pager).disabled = false; $('[data-go="1"]', pager).disabled = true; } else pager.hidden = true; };
  // 画一页。能不能画成都如实返回；中途又改了条件的，算作废
  const draw = async () => {
    const f = state(), id = target, me = ++turnNo; asking?.abort(); asking = new AbortController(); redo = draw;
    $('[type=reset]', form).hidden = !Object.keys(f).length; light(f); $$('.in-grid button').forEach(x => x.classList.toggle('in-on', !!(f.c || f.i) && f.d === '182' && (x.dataset.c ?? '') === (f.c ?? '') && (x.dataset.i ?? '') === (f.i ?? '')));
    const u = new URL(location); u.search = new URLSearchParams({ ...f, ...(id ? { e: id } : {}) }); history.replaceState(history.state, '', u);
    if (!Object.keys(f).length && !page && (!id || first.ids.has(id))) { busy(false); if (!here1) list.innerHTML = first.html; here1 = true; $$('details[open]', list).forEach(d => { d.open = false; }); if (id) $('details', document.getElementById(`e-${id}`)).open = true; tell(first); return true; }
    busy(true);
    try {
      const got = await (await store()).list(f, { page, at: id, signal: asking.signal }); if (me !== turnNo) return false; const html = br(rows(got.items, w, { open: id, byDay: f.o !== 'a', days: got.days }));
      page = got.page; here1 = false; for (const e of got.items) have.set(e.id, e); list.innerHTML = html || `<p class="in-none">${t('没有符合条件的事件。', 'No incidents match.', '条件に合う攻撃はありません。')}</p>`; tell(got); busy(false); return true;
    } catch (e) { if (me !== turnNo) return false; busy(false); lost(); return false; }
  };
  const wipe = () => { for (const x of form.elements) if (x.name) x.value = ''; }; // 不用 form.reset()：它会触发清除按钮的处理，把刚打开的那条又关上
  const HANDS = ['wheel', 'touchstart', 'pointerdown', 'keydown'], filter = async (f, to = win) => { rouse(3000); wipe(); for (const [k, v] of Object.entries(f)) put(k, v); target = ''; page = 0; to.scrollIntoView(); let moved = false; const hand = () => { moved = true; }; for (const k of HANDS) addEventListener(k, hand, { capture: true, passive: true }); await draw(); for (const k of HANDS) removeEventListener(k, hand, true); if (!moved) requestAnimationFrame(() => to.scrollIntoView()); }; // 先动身，再等上面的大事件图变完高矮、记录也到了，对准一次。等的时候人自己滚走了，就不拉回来
  const loaded = async () => { if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', () => setTimeout(r), { once: true })); await document.fonts.ready; }; // 从链接进来时，等浏览器自己跳完 #ledger、字体也到了再定位
  // 定位以后再盯一会儿：Safari 有时这时候才去跳 #ledger，会把位置抢走。人一动手就不管了
  const land = (el, block) => { rouse(3000); const from = performance.now(), quit = () => { cancelAnimationFrame(id); HANDS.forEach(k => removeEventListener(k, quit, true)); html.style.scrollBehavior = ''; }; let id; HANDS.forEach(k => addEventListener(k, quit, { capture: true, passive: true })); const go = () => { if (el.isConnected) el.scrollIntoView({ block, behavior: 'instant' }); if (el.isConnected && performance.now() - from < 1500) id = requestAnimationFrame(go); else quit(); }; go(); };
  // 首屏的损失金额：展开页底的“数据说明”，停在写明算了哪几起的那一条
  const sums = $('#loss'), tally = () => { if (sums) { sums.closest('details').open = true; sums.tabIndex = -1; sums.focus({ preventScroll: true }); land(sums, 'start'); } }; $('.in-stats a')?.addEventListener('click', e => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); tally(); } }); if (location.hash === '#loss' && !new URLSearchParams(location.search).get('e')) loaded().then(tally);
  // 打开某一条：清掉条件，翻到它在的那一页。没取到就停在那句话上，重试接着开它。编号写得不对的，当作没带
  const open = async (id, enter) => {
    rouse(3000); wipe(); target = /^\d{4}-\d\d-\d\d-[a-z0-9-]{1,69}$/.test(id) ? id : ''; page = 0; const me = turnNo + 1, ok = await draw(); if (me !== turnNo) return; if (!ok) redo = () => open(id); if (enter) await loaded();
    const el = target && document.getElementById(`e-${target}`); if (!el) { if (!ok) land(win, 'start'); else html.style.scrollBehavior = ''; return; }
    const block = el.offsetHeight > innerHeight * .8 ? 'start' : 'center'; if (enter) land(el, block); else el.scrollIntoView({ block }); $('summary', el).focus({ preventScroll: true });
  };
  form.hidden = false; $('[type=reset]', form).hidden = true; form.elements.q.maxLength = 100; form.addEventListener('focusin', warm, { once: true }); tell(first);
  alike.addEventListener('click', e => { if (e.target.closest('[data-down]')) win.scrollIntoView(); else if (e.target.closest('[data-all]')) { wipe(); target = ''; page = 0; draw(); map.focus({ preventScroll: true }); } });
  let wait; const later = e => { clearTimeout(wait); if (!e.isComposing) wait = setTimeout(() => { target = ''; page = 0; draw(); }, box.api && e.target.name === 'q' ? 300 : 120); }; form.addEventListener('input', later); form.addEventListener('compositionend', later); // 输入法还没上屏的拼音、假名不拿去搜
  list.addEventListener('click', e => { if (e.target.closest('.in-again')) { list.tabIndex = -1; list.focus({ preventScroll: true }); redo(); } });
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(() => { clearTimeout(wait); target = ''; page = 0; draw(); }));
  pager.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; target = ''; page = Math.max(0, page + +g.dataset.go); draw(); win.scrollIntoView(); });
  document.addEventListener('click', e => { const a = e.target.closest('[data-open]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(a.dataset.open); } });

  // 这条有误：点了会开邮件软件。没装的人什么也看不到，所以点完在旁边放上收件地址和复制
  const copy = async s => { try { await navigator.clipboard.writeText(s); return true; } catch { const x = Object.assign(document.createElement('textarea'), { value: s, readOnly: true }); x.style.cssText = 'position:fixed;opacity:0'; document.body.append(x); x.select(); const ok = document.execCommand('copy'); x.remove(); return ok; } };
  list.addEventListener('click', e => {
    const a = e.target.closest('.in-err'), b = e.target.closest('[data-copy]'); if (a && !a.parentNode.nextElementSibling) { const p = document.createElement('p'); p.className = 'in-sent'; p.innerHTML = br(t(`没弹出邮件？发到 <b>${w.mail}</b><span><button type="button" data-copy="to">复制邮箱</button><button type="button" data-copy="text">复制内容</button></span><span role="status"></span>`, `No email window? Write to <b>${w.mail}</b><span><button type="button" data-copy="to">Copy address</button><button type="button" data-copy="text">Copy text</button></span><span role="status"></span>`, `メールが開かない場合の宛先 <b>${w.mail}</b><span><button type="button" data-copy="to">アドレスをコピー</button><button type="button" data-copy="text">内容をコピー</button></span><span role="status"></span>`)); a.parentNode.after(p); }
    if (b) { const p = b.closest('.in-sent'), body = new URLSearchParams(new URL($('.in-err', p.previousElementSibling).href).search); copy(b.dataset.copy === 'to' ? w.mail : `${body.get('subject')}\n\n${body.get('body').replace(/\r\n/g, '\n')}`).then(ok => { const said = $('[role=status]', p); said.textContent = ok ? t('已复制', 'Copied', 'コピーしました') : t('复制失败，请手动选中', 'Copy failed, please select it', 'コピーできませんでした。選択してコピーしてください'); clearTimeout(p.clock); p.clock = setTimeout(() => { said.textContent = ''; }, 2400); }); }
  });

  // 地区和行业：整张表只占一个 Tab 位，方向键在格子之间走
  const grid = $('.in-grid'), cells = $$('button', grid);
  cells.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
  const hop = (b, dx, dy) => { const tr = b.closest('tr'), all = [...grid.rows], y = all.indexOf(tr), x = b.parentElement.cellIndex; for (let i = x + dx, j = y + dy; j >= 0 && j < all.length && i >= 0 && i < tr.cells.length; i += dx, j += dy) { const to = $('button', all[j].cells[i]); if (to) return to; } };
  grid.addEventListener('keydown', e => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key], b = e.target.closest('button'); if (!d || !b) return; e.preventDefault(); const to = hop(b, ...d); if (to) { b.tabIndex = -1; to.tabIndex = 0; to.focus(); } });
  grid.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { c, i } = b.dataset, f = { ...(c ? { c } : {}), ...(i ? { i } : {}) }; filter({ ...f, d: '182' }, light(f) ? $('.in-bigs') : win); }); // 有同类的大事件就先停在大事件图，没有就直接到记录

  document.addEventListener('click', e => { const a = e.target.closest('[data-filter]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); filter({ c: a.dataset.filter }); } });
  const p = new URLSearchParams(location.search), html = document.documentElement; if ([...p.keys()].some(k => 'eqcistdo'.includes(k))) html.style.scrollBehavior = 'auto'; // 带着条件进来的，不要一路滑过去
  for (const k of ['q', 'c', 'i', 's', 't', 'd', 'o']) if (p.get(k)) put(k, p.get(k));
  if (p.get('e')) open(p.get('e'), true); else if ([...p.keys()].some(k => 'qcistdo'.includes(k))) draw().then(loaded).then(() => { if (!scrollY || location.hash === '#ledger' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') land(win, 'start'); else html.style.scrollBehavior = ''; }); // 带着条件从链接进来的，直接落到记录上
}
