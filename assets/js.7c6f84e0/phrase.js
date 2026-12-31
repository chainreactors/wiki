// 日文在哪儿可以换行。构建时整页过一遍（src/lang.mjs），攻击观察页上临时画出来的卡片、名单和记录在浏览器里用同一套
// 日文断行：只在文节之间断，“脆弱性を｜見つける”。分词器会把助词单独切开，所以平假名都跟着前面的词走；
// 很长的一串名词（セキュリティ検証｜プラットフォーム）在词与词之间再给断点，不然窄屏放不下
const ja = globalThis.Intl?.Segmenter && new Intl.Segmenter('ja', { granularity: 'word' }), HIRA = /[\u3041-\u309f]$/, HEAD = /^[\u4e00-\u9fff々\u30a1-\u30faA-Za-z0-9「『（“(]/, END = /[、。，．！？!?」』）”)\]:：・]$/, OPEN = /[「『（“(]$/;
// 片假名长词分词器常切错，常用的列在这里：整串都由这些词拼成时按这里切
const KATA = 'アーキテクチャ|アカウント|アプリケーション|インターネット|インテリジェンス|エージェント|エクスプロイト|エンジニアリング|エンジニア|エンジン|オープンソース|オフェンシブ|オプション|ガーディアン|ガードレール|コミュニティ|コンポーネント|サイバー|サイエンス|コンピューター|サブスクリプション|スウォーム|スケジューリング|スター|ストック|セキュリティ|チーム|チャレンジ|ツール|テスター|テスト|ネイティブ|ネットワーク|バージョン|プラットフォーム|フレームワーク|プログラム|プロジェクト|フィンガープリント|ブルートフォース|ベータ|ペネトレーション|ポスト|マッピング|マルチ|モデル|ユーザー|ラストワンマイル|リリース|ルーティング|レイテンシ|レッド|ロジック'.split('|').sort((x, y) => y.length - x.length).join('|'), WHOLE = new RegExp(`^(?:${KATA})+$`), EACH = new RegExp(KATA, 'g');
const tokens = s => { const out = []; for (const w of s.split(/(?<=：)/).flatMap(x => [...ja.segment(x)].map(y => y.segment))) { const k = /^[\u30a1-\u30fa\u30fc]+$/.test(w); if (k && out.at(-1)?.kata) out.at(-1).list.push(w); else out.push({ kata: k, list: [w] }); } return out.flatMap(({ kata, list }) => { const all = list.join(''); return kata && WHOLE.test(all) ? all.match(EACH) : list; }); };
const VERB = /^[\u4e00-\u9fff][いきぎしじちにびみりえけげせてでねべめれ]$/, LONG = 9; // 取り｜戻す、掘り｜下げる 这样的复合动词不拆
const split = g => { // 名词串太长就从中间的词缝切开，切到放得下为止
  const all = g.join(''); if (all.length <= LONG) return [all];
  const cut = g.slice(1).map((_, i) => i + 1).filter(i => { const x = g.slice(0, i).join(''), y = g.slice(i).join(''); if (/\d[年月]$/.test(x) && /^\d/.test(y)) return false; return x.length > 1 && y.length > 2 && !/^[A-Za-z0-9]{1,3}$/.test(x) && !/^[\u3041-\u309f、。）」]/.test(y) && !(/[A-Za-z0-9.,・ー-]$/.test(g[i - 1]) && /^[A-Za-z0-9.,・ー-]/.test(g[i])) && !OPEN.test(x) && g[i].length > 1 || (x.length > 2 && /^[A-Za-z]/.test(y) && /[\u3041-\u9fff]$/.test(x)); }).map(i => [Math.abs(g.slice(0, i).join('').length - all.length / 2), i]).sort((x, y) => x[0] - y[0])[0];
  return cut ? [...split(g.slice(0, cut[1])), ...split(g.slice(cut[1]))] : [all];
};
export const phrases = s => {
  if (!ja) return [s]; // 太旧的浏览器没有分词器，就不加断点
  const out = []; let now = [];
  for (const w of tokens(s)) {
    const all = now.join(''), last = now.at(-1);
    const glue = OPEN.test(all) || /^[\p{P}\s]/u.test(w.replace(/^[「『（“(]/, 'x')) || /^[ごお]$/.test(last) || (VERB.test(all.slice(-2)) && /^(?![約計全各同他]$)[\u4e00-\u9fff](?:[\u3041-\u309f]|$)/.test(w)) || (/[」』）”)\]]$/.test(all) && /^(?:[\u3041-\u309f]|以上|以下|型)/.test(w));
    if (now.length && !glue && (END.test(all) || /\s$/.test(all) || (HIRA.test(all) && (/^[「『（“(]/.test(w) || /^[ごお]$/.test(w) || (HEAD.test(w) && !/^(?!なぜ|まず)[\u3041-\u309f]{1,2}$/.test(all)))))) { out.push(now); now = []; }
    now.push(w);
  }
  if (now.length) out.push(now);
  return out.flatMap(g => { const k = g.findIndex(w => /^[\u3041-\u309f、。]/.test(w)); if (k < 0) return split(g); const head = split(g.slice(0, k)); head[head.length - 1] += g.slice(k).join(''); return head; });
};
// 给整段 HTML 的正文加断点。文案里自己写了 <wbr> 的那一句听文案的；不碰标签、属性、脚本和标了别的语言的片段。CSS 里日文页整体是 keep-all
const SOLO = /^(?:area|br|col|hr|img|input|link|meta|source|wbr)$/, SKIP = /^(?:script|style|svg|select|textarea|pre|code|title)$/;
// 这些元素多半是 flex：<wbr> 直接放进去会把一句话拆成几块，所以整句先包一层 <j-t>
const FLEX = /^(?:a|button|dt|li|summary)$/, FLEXED = / class="[^"]*\b(?:cy-note|m-h|cg-chip|cg-m-end|reel-play)\b/;
export const breakJa = html => {
  const stack = []; let off = 0;
  return html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+/g, (m, _, close, tag, attr, at) => {
    if (tag) {
      if (close) { const k = stack.findLastIndex(x => x[0] === tag); if (k >= 0) for (const [, skip] of stack.splice(k)) off -= skip; }
      else if (!SOLO.test(tag) && !attr.endsWith('/')) { const other = / lang="(?!ja)/.test(attr) || SKIP.test(tag) ? 1 : 0; stack.push([tag, other, FLEX.test(tag) || FLEXED.test(attr)]); off += other; }
      return m;
    }
    if (off || m[0] === '<' || (!/。./.test(m) && (html.startsWith('<wbr>', at + m.length) || html.slice(at - 5, at) === '<wbr>')) || !/[\u3041-\u30fa\u4e00-\u9fff]/.test(m)) return m;
    const s = m.split(/(&#?\w+;)/).map((x, i) => (i % 2 ? x : phrases(x).join('<wbr>'))).join('');
    return stack.at(-1)?.[2] && s !== m ? `<j-t>${s}</j-t>` : s;
  }).replace(/<wbr>(?=<wbr>|\s|$)|(?<=\s)<wbr>/g, '');
};
