// 首屏的地球和时间轴、大事件图、台账筛选。上半部分构建时也会用到，顶层不能碰 DOM
const ARROW = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5"/></svg>';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const LV = ['critical', 'high', 'medium', 'low'];
export const label = (pair, t) => t(...pair);
export const num = (n, lang) => n.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB');
// 大数字：[数值, 单位]
export const big = (n, lang) => { const f = (v, u) => [v >= 100 ? Math.round(v).toLocaleString('en') : String(+v.toFixed(v >= 10 ? 1 : 2)), u]; return lang === 'zh' ? n >= 1e8 ? f(n / 1e8, '亿') : n >= 1e4 ? f(n / 1e4, '万') : [num(n, lang), ''] : n >= 1e9 ? f(n / 1e9, 'bn') : n >= 1e6 ? f(n / 1e6, 'm') : n >= 1e4 ? f(n / 1e3, 'k') : [num(n, lang), '']; };
// 日期写法
export const md = (d, zh) => zh ? `${+d.slice(5, 7)} 月 ${+d.slice(8)} 日` : new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const ymd = (d, zh) => zh ? `${d.slice(0, 4)} 年 ${md(d, zh)}` : `${md(d, zh)} ${d.slice(0, 4)}`;
export const span = (a, b, zh) => a === b ? md(a, zh) : a.slice(0, 7) === b.slice(0, 7) ? zh ? `${md(a, zh)}至 ${+b.slice(8)} 日` : `${+a.slice(8)}–${md(b, zh)}` : zh ? `${md(a, zh)}至 ${md(b, zh)}` : `${md(a, zh)} to ${md(b, zh)}`;
export const short = s => s.replace(/\s*[（(].*$/, '').trim() || s; // 名单和图上只写机构名，括号里的说明留给详情
// 机构名的换行点：只在词的前面断，单字跟着相邻的词，“与、和、及”跟后面的词；短括号整块换行。样式里配 keep-all，别处不会断
const cut = globalThis.Intl?.Segmenter && new Intl.Segmenter('zh', { granularity: 'word' }), han = /[\u3040-\u30ff\u4e00-\u9fff]/, mark = /[^\p{L}\p{N}]$/u, and = /^[与和及]$/;
const glue = /(印度尼西亚|马来西亚|塔斯马尼亚|昆士兰州|内布拉斯加州|道格拉斯县|印第安纳州|得克萨斯州|约翰内斯堡|伊莱克斯|冬奥会|再保险|(?:账|编|(?:银行|信用|会员)?卡|身份证|证件|护照|驾照)号(?=外))/; // 分词器会从中间切开的。最后一组是怕把“账号外泄”切成“账、号外、泄”
export const words = s => { let out = '', prev = '', lone = false; for (const x of s.split(glue).flatMap((p, i) => i % 2 || !cut ? [p] : [...cut.segment(p)].map(c => c.segment))) { if (!x) continue; if (prev && !lone && (x.length > 1 || and.test(x)) && !mark.test(x) && !mark.test(prev) && (han.test(x) || han.test(prev))) out += '<wbr>'; lone = x.length === 1 && han.test(x) && (and.test(x) || and.test(prev) || !han.test(prev)); out += esc(x); prev = x; } return out; };
export const title = s => han.test(s) ? s.split(/(（[^（）]{1,14}）)/).map((x, i) => i % 2 ? `<wbr><span class="in-unit">${words(x)}</span>` : words(x)).join('') : esc(s);
export const attacks = (n, zh) => zh ? `${n} 起` : `${n} attack${n === 1 ? '' : 's'}`;

const safe = url => /^https?:\/\//.test(url) ? esc(url) : '#';
const link = (url, text) => `<a href="${safe(url)}" target="_blank" rel="noopener nofollow">${text}</a>`;
const size = (e, w, exact) => { if (!e.a) return ''; const zh = w.lang === 'zh', [n, unit, how, maybe] = e.a, [v, u] = exact || n < 1e6 ? [num(n, w.lang), ''] : big(n, w.lang); return `${maybe ? zh ? '可能' : 'possibly ' : ''}${['', zh ? '约 ' : 'about ', zh ? '至少 ' : 'at least '][how] || (zh && maybe ? ' ' : '')}${zh ? `${v} ${u}` : `${v}${u} `}${w.unit[unit]}`; };

// 确认状态、来源和核对日期：不用点开就能看到
export function cite(e, w) {
  const zh = w.lang === 'zh', t = (a, b) => zh ? a : b;
  const src = e.src.map(([, pub, url, , , origin, , archive, dead]) => `<span>${link(dead && archive ? archive : url, esc(pub))}${origin && origin !== 'org' ? t(`（转自${esc(origin)}）`, ` (from ${esc(origin)})`) : ''}${dead ? archive ? t('（原链接失效，这是存档）', ' (original gone, archived copy)') : t('（链接已失效）', ' (link gone)') : ''}</span>`).join(t('、', ', '));
  return `<p class="in-cite">${e.r ? `<b>${t(`${e.r[0]} 撤回：${esc(e.r[1])}`, `Retracted ${e.r[0]}: ${esc(e.r[1])}`)}</b>` : ''}<span class="in-st">${w.status[e.st]}</span><span>${t('来源：', 'Source: ')}${src}${e.iv < 2 && e.st === 'media' ? t('（只有这一个来源）', ' (single source)') : ''}</span><span>${t(`${e.ck} 核对`, `Checked ${e.ck}`)}</span></p>`;
}
// 一起事件的简介，首屏和大事件图共用
export function brief(e, w, h = 'h3', dated = false) {
  const zh = w.lang === 'zh', t = (a, b) => zh ? a : b, much = size(e, w) || (e.l ? t(`损失 ${esc(e.l)}`, `${esc(e.l)} lost`) : '');
  return `<div><p class="in-meta"><span class="in-tag in-t-${e.s}">${w.severity[e.s]}</span><span>${[dated ? ymd(e.d[1], zh) : '', esc(w.country[e.c]), w.industry[e.i], w.type[e.t]].filter(Boolean).join(t('，', ', '))}</span></p><${h}>${title(e.n)}</${h}>${much ? `<p class="in-size">${much}</p>` : ''}</div>
    <div><p class="in-sum">${esc(e.x)}</p>${cite(e, w)}<p class="in-go"><a href="?e=${esc(e.id)}#ledger" data-open="${esc(e.id)}">${t('看完整记录', 'Full entry')}</a><span>${t('摘要由 AI 起草', 'Summary drafted by AI')}</span></p></div>`;
}
// 地球上那张小卡片：名称、日期、等级和信源，不用再点一次
export const card = (e, w) => { const zh = w.lang === 'zh'; return `<div class="in-shown"><p class="in-meta"><span class="in-tag in-t-${e.s}">${w.severity[e.s]}</span><span>${[(e.d[1].slice(0, 4) === w.last.slice(0, 4) ? md : ymd)(e.d[1], zh), esc(w.country[e.c]), w.type[e.t]].join(zh ? '，' : ', ')}</span></p><p class="in-title"><b>${title(e.n)}</b></p>${cite(e, w)}<p class="in-go"><a href="?e=${esc(e.id)}#ledger" data-open="${esc(e.id)}">${zh ? '看完整记录' : 'Full entry'}</a></p></div>`; };
// 名单的先后：先看等级；同级里看公布了多少人、账号或记录，只比量级（几亿、几千万、几百万……）。口径不同，同一量级分不出高下，字也一样大。
// 只公布了机构数、设备数或金额的，跟人数没法比，排在同级后面；什么都没公布的再往后。都不替它估
const COUNTED = ['people', 'accounts', 'records'];
export const tier = e => COUNTED.includes(e.a?.[1]) ? String(Math.round(e.a[0])).length - 1 : -1;
const told = e => e.a || e.o || e.l ? 1 : 0;
export const heft = (x, y) => LV.indexOf(x.s) - LV.indexOf(y.s) || tier(y) - tier(x) || (tier(x) < 0 ? told(y) - told(x) : y.a[0] - x.a[0]) || y.d[1].localeCompare(x.d[1]) || x.id.localeCompare(y.id); // 同一量级里再按数字和日期，只为每次打开顺序都一样
// 每起是哪年公开的，近一年的写到月。同一家公司几起写出来一样的，就写细一点，靠它分得清
export const stamps = (list, w) => {
  const zh = w.lang === 'zh', near = `${w.last.slice(0, 4) - 1}${w.last.slice(4)}`, en = (d, o) => new Date(d).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' }), out = new Map();
  const ways = [d => zh ? `${d.slice(0, 4)} 年` : d.slice(0, 4), d => zh ? `${d.slice(0, 4)} 年 ${+d.slice(5, 7)} 月` : en(d, { month: 'short', year: 'numeric' }), d => zh ? ymd(d, zh) : en(d, { day: 'numeric', month: 'short', year: 'numeric' })];
  const put = (l, k) => { for (const [, g] of Map.groupBy(l, e => `${short(e.n)}|${ways[k](e.d[1])}`)) if (g.length > 1 && k < 2) put(g, k + 1); else for (const e of g) out.set(e.id, ways[k](e.d[1])); };
  put(list.filter(e => e.d[1] > near), 1); put(list.filter(e => e.d[1] <= near), 0); return out;
};
// 最重的一批直接写在页面里：没脚本、数据还没到的时候看这份。有脚本时由 cloud.js 接手
export const listing = (list, when) => list.map(e => `<li class="in-t-${e.s}"><a href="?e=${esc(e.id)}#ledger"><b>${title(short(e.n))}</b> <i>${esc(e.m)} <time>${when.get(e.id)}</time></i></a></li>`).join('');

export function row(e, w, open = false, dated = false) {
  const zh = w.lang === 'zh', t = (a, b) => zh ? a : b, claimed = e.st === 'claimed', outside = t('（第三方统计）', ' (third-party count)'), much = size(e, w, true), sep = t('、', ', ');
  // 每项说法后面标来源序号，和来源列表对应
  const ref = k => (e.ev[k] ?? []).map(i => `<sup>${i + 1}</sup>`).join('');
  const about = { affected: t('数量', 'Figures'), type: t('攻击类型', 'Type'), personalData: t('个人数据', 'Personal data'), actor: t('谁干的', 'Who did it'), date: t('日期', 'Date'), loss: t('损失', 'Loss'), confirm: t('是否属实', 'Whether it happened'), other: t('说法不一', 'Accounts differ') };
  const facts = [
    [t('受影响', 'Affected'), much && much + (e.a[4] ? outside : ''), 'affected'],
    [t('泄露个人数据', 'Personal data exposed'), e.p !== 'unknown' && w.personalData[e.p], 'personalData'],
    [t('攻击类型', 'Type'), e.t !== 'undisclosed' && w.type[e.t], 'type'],
    [t('攻击者', 'Attacker'), e.by && `${esc(e.by[0])}${t(`（${esc(e.by[1])}）`, ` (${esc(e.by[1])})`)}`, 'actor'],
    [t('攻击日期', 'Attack date'), e.d[0], 'attack'],
    ...(e.o ? [[t('波及机构', 'Organisations hit'), t(`${e.o[1] ? '至少 ' : ''}${e.o[0]} 家`, `${e.o[1] ? 'at least ' : ''}${e.o[0]}`) + (e.o[2] ? outside : ''), 'orgs']] : []),
    ...(e.l ? [[t('损失', 'Loss'), esc(e.l), 'loss']] : []),
    [t('首次披露', 'First disclosed'), `${e.d[1]}${e.db === 'earliest' ? t('（按找到的最早报道）', ' (earliest report found)') : ''}`, 'disclosed'],
    [t('确认状态', 'Status'), t(`${w.status[e.st]}，${e.iv} 个独立来源`, `${w.status[e.st]}, ${e.iv} independent source${e.iv === 1 ? '' : 's'}`)],
    [t('定级依据', 'Severity basis'), e.b.map(b => w.basis[b]).join(t('；', '; '))],
  ], gaps = facts.filter(f => !f[1]).map(f => zh ? f[0] : f[0].toLowerCase());
  return `<article class="in-row${claimed ? ' in-claimed' : ''}${e.r ? ' in-gone' : ''}${dated ? ' in-dated' : ''}" id="e-${esc(e.id)}"><details${open ? ' open' : ''}><summary>
    ${dated ? `<time datetime="${e.d[1]}">${e.d[1]}</time>` : ''}<span class="in-tag in-t-${e.s}">${e.r ? t('已撤回', 'Retracted') : claimed ? w.status.claimed : w.severity[e.s]}</span><b>${title(e.n)}</b><span class="in-c">${esc(w.country[e.c])}<i>${t('，', ', ')}${w.industry[e.i]}</i></span><span class="in-k">${w.type[e.t]}</span><span class="in-a">${much}</span></summary>
    <div class="in-full"><div><p>${esc(e.x)}</p>${e.v?.length ? `<p class="in-vic"><b>${t('已确认受影响的下游机构', 'Confirmed downstream organisations')}${ref('victims')}</b>${e.v.map(esc).join(sep)}</p>` : ''}
      ${e.ds ? `<div class="in-diff"><b>${t('来源说法不一致', 'Sources disagree')}</b>${e.ds.map(([k, sides]) => `<p>${about[k]}${t('：', ': ')}${sides.map(([x, r]) => `${esc(x)}${r.map(i => `<sup>${i + 1}</sup>`).join('')}`).join(t('；', '; '))}</p>`).join('')}</div>` : ''}
      <ol class="in-srcs">${e.src.map(([title, pub, url, date, kind, origin, seen, archive, dead]) => `<li>${link(url, esc(title))}<span>${[esc(pub), w.sourceKind[kind], origin ? origin === 'org' ? t('转载机构公告', 'reprint of the organisation’s notice') : t(`转自${esc(origin)}`, `from ${esc(origin)}`) : '', date ? t(`<time>${esc(date)}</time> 发布`, `published <time>${esc(date)}</time>`) : '', t(`<time>${seen}</time> 访问`, `accessed <time>${seen}</time>`), dead ? t(`${dead} 发现链接失效`, `link gone since ${dead}`) : ''].filter(Boolean).join(t('，', ', '))}${archive ? `${t('，', ', ')}${link(archive, t('存档', 'archived copy'))}` : ''}</span></li>`).join('')}</ol>
      ${e.h ? `<div class="in-hist"><b>${t('修改记录', 'Changes')}</b>${e.h.map(([d, c, why, url]) => `<p><time>${d}</time> ${esc(c)}${t('。原因：', '. Reason: ')}${esc(why)}${url ? ` ${link(url, t('依据', 'Source'))}` : ''}</p>`).join('')}</div>` : ''}</div>
      <div><dl>${facts.filter(f => f[1]).map(([k, v, r]) => `<div><dt>${k}</dt><dd>${v}${r ? ref(r) : ''}</dd></div>`).join('')}${gaps.length ? `<div><dt>${t('未披露', 'Not disclosed')}</dt><dd class="in-gap">${gaps.join(sep)}</dd></div>` : ''}</dl><p class="in-id">${t(`${e.d[2]} 收录，${e.ck} 核对`, `Added ${e.d[2]}, checked ${e.ck}`)}<br>${t('编号', 'ID')} ${esc(e.id)}</p></div></div></details>${cite(e, w)}</article>`;
}
// 台账：按日期排时，同一天的放在一个日期下面
export function rows(all, w, { from = 0, to = all.length, open, byDay = true } = {}) {
  const zh = w.lang === 'zh', n = byDay && Map.groupBy(all.filter(e => e.st !== 'claimed' && !e.r), e => e.d[1]); let day;
  return all.slice(from, to).map(e => { const head = byDay && e.d[1] !== day ? `<h3 class="in-day"><time datetime="${e.d[1]}">${(e.d[1].slice(0, 4) === w.last.slice(0, 4) ? md : ymd)(e.d[1], zh)}</time><span>${attacks(n.get(e.d[1])?.length ?? 0, zh)}</span></h3>` : ''; day = e.d[1]; return head + row(e, w, e.id === open, !byDay); }).join('');
}

export function intel() {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], w = JSON.parse($('#in-words').textContent), zh = w.lang === 'zh', t = (a, b) => zh ? a : b;
  const clamp = (n, max) => Math.max(0, Math.min(max, n));

  // 更新中断时如实显示
  const stamp = $('.in-stamp'), late = Math.floor((Date.now() - Date.parse(stamp.dataset.success)) / 864e5);
  if (late >= 2) { stamp.classList.add('in-stale'); stamp.append(`${t('，', ', ')}${stamp.dataset.stale.replace('{n}', late)}`); }

  // 台账数据，用到时才加载
  const list = $('.in-rows'), count = $('.in-count'); let data, loading;
  const load = () => data ? Promise.resolve(data) : loading ??= fetch(list.dataset.src).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(j => { data = j.events.map(e => ({ ...e, k: [e.n, e.n2, e.x, w.country[e.c], w.industry[e.i], w.type[e.t], e.id, ...(e.v ?? []), ...(e.by ?? []), ...e.src.map(x => x[1])].join(' ').toLowerCase() })); return data; }).catch(() => { loading = null; count.textContent = t('数据没有加载成功，请刷新重试。', 'The data did not load. Please refresh.'); throw 0; });

  // 提示框：第一行是数值。内容只用 textContent
  const tip = $('.in-tip'), hide = () => { tip.hidden = true; $$('.in-hot').forEach(x => x.classList.remove('in-hot')); };
  const hint = (el, x, y) => { $$('.in-hot').forEach(n => n !== el && n.classList.remove('in-hot')); el.classList.add('in-hot'); tip.replaceChildren(...el.dataset.tip.split('\n').map((s, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: s }))); tip.hidden = false; const b = tip.getBoundingClientRect(); tip.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, x - b.width / 2))}px`; tip.style.top = `${y - b.height - 14 < 76 ? y + 18 : y - b.height - 14}px`; };
  const over = el => { const b = el.getBoundingClientRect(); hint(el, b.left + b.width / 2, b.top); };
  document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-tip]'); if (el) hint(el, e.clientX, e.clientY); else if (!tip.hidden && !e.target.closest?.('.in-map')) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el && el.matches(':focus-visible')) over(el); else hide(); });
  addEventListener('scroll', hide, { passive: true });

  // 首屏：点一天（或拖动、左右键），日期、数字和地球一起换
  const hero = $('.in-hero'), when = $('.in-when'), n = $('.in-n'), see = $('.in-see'), sky = $('.in-cloud'), back = $('.in-back'), holdB = $('.in-hold'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (new Date(Date.now() + 288e5).toISOString().slice(0, 10) > hero.dataset.asof) when.textContent = md(w.last, zh); // 页面不是今天生成的，就不写“昨日”
  const home = { when: when.textContent, n: n.textContent }, same = d => d.slice(0, 4) === w.last.slice(0, 4);
  const month = d => zh ? `${d.slice(0, 4)} 年 ${+d.slice(5, 7)} 月` : new Date(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const days = (a, b) => a.slice(0, 4) !== b.slice(0, 4) ? zh ? `${month(a)}至 ${month(b)}` : `${month(a)} to ${month(b)}` : same(a) ? span(a, b, zh) : zh ? `${a.slice(0, 4)} 年 ${span(a, b, zh)}` : `${span(a, b, zh)} ${a.slice(0, 4)}`;
  let earth, cloud, range = `${w.last}~${w.last}`;
  const show = (a, b) => {
    range = `${a}~${b}`; const first = b === w.last && a === b;
    $$('.in-col').forEach(c => c.classList.toggle('in-on', `${c.dataset.a}~${c.dataset.b}` === range)); back.hidden = first; earth?.day(a, b);
    const k = $('.in-col.in-on').dataset.n.split(',').reduce((x, v) => x + +v, 0); see.hidden = !k; see.href = `?d=${range}#ledger`; $('span', see).textContent = t(`看这 ${k} 起`, k === 1 ? 'See this one' : `See all ${k}`);
    when.textContent = first ? home.when : days(a, b); n.textContent = first ? home.n : k;
  };
  see.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); filter({ d: range }); }); // 去下面的记录，只列选中的那几天
  back.addEventListener('click', () => { show(w.last, w.last); sync(); $('.in-field [role=tabpanel]:not([hidden]) .in-bars').focus({ preventScroll: true }); });
  const sync = () => $$('.in-bars').forEach(bars => { const cols = $$('.in-col', bars), i = cols.findIndex(c => c.classList.contains('in-on')), c = cols[i < 0 ? cols.length - 1 : i]; bars.setAttribute('aria-valuenow', cols.indexOf(c) + 1); bars.setAttribute('aria-valuetext', c.dataset.tip.replaceAll('\n', t('，', ', '))); });
  $$('.in-bars').forEach(bars => {
    const cols = $$('.in-col', bars), set = i => { const c = cols[clamp(i, cols.length - 1)]; if (range !== `${c.dataset.a}~${c.dataset.b}`) show(c.dataset.a, c.dataset.b); sync(); return c; };
    const at = e => { const r = bars.getBoundingClientRect(); return clamp(Math.floor((e.clientX - r.left) / r.width * cols.length), cols.length - 1); };
    let down = false;
    for (const c of cols) { const v = c.dataset.n.split(','), all = v.reduce((x, y) => x + +y, 0); c.dataset.tip = [attacks(all, zh), span(c.dataset.a, c.dataset.b, zh), LV.filter((_, i) => +v[i]).map(l => `${w.severity[l]} ${v[LV.indexOf(l)]}`).join(t('，', ', '))].filter(Boolean).join('\n'); }
    bars.addEventListener('pointerdown', e => { if (e.button) return; down = true; if (e.pointerType === 'mouse') set(at(e)); });
    bars.addEventListener('pointermove', e => { if (down && e.buttons) set(at(e)); else down = false; });
    bars.addEventListener('click', e => { set(at(e)); });
    bars.addEventListener('keydown', e => { const now = +bars.getAttribute('aria-valuenow') - 1, to = { ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, PageUp: now + 7, PageDown: now - 7, Home: 0, End: cols.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); over(set(to)); });
    bars.go = set; bars.addEventListener('pointerenter', () => load().catch(() => {}), { once: true }); bars.addEventListener('focus', () => load().catch(() => {}), { once: true });
  });
  // 标签切换：点击、左右键、Home / End
  const tabs = $$('.in-tabs [role=tab]'), turn = (b, focus) => { tabs.forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; }); if (focus) b.focus(); $$('.in-field [role=tabpanel]').forEach(p => { p.hidden = p.id !== b.getAttribute('aria-controls'); }); $('.in-ctl').dataset.on = b.id; };
  tabs.forEach((b, i) => { b.addEventListener('click', () => turn(b)); b.addEventListener('keydown', e => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); turn(tabs[(to + tabs.length) % tabs.length], true); }); });

  // 名单：全部历史从重到轻，和选中哪一天无关。快滚到时才开始排，没加载成功就留着页面里最重的那一批
  const grow = async () => {
    const [m, all] = await Promise.all([import('./cloud.js'), load(), document.fonts.ready, ...[400, 500, 600].map(k => document.fonts.load(`${k} 20px Inter`))]), list = all.filter(e => e.st !== 'claimed' && !e.r).sort(heft), jumps = $$('[data-level]');
    cloud = m.cloud(sky, {
      list, when: stamps(list, w), still, names: w.severity, end: t(`${num(list.length, 'zh')} 起到这里，下面从头再来`, `That is all ${num(list.length, 'en')}. Starting over.`), head: (s, k) => `<em class="in-tag in-t-${s}">${w.severity[s]}</em>${attacks(num(k, w.lang), zh)}`, brief: e => brief(e, w, 'h3', true),
      onlevel: s => jumps.forEach(b => { if (b.dataset.level === s) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }),
    });
    if (holdB.getAttribute('aria-pressed') === 'true') cloud.freeze(true); $('.in-move').hidden = false; $$('[data-move]').forEach(b => b.addEventListener('click', () => cloud.step(+b.dataset.move))); jumps.forEach(b => b.addEventListener('click', () => cloud.jump(b.dataset.level)));
  };
  sky.classList.add('in-soon');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); grow().catch(e => { sky.classList.remove('in-soon'); if (e) console.error(e); }); } }, { rootMargin: '900px' }).observe(sky);

  // 停住画面：地球和名单一起停
  const holds = $$('.in-hold'), freeze = v => { holds.forEach(b => { b.setAttribute('aria-pressed', v); }); earth?.freeze(v); cloud?.freeze(v); };
  if (!still) holds.forEach(b => { b.hidden = false; b.addEventListener('click', () => freeze(b.getAttribute('aria-pressed') !== 'true')); });

  // 地球：爆点、国家标签和卡片。脚本和落点数据只在这一页加载
  const planet = $('.in-planet'), cardEl = $('.in-card'), tags = $('.in-at'), dayNo = d => Date.parse(d) / 864e5, slim = matchMedia('(max-width: 860px)'); // 和 globe.js 里 camera() 换机位的宽度一致
  const sphere = async () => {
    const [m, j] = await Promise.all([import('./globe.js'), fetch(planet.dataset.src).then(r => { if (!r.ok) throw r.status; return r.json(); })]), svg = $('.in-dots', planet), cv = $('canvas', planet), seek = +new URLSearchParams(location.hash.slice(1)).get('t') || 0; // 调试用：地址后加 #t=8 直接跳到第 8 秒
    const all = j.events.map(([id, n, c, s, day, lat, lon], i) => ({ id, n, c, s, day, lat, lon, i })), byId = new Map(all.map(e => [e.id, e])); let a = dayNo(w.last), b = a, pins = [], tour = null, picked = null, set = [], cries = [];
    const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x)), west = lon => (190 - lon + 360) % 360; // 从日界线往西数，和天亮的顺序一样
    const g = m.globe(cv, { events: all, day: b, still, onframe: () => { pin(); }, onready: () => { planet.classList.add('in-live'); }, onfail: () => { planet.classList.remove('in-live'); planet.classList.add('in-flat'); } });
    const flat = () => { svg.innerHTML = m.dots(all, a, b); }; if (!g) planet.classList.add('in-flat');
    const today = () => all.filter(e => e.day >= a && e.day <= b), look = (e, k = 1.7) => { if (!g) return; g.look(e.lat * .62 - (slim.matches ? 12 : 0), e.lon + (slim.matches ? 0 : 10), k); // 窄屏时卡片盖着球的下半边，把要看的点抬到上半边
      if (still) g.snap(); };

    // 引爆的先后：自东向西，相邻两起至少隔 0.36 秒，按周看炸满 40 起时隔 0.5 秒，免得挤在一起闪。一次最多炸 40 起，再多的直接是余烬
    const plan = () => {
      const list = today(), top = [...list].sort((x, y) => x.s - y.s || x.i - y.i).slice(0, 40); if (still) return top.map((e, k) => [e.i, -[1.25, .7 + k % 5 * .5, .8 + k % 7 * .35, 1 + k % 4 * .3][e.s], k < 4]);
      const gap = top.length > 37 ? .5 : clampN(11 / Math.max(1, top.length), .36, .6); let at = .5; return top.sort((x, y) => west(x.lon) - west(y.lon)).map(e => { at += e.s ? 0 : .7; const o = [e.i, at, e.s < 3]; at += gap + [1.1, .12, 0, 0][e.s]; return o; });
    };
    
    // 国家标签：点一下转过去，卡片改成只翻这个国家的
    const label = () => {
      pins = [...Map.groupBy(today(), e => e.c)].sort((x, y) => y[1].length - x[1].length).map(([c, l]) => { const el = document.createElement('button'); el.type = 'button'; el.append(w.country[c], Object.assign(document.createElement('b'), { textContent: l.length })); el.setAttribute('aria-label', `${w.country[c]}${t('，', ', ')}${attacks(l.length, zh)}`); const v = [0, 1, 2].map(k => l.reduce((n, e) => n + m.dir(e.lat, e.lon)[k], 0)), far = Math.hypot(...v), at = v.map(x => x / far), [lat, lon] = l.length > 1 ? j.at[c] : [l[0].lat, l[0].lon], go = () => { stop(); look({ lat, lon }); }; el.addEventListener('focus', () => { if (el.matches(':focus-visible')) go(); }); el.addEventListener('click', () => { go(); const s = l.toSorted((x, y) => x.s - y.s); flip(s[0], s, w.country[c]); }); return { c, el, l, p: at, w: 0 }; });
      tags.replaceChildren(...pins.map(p => p.el)); for (const p of pins) { p.w = p.el.offsetWidth; p.on = null; }
    };
    // 炸开时旁边冒出来的机构名，每一轮重新排
    const shout = () => {
      for (const c of cries) c.el.remove(); cries = (still || !g ? [] : tour?.list ?? []).filter(([i]) => all[i].s < 2).map(([i, at]) => { const el = document.createElement('span'); el.className = 'in-cry'; el.setAttribute('aria-hidden', 'true'); el.textContent = all[i].n; return { el, e: all[i], at: tour.t0 + at }; });
      tags.append(...cries.map(c => c.el)); for (const c of cries) { c.w = c.el.offsetWidth; c.on = null; }
    };
    // 标签不压文字和卡片：它们的位置变了才重新量
    let boxes = []; const fence = () => { const o = planet.getBoundingClientRect(); boxes = ['.in-mast', '.in-when', '.in-big', '.in-lead', '.in-stats', '.in-where', '.in-card', '.in-ctl'].map(q => $(q, hero).getBoundingClientRect()).filter(r => r.width).map(r => ({ l: r.left - o.left - 10, r: r.right - o.left + 10, t: r.top - o.top - 6, b: r.bottom - o.top + 6 })); pin(); }; { const ro = new ResizeObserver(fence); ro.observe(cardEl); ro.observe($('.in-front')); }
    const pin = () => {
      if (!g || !pins.length && !cries.length) return; const { W, H } = g.view, put = [], most = slim.matches ? 5 : 11, floor = slim.matches ? H - 60 : H - 150;
      const free = b => b.l > 6 && b.r < W - 6 && b.t > 8 && b.b < floor && !boxes.some(o => b.l < o.r && b.r > o.l && b.t < o.b && b.b > o.t) && !put.some(o => b.l < o.r + 6 && b.r > o.l - 6 && b.t < o.b && b.b > o.t);
      const at = (p, ok, spots) => { const got = ok && spots.map(([x, y]) => ({ l: x, r: x + p.w, t: y - 11, b: y + 11 })).map((b, i) => ({ b, i })).sort((u, v) => (v.i === p.side) - (u.i === p.side)).find(o => free(o.b)); ok = !!got; if (ok) { put.push(got.b); p.side = got.i; p.el.style.transform = `translate(${got.b.l.toFixed(1)}px,${got.b.t.toFixed(1)}px)`; } if (p.on !== ok) { p.on = ok; p.el.classList.toggle('in-seen', ok); } };
      for (const c of cries) { const s = g.project(c.e.p), age = g.T - c.at; at(c, age > .12 && age < 2.4 && s.face > .12 && !slim.matches && put.length < 3, [[s.x + 16, s.y - 20], [s.x - c.w - 16, s.y - 20]]); }
      for (const p of pins) { const s = g.project(p.p); at(p, s.face > .2 && put.length < most && p.l.some(e => e.due || !(e.t0 > g.T)), [[s.x - p.w / 2, s.y + 26], [s.x + 20, s.y], [s.x - p.w - 20, s.y], [s.x - p.w / 2, s.y - 26]]); }
    };

    // 卡片：先写手头有的，信源跟着台账数据一起到
    const paintCard = async e => {
      picked = e; cardEl.hidden = false; const at = set.list.indexOf(e), more = set.list.length > 1 ? `<div class="in-turn"><button type="button" data-turn="-1" aria-label="${t('上一起', 'Previous')}">${ARROW}</button><span>${set.name ? `${esc(set.name)} ` : ''}${at + 1} / ${set.list.length}</span><button type="button" data-turn="1" aria-label="${t('下一起', 'Next')}">${ARROW}</button></div>` : '';
      g?.mark(e.i); const full = data?.find(x => x.id === e.id); if (!full && cardEl.dataset.id !== e.id) { const [title] = $$('.in-title b', cardEl); if (title) title.textContent = e.n; $('.in-shown', cardEl)?.classList.add('in-wait'); }
      const had = document.activeElement?.closest?.('.in-turn') ? document.activeElement.dataset.turn : 0;
      try { const x = full ?? (await load()).find(x => x.id === e.id); if (picked !== e) return; cardEl.innerHTML = card(x, w) + more; } catch { if (picked === e) cardEl.innerHTML = `<p class="in-title"><b>${esc(e.n)}</b></p><p class="in-go"><a href="?e=${esc(e.id)}#ledger">${t('看完整记录', 'Full entry')}</a></p>${more}`; }
      cardEl.dataset.id = e.id; if (had) $(`[data-turn="${had}"]`, cardEl)?.focus({ preventScroll: true });
    };
    const flip = (e, list, name = '') => { set = { list, name }; paintCard(e); };
    cardEl.addEventListener('click', e => { const b = e.target.closest('[data-turn]'); if (!b) return; stop(); const l = set.list, x = l[(l.indexOf(picked) + +b.dataset.turn + l.length) % l.length]; look(x); paintCard(x); });
    const stop = () => { tour = null; mine = true; calm = Infinity; if (g) { next = g.T + REST; g.spin(0); } }, worst = () => today().sort((x, y) => x.s - y.s || LV.indexOf(x.s) - LV.indexOf(y.s) || x.id.localeCompare(y.id));

    // 一轮：当天的从东往西炸完，镜头跟着走，停在最重的那一起；过几秒球慢慢转，再歇一会儿来下一轮。人碰过地球以后，镜头和卡片听人的，只接着炸。时间都按画面里的钟走，停住、切走、滚出画面时一起停
    const LINGER = 5, REST = 20; let settle = 0, calm = Infinity, next = Infinity, mine = false;
    const blast = () => {
      const p = plan(); g.show(b, p, b - a + 1); if (!p.length || still) { tour = null; calm = next = Infinity; return; }
      calm = g.T + p.at(-1)[1] + 2.6 + LINGER; next = calm + REST; if (mine) { calm = Infinity; return; }
      tour = { list: p, t0: g.T, end: calm - LINGER, home: worst()[0] }; g.spin(0); g.mark(-1); shout();
    };
    const begin = () => {
      const l = worst(); mine = false; cardEl.hidden = !l.length; if (!l.length) picked = null; if (!g) { flat(); label(); if (l.length) flip(l[0], l); return; }
      blast(); label(); shout(); if (l.length) { flip(l[0], l); g.mark(-1); if (still) look(l[0]); } pin();
    };
    if (g) g.step = T => {
      if (grab) { next = Math.max(next, T + REST); return; } if (T > next) return blast();
      if (!tour) { if (T > calm) { calm = Infinity; g.free(); g.spin(2.5); } return; }
      if (T > tour.end) { const h = tour.home; tour = null; look(h, 1.2); g.mark(h.i); return; } const e = tour.list.filter(([, at]) => tour.t0 + at < T + .9).at(-1); const x = all[(e ?? tour.list[0])[0]]; g.look((slim.matches ? -9 : 8) + x.lat * .3, x.lon + (slim.matches ? 0 : 8), 1.15);
    };

    // 拖动、点选、悬停
    const near = (x, y, max) => { if (!g) return null; const r = cv.getBoundingClientRect(); let best = null, far = max; for (const e of all) { if (e.day > b || e.t0 > g.T && !e.due) continue; const s = g.project(e.p); if (s.face < .06) continue; const d = Math.hypot(s.x + r.left - x, s.y + r.top - y) - (e.day >= a ? 6 : 0) - [6, 3, 1, 0][e.s]; if (d < far) { far = d; best = e; } } return best; };
    const country = e => all.filter(x => x.c === e.c && x.day <= b).sort((x, y) => y.day - x.day || x.s - y.s), touch = e => { stop(); look(e); flip(e, e.day >= a ? worst() : country(e), e.day >= a ? '' : w.country[e.c]); };
    svg.addEventListener('click', e => { const x = byId.get(e.target.closest('[data-dot]')?.dataset.dot); if (x && !e.metaKey && !e.ctrlKey) { e.preventDefault(); touch(x); } });
    let grab = null; planet.tabIndex = g ? 0 : -1;
    planet.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button') || !g) return; grab = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false }; });
    addEventListener('pointermove', e => {
      if (!grab) { if (g && e.pointerType === 'mouse' && planet.contains(e.target) && !e.target.closest('button')) { const x = near(e.clientX, e.clientY, 12); planet.classList.toggle('in-point', !!x); if (x) { planet.dataset.tip = [x.n, `${(d => (same(d) ? md : ymd)(d, zh))(new Date(x.day * 864e5).toISOString().slice(0, 10))}${t('，', ', ')}${w.country[x.c]}${t('，', ', ')}${w.severity[LV[x.s]]}`].join('\n'); hint(planet, e.clientX, e.clientY); } else if (planet.dataset.tip) { delete planet.dataset.tip; hide(); } } return; }
      if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 6) return; if (!grab.moved) { grab.moved = true; stop(); g.hold(true); planet.classList.add('in-grab'); }
      const k = 57.3 / (g.view.W > 860 ? Math.min(g.view.H * .56, g.view.W * .4) : g.view.W * .56), dx = (e.clientX - grab.x) * k, dy = (e.clientY - grab.y) * k, dt = Math.max(8, performance.now() - grab.t) / 1000; g.at.lon -= dx; g.at.lat = clampN(g.at.lat + (e.pointerType === 'mouse' ? dy : 0), -55, 65); g.vel.lon = g.vel.lon * .6 - dx / dt * .4; g.vel.lat = 0; Object.assign(grab, { x: e.clientX, y: e.clientY, t: performance.now() }); if (still) { g.draw(); pin(); } else g.wake();
    });
    const drop = e => { if (!grab) return; const o = grab; grab = null; planet.classList.remove('in-grab'); if (o.moved) { if (performance.now() - o.t > 90) g.vel.lon = 0; g.free(); g.spin(0); g.hold(false); return; } if (e.type === 'pointerup') { const x = near(e.clientX, e.clientY, e.pointerType === 'mouse' ? 18 : 28); if (x) touch(x); } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    planet.addEventListener('keydown', e => { if (e.target !== planet || !g) return; const d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (d) { e.preventDefault(); stop(); g.look(clampN(g.at.lat + d[1], -50, 60), g.at.lon + d[0], 3); if (still) g.snap(); else g.wake(); } else if (e.key === 'Enter') { e.preventDefault(); const r = cv.getBoundingClientRect(), v = g.view, c = m.camera(v.W, v.H).C, x = near(r.left + v.W / 2 + c[0] * v.H, r.top + v.H / 2 - c[1] * v.H, 600); if (x) touch(x); } });
    planet.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });

    earth = {
      day(x, y) { a = dayNo(x); b = dayNo(y); clearTimeout(settle); g?.show(b, [], b - a + 1); tour = null; calm = next = Infinity; cardEl.hidden = false; settle = setTimeout(begin, 260); }, // 拖着走的时候先换余烬，停下来再引爆
      freeze(v) { g?.freeze(v); },
    };
    if (g) { g.look(...m.REST); if (!still) g.snap(); } begin(); if (seek && g) { g.jump(seek); g.freeze(true); planet.classList.add('in-live'); pin(); } if (g) { g.run(); if (still) pin(); }
  };
  sphere().catch(e => { console.error(e); planet.classList.add('in-flat'); });

  // 历年大事件：点最近的一个方格，或用方向键按时间走。下面按国家或行业筛的时候，同类的亮着，别的暗下去，翻也只在亮着的里面翻
  const map = $('.in-map'), dots = $$('.in-dot', map).sort((a, b) => a.dataset.k - b.dataset.k), read = $('.in-read'), step = $('.in-step'), alike = $('.in-same'); let at = dots.findIndex(d => d.classList.contains('in-on')), pool = dots.map((_, i) => i), lit = '|';
  const mark = () => { const k = pool.indexOf(at) + 1; $('span', step).textContent = `${k} / ${pool.length}`; map.setAttribute('aria-valuemax', pool.length); map.setAttribute('aria-valuenow', k); }, walk = k => go(pool[clamp(k, pool.length - 1)]), here = () => pool.indexOf(at);
  const go = async i => { if (i === at) return mark(); dots[at].classList.remove('in-on'); at = i; const d = dots[i]; d.classList.add('in-on'); mark(); map.setAttribute('aria-valuetext', d.dataset.name.replaceAll('\n', t('，', ', '))); try { const e = (await load()).find(x => x.id === d.dataset.id); if (i === at) read.innerHTML = brief(e, w, 'h4', true); } catch {} };
  const light = ({ c = '', i = '' }) => {
    const got = c || i ? dots.flatMap((d, k) => (!c || d.dataset.c === c) && (!i || d.dataset.i === i) ? [k] : []) : [], n = got.length; if (lit === `${c}|${i}`) return n; lit = `${c}|${i}`; pool = n ? got : dots.map((_, k) => k);
    const on = new Set(got.map(k => dots[k].dataset.id)); map.classList.toggle('in-some', n > 0); dots.forEach(d => d.classList.toggle('in-lit', on.has(d.dataset.id))); $$('.in-names span', map).forEach(x => x.classList.toggle('in-lit', on.has(x.dataset.of)));
    const up = k => parseFloat(dots[k].style.getPropertyValue('--y')) || 9; if (pool.includes(at)) mark(); else go(got.toSorted((x, y) => up(x) - up(y) || y - x)[0]); alike.hidden = !n; if (n) $('span', alike).textContent = `${[c && w.country[c], i && w.industry[i]].filter(Boolean).join(t('，', ', '))}${t(`，${n} 起亮着`, `: ${n} lit`)}`; return n;
  };
  const near = (e, max) => { let best = -1, far = max; pool.forEach(i => { const d = dots[i], b = d.getBoundingClientRect(), k = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY); if (k < far) { far = k; best = i; } }); return best; };
  const peek = d => { d.dataset.tip = d.dataset.name; over(d); delete d.dataset.tip; };
  map.addEventListener('pointermove', e => { const i = e.pointerType === 'mouse' ? near(e, 28) : -1; if (i < 0) hide(); else peek(dots[i]); }); map.addEventListener('pointerleave', hide);
  map.addEventListener('click', e => { const i = near(e, 60); if (i >= 0) go(i); });
  map.addEventListener('keydown', e => { const k = here(), to = { ArrowRight: k + 1, ArrowUp: k + 1, ArrowLeft: k - 1, ArrowDown: k - 1, Home: 0, End: pool.length - 1 }[e.key]; if (to != null) { e.preventDefault(); walk(to); peek(dots[at]); } else if (e.key === 'Enter') $('[data-open]', read).click(); });
  step.hidden = false; step.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) walk(here() + +b.dataset.step); });

  // 台账
  const form = $('.in-filter'), pager = $('.in-pager'), win = $('.in-win'), SIZE = 20, PAIR = /^\d{4}-\d\d-\d\d~\d{4}-\d\d-\d\d$/;
  let page = 0, target = '';
  const state = () => Object.fromEntries([...new FormData(form)].filter(([, v]) => v).map(([k, v]) => [k, v.trim()]));
  const since = d => d === 'y' ? w.last.slice(0, 4) : new Date(Date.parse(w.last) - (d - 1) * 864e5).toISOString().slice(0, 10); // 和首屏的统计区间一致，都截止到昨天
  const put = (k, v) => { const x = form.elements[k]; if (k === 'd' && PAIR.test(v)) { $('[data-extra]', x)?.remove(); const o = new Option(span(...v.split('~'), zh), v); o.dataset.extra = ''; x.append(o); } x.value = v; if (x.tagName === 'SELECT' && x.selectedIndex < 0) x.value = ''; };
  const draw = keep => {
    const f = state(), q = (f.q ?? '').toLowerCase().split(/\s+/).filter(Boolean), [a, b] = !f.d ? ['', '9999'] : PAIR.test(f.d) ? f.d.split('~') : [since(f.d), w.last];
    let got = data.filter(e => (!f.c || e.c === f.c) && (!f.i || e.i === f.i) && (!f.s || e.s === f.s) && (!f.t || e.t === f.t) && e.d[1] >= a && e.d[1] <= b && q.every(x => e.k.includes(x)));
    if (f.o === 'a') got = got.toSorted((x, y) => (y.a?.[1] === 'people' ? y.a[0] : 0) - (x.a?.[1] === 'people' ? x.a[0] : 0));
    if (target) { const i = got.findIndex(e => e.id === target); if (i >= 0) page = Math.floor(i / SIZE); }
    const pages = Math.max(1, Math.ceil(got.length / SIZE)); page = Math.min(page, pages - 1);
    // 页面里已有的前 20 条就是第一页，滚到时不重画，免得打断正在看的人
    if (!keep || Object.keys(f).length) list.innerHTML = rows(got, w, { from: page * SIZE, to: page * SIZE + SIZE, open: target, byDay: f.o !== 'a' }) || `<p class="in-none">${t('没有符合条件的事件。', 'No incidents match.')}</p>`;
    const off = got.filter(e => e.r).length, claims = got.filter(e => e.st === 'claimed' && !e.r).length, sum = got.length - claims - off;
    count.textContent = t(`${num(sum, 'zh')} 起${claims ? `，另有 ${claims} 起仅攻击者声称，没算进去` : ''}${off ? `，${off} 起已撤回` : ''}`, `${num(sum, 'en')} incident${sum === 1 ? '' : 's'}${claims ? `, plus ${claims} attacker-only claim${claims === 1 ? '' : 's'}, not counted` : ''}${off ? `, ${off} retracted` : ''}`);
    pager.hidden = pages < 2; $('span', pager).textContent = `${page + 1} / ${pages}`; $('[data-go="-1"]', pager).disabled = !page; $('[data-go="1"]', pager).disabled = page === pages - 1;
    $('[type=reset]', form).hidden = !Object.keys(f).length; light(f); { const b = $('[data-down]', alike); b.hidden = !got.length; const half = f.d === '182', k = got.length; b.textContent = t(`看下面${half ? '近半年的' : ''} ${k} 条记录`, `See the ${k} ${k === 1 ? 'entry' : 'entries'} ${half ? 'from the past six months' : 'below'}`); }
    $$('.in-grid button').forEach(x => x.classList.toggle('in-on', !!(f.c || f.i) && f.d === '182' && (x.dataset.c ?? '') === (f.c ?? '') && (x.dataset.i ?? '') === (f.i ?? '')));
    const u = new URL(location); u.search = new URLSearchParams({ ...f, ...(target ? { e: target } : {}) }); history.replaceState(history.state, '', u);
  };
  const update = async keep => { try { await load(); draw(keep); } catch {} };
  const wipe = () => { for (const x of form.elements) if (x.name) x.value = ''; }; // 不用 form.reset()：它会触发清除按钮的处理，把刚打开的那条又关上
  const filter = (f, to = win) => { wipe(); for (const [k, v] of Object.entries(f)) put(k, v); target = ''; page = 0; update(); to.scrollIntoView(); };
  const loaded = async () => { if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', () => setTimeout(r), { once: true })); await document.fonts.ready; }; // 从链接进来时，等浏览器自己跳完 #ledger、字体也到了再定位
  // 定位以后再盯一会儿：Safari 有时这时候才去跳 #ledger，会把位置抢走。人一动手就不管了
  const land = (el, block) => { const from = performance.now(), hands = ['wheel', 'touchstart', 'pointerdown', 'keydown'], quit = () => { cancelAnimationFrame(id); hands.forEach(k => removeEventListener(k, quit, true)); html.style.scrollBehavior = ''; }; let id; hands.forEach(k => addEventListener(k, quit, { capture: true, passive: true })); const go = () => { if (el.isConnected) el.scrollIntoView({ block, behavior: 'instant' }); if (el.isConnected && performance.now() - from < 1500) id = requestAnimationFrame(go); else quit(); }; go(); };
  const open = async (id, first) => { wipe(); target = id; page = 0; await update(); if (first) await loaded(); const el = document.getElementById(`e-${id}`); if (el) { const block = el.offsetHeight > innerHeight * .8 ? 'start' : 'center'; if (first) land(el, block); else el.scrollIntoView({ block }); $('summary', el).focus({ preventScroll: true }); } else html.style.scrollBehavior = ''; };
  form.hidden = false; $('[type=reset]', form).hidden = true;
  alike.addEventListener('click', e => { if (e.target.closest('[data-down]')) win.scrollIntoView(); else if (e.target.closest('[data-all]')) { wipe(); target = ''; page = 0; update(); map.focus({ preventScroll: true }); } });
  let wait; form.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => { target = ''; page = 0; update(); }, 120); });
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(() => { target = ''; page = 0; update(); }));
  pager.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; target = ''; page += +g.dataset.go; draw(); win.scrollIntoView(); });
  document.addEventListener('click', e => { const a = e.target.closest('[data-open]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(a.dataset.open); } });

  // 地区和行业：整张表只占一个 Tab 位，方向键在格子之间走
  const grid = $('.in-grid'), cells = $$('button', grid);
  cells.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
  const hop = (b, dx, dy) => { const tr = b.closest('tr'), all = [...grid.rows], y = all.indexOf(tr), x = b.parentElement.cellIndex; for (let i = x + dx, j = y + dy; j >= 0 && j < all.length && i >= 0 && i < tr.cells.length; i += dx, j += dy) { const to = $('button', all[j].cells[i]); if (to) return to; } };
  grid.addEventListener('keydown', e => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key], b = e.target.closest('button'); if (!d || !b) return; e.preventDefault(); const to = hop(b, ...d); if (to) { b.tabIndex = -1; to.tabIndex = 0; to.focus(); } });
  grid.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { c, i } = b.dataset, f = { ...(c ? { c } : {}), ...(i ? { i } : {}) }; filter({ ...f, d: '182' }, light(f) ? $('.in-bigs') : win); }); // 有同类的大事件就先停在大事件图，没有就直接到记录

  document.addEventListener('click', e => { const a = e.target.closest('[data-filter]'); if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); filter({ c: a.dataset.filter }); } });
  const p = new URLSearchParams(location.search), html = document.documentElement; if ([...p.keys()].some(k => 'eqcistdo'.includes(k))) html.style.scrollBehavior = 'auto'; // 带着条件进来的，不要一路滑过去
  for (const k of ['q', 'c', 'i', 's', 't', 'd', 'o']) if (p.get(k)) put(k, p.get(k));
  if (p.get('e')) open(p.get('e'), true); else if ([...p.keys()].some(k => 'qcistdo'.includes(k))) update().then(loaded).then(() => { if (!scrollY || location.hash === '#ledger' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') land(win, 'start'); else html.style.scrollBehavior = ''; }); // 带着条件从链接进来的，直接落到记录上
  else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); update(true); } }, { rootMargin: '600px' }).observe(list);
}
