// Bilingual layer. The HTML ships in Chinese; English lives here keyed by `data-i18n`.
// <html lang> is the single source of truth: the inline head script (and site.js via the hidden
// [data-gd-locale] buttons) set it, and this module re-renders whenever it changes.

const EN = {
  'nav.os': 'Open Source',
  'rail.0': 'Program', 'rail.1': 'Threats', 'rail.2': 'Origin', 'rail.3': 'Support', 'rail.4': 'Apply',

  'hero.eyebrow': 'CHAINREACTORS · OPEN SOURCE GUARDIAN PROGRAM',
  'hero.title': 'Open Source <em>Guardian</em> Program',
  'hero.sub': 'ChainReactors: free <em>AI security protection</em> for open-source infrastructure',
  'hero.lead': 'Recently, ChainReactors has observed multiple open-source communities and developer infrastructure platforms worldwide coming under malicious AI-driven attacks, forcing maintainers to pour massive effort into security response—or even shut down—leaving critical infrastructure under severe strain.',
  'hero.cta': 'Apply to Join',
  'hero.cyber': 'Explore CYBER',
  'hero.os': 'Open Source',
  'perk.k1': 'Value', 'perk.v1': '<b>$4,500</b><small>/ month</small>', 'perk.c1': 'Free CYBER platform credits',
  'perk.k2': 'Free for', 'perk.v2': '<b>3</b><small>months</small>', 'perk.c2': 'Complimentary service period',
  'perk.k3': 'Included', 'perk.v3': 'Expert Security Team', 'perk.c3': 'Remediation plans and hands-on fixes',
  'perk.k4': 'To apply', 'perk.v4': 'Zero Red Tape', 'perk.c4': 'Open to any project serving open source',

  'risk.eyebrow': 'THREAT LANDSCAPE',
  'risk.title': 'Open-source infrastructure is under <em>serious strain</em>',
  'risk.lead': 'Open-source communities and developer platforms worldwide have recently been hit by a string of serious security incidents. Maintainers have been pulled into incident response and damage control, and the infrastructure itself is buckling under the load.',
  'risk.manifesto': 'When any piece of open-source infrastructure falls, the whole community pays a price that is <em>hard to undo</em>.',

  'origin.eyebrow': 'ORIGIN',
  'origin.title': 'Born of open source. <em>Giving back.</em>',
  'origin.body': 'We are a team that grew out of the ChainReactors open-source community. Our technology, our products and our engineering culture all owe a great deal to the open-source ecosystem, and that is why we feel responsible for helping make its infrastructure more resilient.',
  'origin.t1': 'Apr <span class="num">2026</span>',
  'origin.p1': 'ChainReactors open-sources <strong class="red">Cairn</strong>, a general-purpose multi-agent collaboration framework',
  'origin.t2': 'Community <span class="note">Independent 3rd-party projects</span>',
  'origin.p2': 'Since then, the community has produced several Cairn-like open-source security frameworks, including <strong>Artex</strong>, <strong>VulnFlow IoT</strong> and <strong>WorkerAnt</strong>.',
  'origin.belief': 'ChainReactors is committed to giving defenders more advanced automated security testing, so open-source projects can <em>find and fix problems before they turn into incidents</em>.',

  'plan.eyebrow': 'SUPPORT PLAN',
  'plan.title': 'The Guardian Program: <em>free support</em>',
  'plan.lead': 'That is why we are launching the Open Source Guardian Program, offering free AI-driven security testing and expert security consulting to infrastructure projects that serve the open-source community:',
  'offer.h1': 'Free credits',
  'offer.p1': '<strong class="red"><span class="num">$4,500</span> / month</strong> in agent-cluster token credits on the <strong>CYBER</strong> platform',
  'offer.h2': 'Included service',
  'offer.p2': 'A <strong>dedicated security team</strong> designs a tailored remediation plan and stays with you through every fix and verification',
  'offer.h3': 'Duration',
  'offer.p3': '<strong class="fig red big"><b>3</b><small>months</small></strong>',
  'offer.h4': 'Who can apply',
  'offer.p4': '<strong>Open-source projects and the teams who build and maintain them</strong>',
  'plan.pledge': 'No complicated process: if your project serves the open-source community, you can apply. We want stronger, more reliable products to take the worry off maintainers’ shoulders, so they can <em>focus on the work that truly matters</em>.',

  'apply.eyebrow': 'APPLY',
  'apply.title': 'Join the <em>Guardian Program</em>',
  'step.1': 'Submit your project', 'step.2': 'Our team gets in touch', 'step.3': 'Credits and remediation support go live',
  'ch.k1': 'Option 1', 'ch.h1': 'Apply via online form',
  'ch.desc1': 'No QR scanning or sign-in required. Open the form directly to submit your project details and security needs.',
  'ch.cta1': 'Open application form',
  'ch.li1': 'Works directly in desktop and mobile browsers without sign-in',
  'ch.li2': 'Covers project name, repo URL, contact details and requested services',
  'ch.li3': 'Our security team follows up promptly to activate credits and support',
  'ch.note1': 'Opens the Lark application form in a new tab.',
  'ch.k2': 'Option 2', 'ch.h2': 'Email us, or draft your application here',
  'mail.copy': 'Copy email',
  'f.name': 'Project name', 'f.url': 'Repository / website URL', 'f.desc': 'Project summary & infrastructure role', 'f.contact': 'Contact name & details',
  'f.send': 'Compose email', 'f.copy': 'Copy application text',
  'f.privacy': 'Everything stays in your browser. Nothing is uploaded.',

  'foot.desc': 'Focused on AI and security research. Grounded in real-world practice, we build open-source tools, agents and security products.',
  'foot.explore': 'Explore', 'foot.os': 'Open Source', 'foot.products': 'Products',
  'foot.contact': 'Contact', 'foot.join': 'Join Us',
  'foot.joindesc': 'Internships and full-time roles are always open. Come build interesting things with us.',
  'foot.roles': 'View open roles ↗',
  'foot.copy': '© 2026 CHAINREACTORS · Hangzhou ChainReactors Technology Co., Ltd.',
  'foot.top': 'Back to top ↑',
};

const EN_ATTR = {
  'a.fallback': 'Site navigation', 'a.rail': 'Sections', 'a.perks': 'Key benefits at a glance',
  'a.steps': 'How to apply', 'a.chips': 'Community projects (independently developed by third parties)',
  'a.formlist': 'Application form details',
  'p.name': 'e.g. your-project', 'p.desc': 'What the project does, who in open source relies on it, how it is deployed and which infrastructure is critical',
  'p.contact': 'Name · email / WeChat',
};

const JA = {
  'nav.os': 'オープンソース',
  'rail.0': 'プログラム', 'rail.1': '脅威動向', 'rail.2': 'OSSの歩み', 'rail.3': '支援内容', 'rail.4': '参加申請',

  'hero.eyebrow': 'OPEN SOURCE GUARDIAN PLAN · <span class="cjk">OSS守護プログラム</span>',
  'hero.title': 'OSS<em>守護</em>プログラム',
  'hero.sub': 'ChainReactors：オープンソース基盤へ<em>AIセキュリティ防護</em>を無償提供',
  'hero.lead': '昨今、世界中の複数のオープンソースコミュニティや開発者インフラが悪意あるAI攻撃に晒されており、多くのメンテナがセキュリティ対応に追われ、深刻な負荷や運営停止のリスクに直面しています。',
  'hero.cta': '守護プログラムに申請する',
  'hero.cyber': 'CYBERを見る',
  'hero.os': 'オープンソース',
  'perk.k1': '提供枠', 'perk.v1': '<b>$4,500</b><small>相当 / 月</small>', 'perk.c1': 'CYBER プラットフォーム無償クレジット',
  'perk.k2': '無償期間', 'perk.v2': '<b>3</b><small>ヶ月</small>', 'perk.c2': '無償提供サイクル',
  'perk.k3': '付帯支援', 'perk.v3': '専門セキュリティチーム', 'perk.c3': '改修プラン策定と修正・再検証伴走',
  'perk.k4': '申請条件', 'perk.v4': '煩雑な手続きゼロ', 'perk.c4': 'OSSコミュニティを支える全プロジェクト対象',

  'risk.eyebrow': 'THREAT LANDSCAPE · <span class="cjk">業界背景</span>',
  'risk.title': 'オープンソース基盤は今、<em>深刻な脅威</em>に晒されている',
  'risk.lead': '近年、世界中のオープンソースコミュニティや開発者プラットフォームで重大なセキュリティインシデントが相次ぎ、メンテナは緊急対応や被害抑止に膨大な労力を割かざるを得なくなっています。',
  'risk.manifesto': 'オープンソースインフラがひとつでも突破されれば、コミュニティ全体に<em>取り返しのつかない損失</em>をもたらす。',

  'origin.eyebrow': 'ORIGIN · <span class="cjk">原点と理念</span>',
  'origin.title': 'オープンソースに生まれ、<em>オープンソースに還す</em>',
  'origin.body': 'ChainReactorsオープンソースコミュニティから育った技術チームとして、私たちの技術・製品・エンジニアリング文化はすべてOSSエコシステムの発展に支えられてきました。だからこそ、OSSコミュニティ基盤のセキュリティ耐性を共に高める責任があると考えています。',
  'origin.t1': '<span class="num">2026</span>年<span class="num">4</span>月',
  'origin.p1': 'ChainReactorsが汎用マルチエージェント協調フレームワーク <strong class="red">Cairn</strong> をオープンソース公開',
  'origin.t2': 'コミュニティエコシステム <span class="note">すべて第三者による独立開発</span>',
  'origin.p2': 'その後コミュニティから <strong>Artex</strong>、<strong>VulnFlow IoT</strong>、<strong>WorkerAnt</strong> をはじめとする複数の Cairn 系OSSセキュリティフレームワークが誕生しました。',
  'origin.belief': 'ChainReactorsは防御側へ最先端の自動セキュリティ検証能力を届け、OSSプロジェクトがインシデントに発展する<em>一歩手前でリスクを発見・解決できる世界</em>を目指します。',

  'plan.eyebrow': 'SUPPORT PLAN · <span class="cjk">無償支援プラン</span>',
  'plan.title': '「OSS守護プログラム」<em>無償支援プラン</em>',
  'plan.lead': 'この理念のもと、私たちは「OSS守護プログラム」を始動し、オープンソースコミュニティを支えるインフラ系プロジェクトへAI自動セキュリティ検証および専門コンサルティングを無償提供いたします。',
  'offer.h1': '無償クレジット',
  'offer.p1': '<strong class="red">月額 <span class="num">$4,500</span> 相当</strong>の <strong>CYBER</strong> エージェントクラスター利用枠',
  'offer.h2': '専門チーム伴走',
  'offer.p2': '<strong>専門セキュリティチーム</strong>が最適な改修プランを策定し、修正完了と再検証まで一貫サポート',
  'offer.h3': '無償提供期間',
  'offer.p3': '<strong class="fig red big"><b>3</b><small>ヶ月</small></strong>',
  'offer.h4': '対象プロジェクト',
  'offer.p4': '<strong>オープンソースプロジェクトおよびその開発・保守チーム</strong>',
  'plan.pledge': '複雑な審査手続きは不要です。オープンソースコミュニティに貢献するプロジェクトであればどなたでも申請いただけます。より強力で信頼できる製品力でメンテナの不安を取り除き、<em>本当に大切な創造に集中できる環境</em>を支えます。',

  'apply.eyebrow': 'APPLY · <span class="cjk">参加申請</span>',
  'apply.title': '<em>OSS守護プログラム</em>に申請する',
  'step.1': 'プロジェクト情報を送信', 'step.2': '担当チームより迅速にご連絡', 'step.3': 'クレジット発行・改修支援開始',
  'ch.k1': '方法 01', 'ch.h1': 'オンラインフォーム申請',
  'ch.desc1': 'QRコードの読み取りやログインは不要です。ボタンから直接フォームを開き、申請を送信できます。',
  'ch.cta1': '申請フォームを開く',
  'ch.li1': 'ログイン不要で、PC・スマートフォンどちらのブラウザからも直接入力可能',
  'ch.li2': 'プロジェクト名、リポジトリURL、連絡先、希望する支援内容を入力',
  'ch.li3': '送信後、担当チームよりクレジット発行と改修支援をご案内します',
  'ch.note1': '新しいタブで Lark 申請フォームが開きます。',
  'ch.k2': '方法 02', 'ch.h2': 'メール直接送信・ローカル申請文作成',
  'mail.copy': 'メールをコピー',
  'f.name': 'プロジェクト名', 'f.url': 'リポジトリ / 公式サイト URL', 'f.desc': 'プロジェクト概要・インフラとしての役割', 'f.contact': 'ご担当者名・連絡先',
  'f.send': 'メールを作成して送信', 'f.copy': '申請テキストをコピー',
  'f.privacy': '入力内容はブラウザ内でのみ整形され、外部サーバーへ送信・保存されることはありません。',

  'foot.desc': 'AIとセキュリティ研究に特化。実戦を起点に、オープンソースツール、自律エージェント、セキュリティ製品を開発しています。',
  'foot.explore': '探索', 'foot.os': 'オープンソース', 'foot.products': '製品一覧',
  'foot.contact': 'お問い合わせ', 'foot.join': '採用情報',
  'foot.joindesc': 'インターン・正社員ともに通年募集中。面白い挑戦を共に形にしましょう。',
  'foot.roles': '募集職種を見る ↗',
  'foot.copy': '© 2026 CHAINREACTORS · 杭州链式反应科技有限公司',
  'foot.top': 'ページ上部へ ↑',
};

const JA_ATTR = {
  'a.fallback': 'サイトナビゲーション', 'a.rail': 'セクション移動', 'a.perks': '主な無償支援内容',
  'a.steps': '申請ステップ', 'a.chips': 'コミュニティプロジェクト（第三者による独立開発）',
  'a.formlist': '申請フォームのご案内',
  'p.name': '例：your-project', 'p.desc': 'プロジェクトの目的、対象OSSユーザー、デプロイ構成、重要なインフラ要素など',
  'p.contact': 'お名前 · メールアドレス / SNS・連絡先',
};

const META = {
  zh: {
    title: '开源守护计划 · Open Source Guardian Program · 链式反应 CHAINREACTORS',
    desc: '链式反应「开源守护计划」：面向开源社区的基础设施类产品，免费提供 AI 自动化安全检测、配置审计与专业安全咨询修复服务。价值 3 万元 / 月的 CYBER 平台额度，赠送 3 个月。',
  },
  en: {
    title: 'Open Source Guardian Program · ChainReactors',
    desc: 'The ChainReactors Open Source Guardian Program gives open-source infrastructure projects free AI-driven security testing, configuration audits and expert remediation support: $4,500/month in CYBER platform credits for 3 months.',
  },
  ja: {
    title: 'OSS守護プログラム · Open Source Guardian Program · ChainReactors',
    desc: 'ChainReactors「OSS守護プログラム」：オープンソースコミュニティを支えるインフラプロジェクト向けに、AI自動セキュリティ検証・構成監査・専門チームによる改修支援を無償提供。月額$4,500相当のCYBER利用枠を3ヶ月間無償付与。',
  },
};

// Strings used by scripts (toasts, mailto, HUD, motion toggle).
const STR = {
  zh: {
    hud: ['OPEN SOURCE GUARDIAN', 'THREAT LANDSCAPE', 'ORIGIN · CAIRN', 'SUPPORT PLAN', 'APPLY'],
    pause: '暂停 3D 动效', resume: '恢复 3D 动效',
    copiedMail: m => '已复制邮箱：' + m,
    copiedApp: m => '申请文本已复制，可粘贴至邮件发送至 ' + m,
    copyFail: '复制失败，请手动选择文本复制',
    mailHead: '【开源守护计划 · 申请】',
    fields: ['项目名称：', '仓库 / 官网 URL：', '项目简介与基础设施定位：', '联系人 / 联系方式：'],
    empty: '（待填写）',
    subject: n => '开源守护计划申请' + (n ? ' · ' + n : ''),
  },
  en: {
    hud: ['OPEN SOURCE GUARDIAN', 'THREAT LANDSCAPE', 'ORIGIN · CAIRN', 'SUPPORT PLAN', 'APPLY'],
    pause: 'Pause 3D motion', resume: 'Resume 3D motion',
    copiedMail: m => 'Email copied: ' + m,
    copiedApp: m => 'Application copied. Paste it into an email to ' + m,
    copyFail: 'Copy failed. Please select the text and copy it manually.',
    mailHead: '[Open Source Guardian Program · Application]',
    fields: ['Project name: ', 'Repository / website URL: ', 'Project summary & infrastructure role: ', 'Contact: '],
    empty: '(to be filled in)',
    subject: n => 'Open Source Guardian Program application' + (n ? ' · ' + n : ''),
  },
  ja: {
    hud: ['OPEN SOURCE GUARDIAN', 'THREAT LANDSCAPE', 'ORIGIN · CAIRN', 'SUPPORT PLAN', 'APPLY'],
    pause: '3D演出を一時停止', resume: '3D演出を再開',
    copiedMail: m => 'メールアドレスをコピーしました：' + m,
    copiedApp: m => '申請テキストをコピーしました。メールに貼り付けて ' + m + ' へ送信してください',
    copyFail: 'コピーに失敗しました。テキストを選択して手動でコピーしてください',
    mailHead: '【OSS守護プログラム · 参加申請】',
    fields: ['プロジェクト名：', 'リポジトリ / 公式サイト URL：', 'プロジェクト概要・インフラとしての役割：', 'ご担当者名・連絡先：'],
    empty: '（未入力）',
    subject: n => 'OSS守護プログラム参加申請' + (n ? ' · ' + n : ''),
  },
};

const root = document.documentElement;
const subs = [];
let cur = null;
const zhHTML = new Map(), zhAttr = new Map();

export const lang = () => cur || 'zh';
export const t = k => STR[lang()][k];
export function onLang(fn) { subs.push(fn); }

function apply(next) {
  if (next === cur) return;
  cur = next;
  const dict = next === 'en' ? EN : next === 'ja' ? JA : null;
  const attrDict = next === 'en' ? EN_ATTR : next === 'ja' ? JA_ATTR : null;
  if (root.dataset.lang !== next) root.dataset.lang = next;
  zhHTML.forEach((html, el) => { el.innerHTML = dict ? (dict[el.dataset.i18n] ?? html) : html; });
  zhAttr.forEach((pairs, el) => pairs.forEach(([attr, key, zh]) => el.setAttribute(attr, attrDict ? (attrDict[key] ?? zh) : zh)));
  const meta = META[next] || META.zh;
  document.title = meta.title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', meta.desc);
  subs.forEach(fn => fn(next));
}

export function initI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => zhHTML.set(el, el.innerHTML));
  document.querySelectorAll('[data-i18n-attr]').forEach(el => {
    zhAttr.set(el, el.dataset.i18nAttr.split(';').map(p => {
      const [attr, key] = p.split(':');
      return [attr, key, el.getAttribute(attr) || ''];
    }));
  });
  const read = () => { const l = (root.lang || '').toLowerCase(); return l.startsWith('en') ? 'en' : l.startsWith('ja') ? 'ja' : 'zh'; };
  new MutationObserver(() => apply(read())).observe(root, { attributes: true, attributeFilter: ['lang'] });
  apply(read());
  root.classList.remove('gd-l10n-wait');
}
