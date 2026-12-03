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
  'inc.tag1': 'Incident <b class="num">01</b>', 'inc.tag2': 'Incident <b class="num">02</b>', 'inc.tag3': 'Incident <b class="num">03</b>',
  'inc.d1': 'Oct <span class="num">14–15</span>', 'inc.d2': 'Oct <span class="num">20–21</span>', 'inc.d3': 'Oct <span class="num">21</span>',
  'inc.k1': 'Major platform security breach',
  'inc.b1': 'More than <b class="hl num">3.2M</b> environment-variable records were read without authorization, affecting over <b class="hl num">320K</b> user accounts and <b class="hl num">101</b> core servers. The platform ultimately announced it would cease operations on <b class="hl">Dec <span class="num">31</span></b>.',
  'inc.k2': 'Developer platform configuration exposure',
  'inc.b2': 'Environment variables in roughly <b class="hl num">1.85%</b> of workspaces were affected and access tokens for <b class="hl num">1,852</b> user accounts were exposed, leaving affected users with about <b class="hl num">$740K</b> in unauthorized resource usage.',
  'inc.k3': 'Package release-pipeline compromise',
  'inc.b3': 'An unauthorized party tampered with the release process, and compromised builds reached the official PyPI and Docker distribution channels, putting developers’ cloud configurations and API keys at risk during routine installs and upgrades.',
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
  'ch.k1': 'Option 1', 'ch.h1': 'Scan to fill in the application',
  'qr.msg': 'Application QR code<br><code>./apply-qr.png</code><br>not yet added',
  'ch.note1': 'Scan with WeChat or any browser to submit your project details online.',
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
  'a.qr': 'Application QR code placeholder',
  'p.name': 'e.g. your-project', 'p.desc': 'What the project does, who in open source relies on it, how it is deployed and which infrastructure is critical',
  'p.contact': 'Name · email / WeChat',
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
};

// Strings used by scripts (toasts, mailto, HUD, motion toggle).
const STR = {
  zh: {
    hud: ['OPEN SOURCE GUARDIAN', 'THREAT LANDSCAPE', 'ORIGIN · CAIRN', 'SUPPORT PLAN', 'APPLY'],
    pause: '暂停 3D 动效', resume: '恢复 3D 动效',
    qrAlt: '开源守护计划申请表二维码',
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
    qrAlt: 'Open Source Guardian Program application QR code',
    copiedMail: m => 'Email copied: ' + m,
    copiedApp: m => 'Application copied. Paste it into an email to ' + m,
    copyFail: 'Copy failed. Please select the text and copy it manually.',
    mailHead: '[Open Source Guardian Program · Application]',
    fields: ['Project name: ', 'Repository / website URL: ', 'Project summary & infrastructure role: ', 'Contact: '],
    empty: '(to be filled in)',
    subject: n => 'Open Source Guardian Program application' + (n ? ' · ' + n : ''),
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
  const en = next === 'en';
  if (root.dataset.lang !== next) root.dataset.lang = next;
  zhHTML.forEach((html, el) => { el.innerHTML = en ? (EN[el.dataset.i18n] ?? html) : html; });
  zhAttr.forEach((pairs, el) => pairs.forEach(([attr, key, zh]) => el.setAttribute(attr, en ? (EN_ATTR[key] ?? zh) : zh)));
  document.title = META[next].title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', META[next].desc);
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
  const read = () => (root.lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh';
  new MutationObserver(() => apply(read())).observe(root, { attributes: true, attributeFilter: ['lang'] });
  apply(read());
  root.classList.remove('gd-l10n-wait');
}
