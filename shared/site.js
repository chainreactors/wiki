(() => {
  'use strict';
  const root = document.documentElement;
  const page = root.dataset.crPage;
  if (!page || document.getElementById('cr-header')) return;
  const scriptURL = document.currentScript.src;
  const base = new URL('../', scriptURL);
  const href = path => { const url = new URL(path, base); return url.origin === base.origin ? url.pathname + url.search + url.hash : url.href; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bilingual = ['home', 'guard', 'reactor', 'guardian', 'demo'].includes(page);
  const header = document.createElement('header');
  header.id = 'cr-header';
  const products = [
    ['cyber', 'https://cyber.chainreactors.cn/login', 'Cyber', ''], ['iom', 'reactor/#products', 'IoM', 'subIom'],
    ['guard', 'reactor/#products', 'CyberGuard', 'subGuard'],
  ];
  header.innerHTML = `
    <a class="cr-brand" href="${href('')}" aria-label="CHAINREACTORS · 首页"><img src="${new URL('brand.svg', scriptURL).pathname}" alt="" width="20" height="20"><span><b>CHAINREACTORS</b><em>.AI</em></span></a>
    <div class="cr-actions">
      <div class="cr-explore">
        <button class="cr-menu-toggle" type="button" aria-label="打开导航" aria-controls="cr-navigation" aria-expanded="false"><span data-cr-copy="menu">菜单</span><i aria-hidden="true"></i></button>
        <nav class="cr-nav" id="cr-navigation" aria-label="主导航">
          ${page === 'home' ? '' : `<a class="cr-mobile-only" href="${href('')}">Home<span class="cr-subtitle" data-cr-copy="home">首页</span></a>`}
          <div class="cr-products">
            <button class="cr-product-toggle${products.some(([id]) => id === page) ? ' cr-product-current' : ''}" type="button" aria-controls="cr-product-links" aria-expanded="false"><span data-cr-copy="products">产品</span><i aria-hidden="true"></i></button>
            <div class="cr-product-menu" id="cr-product-links" hidden>
              ${products.map(([id, path, name, subKey]) => `<a href="${href(path)}" ${page === id ? 'aria-current="page"' : ''}>${name}${subKey ? `<span class="cr-subtitle" data-cr-copy="${subKey}"></span>` : ''}</a>`).join('')}
              <a class="cr-product-overview" href="${href('reactor/#products')}" data-cr-copy="overview">产品总览</a>
            </div>
          </div>
          <a href="${href('reactor/')}" ${page === 'reactor' ? 'aria-current="page"' : ''}>Open Source<span class="cr-subtitle" data-cr-copy="subOs">开源生态</span></a>
          <a href="${href('guardian/')}" ${page === 'guardian' ? 'aria-current="page"' : ''} data-cr-copy="guardian">开源守护计划</a>
          <div class="cr-menu-divider" role="separator"></div>
          <a href="${href('reactor/#blog')}">Blog</a>
          ${page === 'reactor' ? `<a class="cr-mobile-only" href="#critical" data-cr-copy="finale">超临界</a>` : ''}
          <a href="https://github.com/chainreactors" target="_blank" rel="noopener noreferrer">GitHub<span class="cr-external" aria-hidden="true">↗</span></a>
          <a href="${href('recruitment.html')}" data-cr-copy="join">加入我们</a>
        </nav>
      </div>
      <div class="cr-languages" ${bilingual ? '' : 'hidden'}>
        <button class="cr-lang-toggle" type="button" aria-controls="cr-lang-links" aria-expanded="false" aria-haspopup="menu" aria-label="语言：中文"><span class="cr-lang-current">中</span><i aria-hidden="true"></i></button>
        <div class="cr-lang-menu" id="cr-lang-links" role="menu" aria-label="选择语言" hidden>
          <button class="cr-locale" type="button" role="menuitemradio" data-cr-locale="zh" aria-checked="true"><span class="cr-lang-name">中文</span><span class="cr-lang-code" aria-hidden="true">ZH</span></button>
          <button class="cr-locale" type="button" role="menuitemradio" data-cr-locale="en" aria-checked="false"><span class="cr-lang-name">English</span><span class="cr-lang-code" aria-hidden="true">EN</span></button>
          <button class="cr-locale" type="button" role="menuitemradio" data-cr-locale="ja" aria-checked="false"><span class="cr-lang-name">日本語</span><span class="cr-lang-code" aria-hidden="true">JP</span></button>
        </div>
      </div>
    </div>`;
  const skip = document.createElement('a');
  skip.className = 'cr-skip';
  skip.href = '#cr-main';
  document.body.prepend(skip, header);
  root.classList.add('cr-site-ready');

  const toggle = header.querySelector('.cr-menu-toggle');
  const langGroup = header.querySelector('.cr-languages');
  const langToggle = header.querySelector('.cr-lang-toggle');
  const langCurrent = header.querySelector('.cr-lang-current');
  const langMenu = header.querySelector('.cr-lang-menu');
  const localeButtons = [...header.querySelectorAll('.cr-locale')];
  const navigation = header.querySelector('.cr-nav');
  const productGroup = header.querySelector('.cr-products');
  const productToggle = header.querySelector('.cr-product-toggle');
  const productMenu = header.querySelector('.cr-product-menu');
  const compactHeader = matchMedia('(max-width: 899px)');
  let lang = 'zh';
  let topButton;
  const LOCALE_SHORT = { zh: '中', en: 'EN', ja: 'JP' };
  const HEADER_COPY = {
    zh: {
      home: '首页', menu: '菜单', products: '产品', overview: '产品总览', finale: '超临界', guardian: '开源守护计划', join: '加入我们',
      subIom: '恶联网 · 敬请期待', subGuard: '面壁者 · 敬请期待', subOs: '开源生态',
      navAria: '主导航', openNav: '打开导航', closeNav: '收起导航',
      langToggleAria: '语言：中文', langMenuAria: '选择语言',
      skipHome: '跳过动画，浏览产品', skipMain: '跳到主要内容', backTop: '返回顶部',
    },
    en: {
      home: 'Home', menu: 'Menu', products: 'Products', overview: 'Product Overview', finale: 'Supercritical', guardian: 'Guardian', join: 'Join Us',
      subIom: 'Coming Soon', subGuard: 'Coming Soon', subOs: 'Open Source',
      navAria: 'Main navigation', openNav: 'Open navigation', closeNav: 'Close navigation',
      langToggleAria: 'Language: English', langMenuAria: 'Select language',
      skipHome: 'Skip animation, explore products', skipMain: 'Skip to content', backTop: 'Back to top',
    },
    ja: {
      home: 'ホーム', menu: 'メニュー', products: '製品', overview: '製品一覧', finale: '超臨界', guardian: 'OSS守護計画', join: '採用情報',
      subIom: '近日公開', subGuard: '近日公開', subOs: 'オープンソース',
      navAria: 'メインナビゲーション', openNav: 'メニューを開く', closeNav: 'メニューを閉じる',
      langToggleAria: '言語：日本語', langMenuAria: '言語を選択',
      skipHome: 'アニメーションをスキップして製品を見る', skipMain: 'メインコンテンツへスキップ', backTop: 'ページ上部へ戻る',
    },
  };
  const detectRootLang = () => root.lang.startsWith('ja') ? 'ja' : root.lang.startsWith('en') ? 'en' : 'zh';
  function detectPreferredLang() {
    try {
      const q = (new URLSearchParams(location.search).get('lang') || '').trim().toLowerCase();
      if (q === 'zh' || q === 'en' || q === 'ja') return q;
    } catch (_) { /* optional url */ }
    try {
      const saved = (localStorage.getItem('cr-lang') || localStorage.getItem('cr-sustain-lang') || '').trim().toLowerCase();
      if (saved === 'zh' || saved === 'en' || saved === 'ja') return saved;
    } catch (_) { /* optional storage */ }
    try {
      const list = (Array.isArray(navigator.languages) && navigator.languages.length)
        ? navigator.languages
        : (navigator.language ? [navigator.language] : []);
      if (!list.length) return 'zh';
      for (const item of list) {
        const code = String(item || '').trim().toLowerCase();
        if (!code) continue;
        if (code === 'ja' || code.startsWith('ja-') || code.startsWith('ja_')) return 'ja';
        if (code === 'zh' || code.startsWith('zh-') || code.startsWith('zh_')) return 'zh';
        if (code === 'en' || code.startsWith('en-') || code.startsWith('en_')) return 'en';
      }
      return 'en';
    } catch (_) { /* optional navigator */ }
    return 'zh';
  }
  function syncLanguage() {
    lang = bilingual ? detectRootLang() : 'zh';
    const copy = HEADER_COPY[lang] || HEADER_COPY.zh;
    header.querySelectorAll('[data-cr-copy]').forEach(el => { el.textContent = copy[el.dataset.crCopy]; });
    langCurrent.textContent = LOCALE_SHORT[lang] || '中';
    langToggle.setAttribute('aria-label', copy.langToggleAria);
    langMenu.setAttribute('aria-label', copy.langMenuAria);
    localeButtons.forEach(button => button.setAttribute('aria-checked', String(button.dataset.crLocale === lang)));
    header.dataset.lang = lang;
    navigation.setAttribute('aria-label', copy.navAria);
    header.querySelector('.cr-brand').setAttribute('aria-label', 'CHAINREACTORS · ' + copy.home);
    toggle.setAttribute('aria-label', toggle.getAttribute('aria-expanded') === 'true' ? copy.closeNav : copy.openNav);
    skip.textContent = page === 'home' ? copy.skipHome : copy.skipMain;
    if (topButton) topButton.setAttribute('aria-label', copy.backTop);
  }
  function setLangMenu(open, returnFocus = false) {
    if (open) {
      if (!productMenu.hidden) setProducts(false);
      if (toggle.getAttribute('aria-expanded') === 'true') setMenu(false);
    }
    langToggle.setAttribute('aria-expanded', String(open));
    langMenu.hidden = !open;
    if (returnFocus) langToggle.focus();
  }
  function setProducts(open, returnFocus = false) {
    if (open && !langMenu.hidden) setLangMenu(false);
    productToggle.setAttribute('aria-expanded', String(open));
    productMenu.hidden = !open;
    if (returnFocus) productToggle.focus();
  }
  function setMenu(open, returnFocus = false) {
    open = compactHeader.matches && open;
    if (open && !langMenu.hidden) setLangMenu(false);
    header.classList.toggle('cr-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    navigation.hidden = compactHeader.matches && !open;
    if (!open) setProducts(false);
    syncLanguage();
    if (returnFocus) toggle.focus();
  }
  compactHeader.addEventListener('change', () => {
    const focus = document.activeElement;
    const returnFocus = compactHeader.matches && navigation.contains(focus);
    setLangMenu(false);
    setMenu(false, returnFocus);
    if (!compactHeader.matches && (focus === toggle || productMenu.contains(focus) || focus.matches('.cr-mobile-only'))) productToggle.focus();
  });
  setMenu(false);
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  toggle.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault(); setMenu(true); navigation.querySelector('a, button')?.focus();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !langMenu.hidden) {
      e.preventDefault(); setLangMenu(false, true); return;
    }
    if (e.key === 'Escape' && !productMenu.hidden) {
      e.preventDefault(); setProducts(false, true); return;
    }
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      e.preventDefault(); setMenu(false, true);
    }
  });
  langToggle.addEventListener('click', () => setLangMenu(langMenu.hidden));
  langToggle.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); setLangMenu(true);
      localeButtons[e.key === 'ArrowDown' ? 0 : localeButtons.length - 1]?.focus();
    }
  });
  langMenu.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    if (e.key === 'Home') { localeButtons[0]?.focus(); return; }
    if (e.key === 'End') { localeButtons[localeButtons.length - 1]?.focus(); return; }
    const index = localeButtons.indexOf(document.activeElement);
    localeButtons[(index + (e.key === 'ArrowDown' ? 1 : -1) + localeButtons.length) % localeButtons.length]?.focus();
  });
  langGroup.addEventListener('focusout', () => requestAnimationFrame(() => {
    if (!langGroup.contains(document.activeElement)) setLangMenu(false);
  }));
  productToggle.addEventListener('click', () => setProducts(productMenu.hidden));
  productToggle.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); setProducts(true);
      const links = productMenu.querySelectorAll('a');
      links[e.key === 'ArrowDown' ? 0 : links.length - 1]?.focus();
    }
  });
  productMenu.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const links = [...productMenu.querySelectorAll('a')];
    const index = links.indexOf(document.activeElement);
    links[(index + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length]?.focus();
  });
  productGroup.addEventListener('focusout', () => requestAnimationFrame(() => {
    if (!productGroup.contains(document.activeElement)) setProducts(false);
  }));
  document.addEventListener('click', e => {
    if (!langGroup.contains(e.target)) setLangMenu(false);
    if (!productGroup.contains(e.target)) setProducts(false);
    if (!header.contains(e.target)) setMenu(false);
  });
  header.addEventListener('focusout', () => requestAnimationFrame(() => {
    if (!header.contains(document.activeElement)) setMenu(false);
  }));
  navigation.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  function nativeLocale(next) {
    const selector = page === 'home' ? `.ui.tr [data-set="${next}"]`
      : page === 'reactor' ? `header.nav .lang [data-lang="${next}"]`
      : page === 'guardian' ? `[data-gd-locale="${next}"]`
      : page === 'demo' ? `[data-demo-locale="${next}"]` : '[data-testid="wall-locale"]';
    const button = document.querySelector(selector);
    if (!button) return false;
    if (detectRootLang() !== next) button.click();
    return true;
  }
  localeButtons.forEach(button => button.addEventListener('click', () => {
    const next = button.dataset.crLocale;
    setMenu(false);
    setLangMenu(false, true);
    if (nativeLocale(next)) {
      try { localStorage.setItem('cr-lang', next); localStorage.setItem('cr-sustain-lang', next); } catch (_) { /* optional storage */ }
      requestAnimationFrame(syncLanguage);
    }
  }));
  new MutationObserver(syncLanguage).observe(root, { attributes: true, attributeFilter: ['lang'] });
  syncLanguage();
  const preferred = bilingual ? detectPreferredLang() : null;
  function readyPage() {
    const main = document.querySelector('main');
    if (!main) return false;
    if (!main.id) main.id = 'cr-main';
    skip.href = '#' + main.id;
    if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
    if (bilingual && ['zh', 'en', 'ja'].includes(preferred) && !nativeLocale(preferred)) return false;
    return true;
  }
  if (!readyPage()) {
    const observer = new MutationObserver(() => { if (readyPage()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 15000);
  }
  skip.addEventListener('click', e => {
    e.preventDefault(); setMenu(false);
    if (page === 'home') { window.dispatchEvent(new Event('cr:skip-story')); return; }
    const main = document.querySelector('main');
    main?.focus({ preventScroll: true });
    main?.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  if (page !== 'home') {
    topButton = document.createElement('button');
    topButton.type = 'button'; topButton.className = 'cr-back-top'; topButton.textContent = '↑'; topButton.hidden = true;
    topButton.setAttribute('aria-label', (HEADER_COPY[lang] || HEADER_COPY.zh).backTop);
    topButton.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
      header.querySelector('.cr-brand').focus({ preventScroll: true });
    });
    document.body.append(topButton);
  }
  let scrollQueued = false;
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      if (topButton) topButton.hidden = scrollY < innerHeight * 1.2;
      scrollQueued = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Shared CYBER Demo Right-Side Drawer (intercepts /demo/ links on non-demo pages) */
  if (page !== 'demo') {
    const DEMO_COPY = {
      zh: {
        closeAria: '关闭预约演示侧边栏',
        login: '已有Cyber账号？ 登录',
        title: '预约 CYBER 演示',
        subtitle: '提交后，我们会联系你确认演示时间。',
        companyLabel: '企业名称',
        companyPh: '输入企业全称',
        contactLabel: '联系方式',
        contactTabsAria: '选择联系方式',
        ctPhone: '手机号',
        ctEmail: '邮箱',
        ctDiscord: 'Discord',
        ctLark: 'Lark',
        phPhone: '请输入中国大陆手机号',
        phEmail: '输入工作邮箱（如 name@company.com）',
        phDiscord: '输入 Discord 用户名（如 @username）',
        phLark: '输入 Lark 邮箱或账号（支持飞书）',
        topicsLabel: '想了解什么',
        topicsOpt: '选填 · 可多选',
        tWorkflow: '使用流程和产出效果',
        tPricing: '价格和计费方式',
        tOther: '其他',
        topicNotePh: '或直接输入想了解的内容（选填，最多 200 字）',
        submit: '提交演示预约',
        submitting: '提交中…',
        okTitle: '预约已提交',
        okBefore: {
          phone: '我们将通过你填写的手机号',
          email: '我们将通过你填写的邮箱',
          discord: '我们将通过你填写的 Discord',
          lark: '我们将通过你填写的 Lark',
        },
        okAfter: '与你联系，确认演示时间。',
        okHint: {
          phone: '请留意来电。如果想先沟通，也可以扫码添加企业微信。',
          email: '请留意邮件查收。如果想先沟通，也可以扫码添加企业微信。',
          discord: '请留意好友申请或私信。如果想先沟通，也可以扫码添加企业微信。',
          lark: '请留意 Lark 消息。如果想先沟通，也可以扫码添加企业微信。',
        },
        qrLabel: '企业微信 · 扫码联系',
        closeBtn: '关闭',
        anotherBtn: '再次预约',
        errCompany: '请填写企业名称（1–128 个字符）',
        errPhone: '请填写有效的中国大陆手机号（海外号码请带 + 区号）',
        errEmail: '请填写有效的邮箱地址',
        errDiscord: '请填写有效的 Discord 用户名',
        errLark: '请填写有效的 Lark 账号或邮箱',
        errRate: '提交过于频繁，请稍后再试。',
        errNet: '提交失败，请检查网络或稍后重试，您填写的信息仍保留在此页。',
      },
      en: {
        closeAria: 'Close demo booking drawer',
        login: 'Sign in',
        title: 'Book a CYBER Demo',
        subtitle: 'Submit your details and we will reach out to confirm a demo time.',
        companyLabel: 'Company Name',
        companyPh: 'Enter full company name',
        contactLabel: 'Contact',
        contactTabsAria: 'Choose contact method',
        ctPhone: 'Phone',
        ctEmail: 'Email',
        ctDiscord: 'Discord',
        ctLark: 'Lark',
        phPhone: 'Enter phone number (with country code)',
        phEmail: 'Enter work email (e.g. name@company.com)',
        phDiscord: 'Enter Discord username (e.g. @username)',
        phLark: 'Enter Lark email or account ID',
        topicsLabel: 'What would you like to learn about?',
        topicsOpt: 'Optional · Multi-select',
        tWorkflow: 'Workflow & results',
        tPricing: 'Pricing & billing',
        tOther: 'Other',
        topicNotePh: 'Or describe what you’d like to explore (optional)',
        submit: 'Request a Demo',
        submitting: 'Submitting…',
        okTitle: 'Demo Request Submitted',
        okBefore: {
          phone: 'We will reach out via phone at',
          email: 'We will reach out via email at',
          discord: 'We will reach out via Discord at',
          lark: 'We will reach out via Lark at',
        },
        okAfter: 'to confirm your demo time.',
        okHint: {
          phone: 'Please watch for our call. To connect sooner, scan the QR code below for WeCom.',
          email: 'Please check your inbox. To connect sooner, scan the QR code below for WeCom.',
          discord: 'Please watch for our friend request or DM. To connect sooner, scan the QR code below for WeCom.',
          lark: 'Please watch for our message on Lark. To connect sooner, scan the QR code below for WeCom.',
        },
        qrLabel: 'WeCom · Scan to connect',
        closeBtn: 'Close',
        anotherBtn: 'Submit another',
        errCompany: 'Please enter your company name (1–128 characters).',
        errPhone: 'Please enter a valid phone number.',
        errEmail: 'Please enter a valid email address.',
        errDiscord: 'Please enter a valid Discord username.',
        errLark: 'Please enter a valid Lark email or account ID.',
        errRate: 'Too many requests. Please try again later.',
        errNet: 'Unable to submit right now. Your inputs are preserved—please try again.',
      },
      ja: {
        closeAria: 'デモ予約サイドバーを閉じる',
        login: 'ログイン',
        title: 'CYBER デモを予約',
        subtitle: '送信後、担当者よりご連絡のうえデモ日程を調整いたします。',
        companyLabel: '企業・組織名',
        companyPh: '正式な企業・組織名を入力',
        contactLabel: '連絡先',
        contactTabsAria: '連絡方法を選択',
        ctPhone: '電話',
        ctEmail: 'メール',
        ctDiscord: 'Discord',
        ctLark: 'Lark',
        phPhone: '電話番号を入力（国際番号可）',
        phEmail: 'メールアドレスを入力（例: name@company.com）',
        phDiscord: 'Discord ユーザー名を入力（例: @username）',
        phLark: 'Lark のメールアドレスまたは ID を入力',
        topicsLabel: '知りたい内容',
        topicsOpt: '任意・複数選択可',
        tWorkflow: '利用フローと成果イメージ',
        tPricing: '料金プラン・課金体系',
        tOther: 'その他',
        topicNotePh: 'その他知りたい内容を自由に入力（任意・200文字以内）',
        submit: 'デモ予約を送信',
        submitting: '送信中…',
        okTitle: 'デモ予約を受け付けました',
        okBefore: {
          phone: 'ご入力いただいた電話番号',
          email: 'ご入力いただいたメールアドレス',
          discord: 'ご入力いただいた Discord',
          lark: 'ご入力いただいた Lark',
        },
        okAfter: '宛にご連絡し、デモ日程を調整いたします。',
        okHint: {
          phone: 'お電話をお待ちください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
          email: 'メールのご確認をお願いいたします。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
          discord: 'フレンド申請または DM をご確認ください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
          lark: 'Lark のメッセージをご確認ください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
        },
        qrLabel: 'WeCom（企業微信）・スキャンして連絡',
        closeBtn: '閉じる',
        anotherBtn: 'もう一度予約する',
        errCompany: '企業・組織名を入力してください（1〜128文字）。',
        errPhone: '有効な電話番号を入力してください。',
        errEmail: '有効なメールアドレスを入力してください。',
        errDiscord: '有効な Discord ユーザー名を入力してください。',
        errLark: '有効な Lark アカウントまたはメールアドレスを入力してください。',
        errRate: '送信回数が上限に達しました。しばらくしてからお試しください。',
        errNet: '送信できませんでした。入力内容は保持されていますので再度お試しください。',
      },
    };

    const ICON = {
      arrow: '<svg class="crd-arrow" viewBox="0 0 18 10" fill="none" aria-hidden="true"><path d="M0 5h16.4M12.6 1.2L16.4 5l-3.8 3.8" stroke="currentColor" stroke-width="1.1"/></svg>',
      ne: '<svg viewBox="0 0 9 9" fill="none" aria-hidden="true"><path d="M1 8L8 1M2.6 1H8v5.4" stroke="currentColor" stroke-width="1.1"/></svg>',
      check: '<svg viewBox="0 0 10 10" fill="none"><path d="M1.6 5.2l2.3 2.3 4.6-4.9" stroke="currentColor" stroke-width="1.5"/></svg>',
      again: '<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M12.2 7A5.2 5.2 0 1 1 10.6 3.2" stroke="currentColor" stroke-width="1.1"/><path d="M11.2 .9v2.9H8.3" stroke="currentColor" stroke-width="1.1"/></svg>',
    };
    const topicRow = (value, key, letter, text) => `<label class="crd-topic"><input type="checkbox" name="topics" value="${value}"><span class="crd-check" aria-hidden="true">${ICON.check}</span><span class="crd-topic-text" data-crd="${key}">${text}</span><span class="crd-topic-key" aria-hidden="true">${letter}</span></label>`;
    const SCROLL_KEYS = [' ', 'Spacebar', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'];
    const FOCUSABLE = 'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([tabindex="-1"]):not([type="hidden"]), [tabindex]:not([tabindex="-1"])';

    const CT_META = {
      phone: { type: 'tel', inputMode: 'tel', ac: 'tel', max: 32, ph: 'phPhone', err: 'errPhone', tag: '' },
      email: { type: 'email', inputMode: 'email', ac: 'email', max: 128, ph: 'phEmail', err: 'errEmail', tag: 'EMAIL' },
      discord: { type: 'text', inputMode: 'text', ac: 'off', max: 128, ph: 'phDiscord', err: 'errDiscord', tag: 'DISCORD' },
      lark: { type: 'text', inputMode: 'text', ac: 'off', max: 128, ph: 'phLark', err: 'errLark', tag: 'LARK' },
    };
    const CT_LIST = ['phone', 'email', 'discord', 'lark'];

    let dScrim = null, dPanel = null, dOpener = null, dSource = 'direct', dContactType = 'phone', dContactManual = false, dDrafts = { phone: '', email: '', discord: '', lark: '' }, dSubmitted = null, dBusy = false, dHideTimer = 0;
    const qrSrc = new URL('demo/wecom-qr.png', base).pathname;
    const demoBasePath = new URL('demo/', base).pathname.replace(/\/+$/, '');

    function demoApiUrl() {
      if (window.__CR_DEMO_API__) return String(window.__CR_DEMO_API__);
      const h = (location.hostname || '').toLowerCase();
      if (h === 'www.chainreactors.cn' || h === 'chainreactors.cn' || h === '127.0.0.1' || h === 'localhost') return '/api/demo';
      return 'https://www.chainreactors.cn/api/demo';
    }

    function normPhone(raw, lg) {
      let s = String(raw || '').trim().replace(/[\s\-().]+/g, '');
      if (s.startsWith('+86') && s.length === 14) s = s.slice(3);
      else if (s.startsWith('86') && s.length === 13 && s[2] === '1') s = s.slice(2);
      else if (s.startsWith('0086') && s.length === 15) s = s.slice(4);
      if (lg === 'zh') return (/^1[3-9]\d{9}$/.test(s) || /^\+[1-9]\d{5,19}$/.test(s)) ? s : null;
      return (/^1[3-9]\d{9}$/.test(s) || /^\+?[0-9]{6,20}$/.test(s)) ? s : null;
    }

    function normContact(type, raw, lg) {
      if (type === 'phone') return normPhone(raw, lg);
      const s = String(raw || '').trim();
      if (!s || s.length > 128) return null;
      if (type === 'email') return /^[^\s@<>"'\\,;]+@[^\s@<>"'\\,;]+\.[^\s@<>"'\\,;]{2,}$/.test(s) ? s.toLowerCase() : null;
      return s.length >= 2 ? s : null;
    }

    // "预约 CYBER 演示" → CYBER is set as the red Jost keyword; text stays a single heading.
    function setRichTitle(el, text) {
      el.textContent = '';
      String(text).split(/(CYBER)/).forEach(part => {
        if (!part) return;
        if (part === 'CYBER') { const em = document.createElement('em'); em.textContent = part; el.append(em); }
        else el.append(document.createTextNode(part));
      });
    }

    // Mainland mobiles read as 3-4-4 groups; email/discord/lark show channel badge + handle.
    function fillContactEcho(el, type, val) {
      el.textContent = '';
      const isHandle = type !== 'phone';
      el.classList.toggle('is-handle', isHandle);
      if (isHandle) {
        const meta = CT_META[type] || CT_META.email;
        if (meta.tag) {
          const tag = document.createElement('span');
          tag.className = 'crd-echo-tag';
          tag.textContent = meta.tag;
          el.append(tag);
        }
        const txt = document.createElement('span');
        txt.textContent = val;
        el.append(txt);
        return;
      }
      const groups = /^1\d{10}$/.test(val) ? [val.slice(0, 3), val.slice(3, 7), val.slice(7)] : [val];
      groups.forEach(g => { const s = document.createElement('span'); s.textContent = g; el.append(s); });
    }

    function stampNow(el) {
      const d = new Date(), p = n => String(n).padStart(2, '0');
      el.dateTime = d.toISOString();
      el.textContent = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}  ${p(d.getHours())}:${p(d.getMinutes())}`;
    }

    function renderDrawerOkLine() {
      if (!dPanel || !dSubmitted) return;
      const t = DEMO_COPY[detectRootLang()] || DEMO_COPY.zh;
      const ct = dSubmitted.type || 'phone';
      dPanel.querySelector('.crd-ok-before').textContent = t.okBefore[ct] || t.okBefore.phone;
      dPanel.querySelector('.crd-ok-after').textContent = t.okAfter;
      dPanel.querySelector('.crd-success-hint').textContent = t.okHint[ct] || t.okHint.phone;
      fillContactEcho(dPanel.querySelector('.crd-phone-echo'), ct, dSubmitted.value);
    }

    function applyDrawerContactType(nextType, focusInput) {
      if (!dPanel || !CT_META[nextType]) return;
      const input = dPanel.querySelector('#crd-phone');
      const ctrl = dPanel.querySelector('.crd-contact-control');
      if (dContactType !== nextType) {
        dDrafts[dContactType] = input.value;
        dContactType = nextType;
        input.value = dDrafts[nextType] || '';
      }
      const meta = CT_META[dContactType];
      const t = DEMO_COPY[detectRootLang()] || DEMO_COPY.zh;
      ctrl.dataset.ct = dContactType;
      ctrl.classList.toggle('is-intl', dContactType === 'phone' && input.value.trim().startsWith('+'));
      input.type = meta.type;
      input.inputMode = meta.inputMode;
      input.autocomplete = meta.ac;
      input.maxLength = meta.max;
      input.setAttribute('placeholder', t[meta.ph] || '');
      dPanel.querySelectorAll('.crd-ctab').forEach(btn => {
        const active = btn.dataset.ct === dContactType;
        btn.setAttribute('aria-checked', String(active));
        btn.tabIndex = active ? 0 : -1;
      });
      if (focusInput) input.focus({ preventScroll: true });
    }

    function syncDrawerLang() {
      if (!dPanel) return;
      const lg = detectRootLang();
      const t = DEMO_COPY[lg] || DEMO_COPY.zh;
      dPanel.dataset.lang = lg;
      dPanel.setAttribute('lang', lg === 'zh' ? 'zh-CN' : lg);
      dPanel.querySelectorAll('[data-crd]').forEach(el => {
        const k = el.dataset.crd;
        if (typeof t[k] === 'string') el.textContent = t[k];
      });
      dPanel.querySelectorAll('[data-crd-rich]').forEach(el => setRichTitle(el, t[el.dataset.crdRich] || ''));
      dPanel.querySelectorAll('[data-crd-ph]').forEach(el => {
        const k = el.dataset.crdPh;
        if (typeof t[k] === 'string') el.setAttribute('placeholder', t[k]);
      });
      const tabsEl = dPanel.querySelector('.crd-contact-tabs');
      if (tabsEl) tabsEl.setAttribute('aria-label', t.contactTabsAria);
      const input = dPanel.querySelector('#crd-phone');
      if (!dContactManual && !input.value.trim()) {
        const defaultCt = lg === 'zh' ? 'phone' : 'email';
        applyDrawerContactType(defaultCt, false);
      } else {
        applyDrawerContactType(dContactType, false);
      }
      dPanel.querySelector('.crd-close').setAttribute('aria-label', t.closeAria);
      dPanel.querySelector('.crd-qr-frame img').setAttribute('alt', t.qrLabel);
      if (dBusy) dPanel.querySelector('.crd-submit-label').textContent = t.submitting;
      if (dSubmitted) renderDrawerOkLine();
    }

    function ensureDrawer() {
      if (dPanel) return;
      dScrim = document.createElement('div');
      dScrim.id = 'cr-demo-scrim';
      dScrim.hidden = true;

      dPanel = document.createElement('aside');
      dPanel.id = 'cr-demo-drawer';
      dPanel.className = 'crd-ui';
      dPanel.tabIndex = -1;
      dPanel.setAttribute('role', 'dialog');
      dPanel.setAttribute('aria-modal', 'true');
      dPanel.setAttribute('aria-labelledby', 'cr-demo-title');
      dPanel.hidden = true;
      dPanel.innerHTML = `
        <div class="crd-top">
          <p class="crd-mark" aria-hidden="true"><i class="crd-dot"></i><span>CYBER</span></p>
          <div class="crd-top-actions">
            <a class="crd-login" href="https://cyber.chainreactors.cn/login" target="_blank" rel="noopener noreferrer"><span data-crd="login">已有Cyber账号？ 登录</span>${ICON.ne}</a>
            <button type="button" class="crd-close" aria-label="关闭"><i aria-hidden="true"></i></button>
          </div>
        </div>
        <div class="crd-body">
          <div class="crd-form-view">
            <div class="crd-head crd-rise" style="--i:0">
              <h2 id="cr-demo-title" class="crd-title" tabindex="-1" data-crd-rich="title">预约 <em>CYBER</em> 演示</h2>
              <p class="crd-sub" data-crd="subtitle">提交后，我们会联系你确认演示时间。</p>
            </div>
            <form class="crd-form" novalidate>
              <div class="crd-hp" aria-hidden="true"><label for="crd-hp-site">Website</label><input id="crd-hp-site" name="website" type="text" tabindex="-1" autocomplete="off"></div>
              <div class="crd-field crd-rise" style="--i:1">
                <label class="crd-label" for="crd-company"><span class="crd-no" aria-hidden="true">01</span><span data-crd="companyLabel">企业名称</span><span class="crd-req" aria-hidden="true">*</span></label>
                <div class="crd-control"><input id="crd-company" name="company" type="text" class="crd-input" maxlength="128" required autocomplete="organization" placeholder="输入企业全称" data-crd-ph="companyPh"></div>
              </div>
              <div class="crd-field crd-rise" style="--i:2">
                <label class="crd-label" for="crd-phone"><span class="crd-no" aria-hidden="true">02</span><span data-crd="contactLabel">联系方式</span><span class="crd-req" aria-hidden="true">*</span></label>
                <div class="crd-contact-tabs" role="radiogroup" aria-label="选择联系方式">
                  <button type="button" class="crd-ctab" role="radio" aria-checked="true" data-ct="phone"><span data-crd="ctPhone">手机号</span></button>
                  <button type="button" class="crd-ctab" role="radio" aria-checked="false" data-ct="email" tabindex="-1"><span data-crd="ctEmail">邮箱</span></button>
                  <button type="button" class="crd-ctab" role="radio" aria-checked="false" data-ct="discord" tabindex="-1"><span data-crd="ctDiscord">Discord</span></button>
                  <button type="button" class="crd-ctab" role="radio" aria-checked="false" data-ct="lark" tabindex="-1"><span data-crd="ctLark">Lark</span></button>
                </div>
                <div class="crd-control crd-contact-control" data-ct="phone"><span class="crd-prefix" aria-hidden="true">+86</span><input id="crd-phone" name="contact" type="tel" inputmode="tel" class="crd-input" maxlength="32" required autocomplete="tel" placeholder="请输入中国大陆手机号"></div>
              </div>
              <fieldset class="crd-fieldset crd-rise" style="--i:3">
                <legend class="crd-label"><span class="crd-no" aria-hidden="true">03</span><span data-crd="topicsLabel">想了解什么</span><span class="crd-opt" data-crd="topicsOpt">选填 · 可多选</span></legend>
                <div class="crd-topics">
                  ${topicRow('workflow', 'tWorkflow', 'A', '使用流程和产出效果')}
                  ${topicRow('pricing', 'tPricing', 'B', '价格和计费方式')}
                  ${topicRow('other', 'tOther', 'C', '其他')}
                  <div class="crd-topic-custom"><input id="crd-topic-note" name="custom_topic" type="text" class="crd-topic-input" maxlength="200" autocomplete="off" placeholder="或直接输入想了解的内容（选填，最多 200 字）" data-crd-ph="topicNotePh"></div>
                </div>
              </fieldset>
              <div class="crd-error" role="alert" aria-live="assertive" hidden></div>
              <div class="crd-rise" style="--i:4">
                <button type="submit" class="crd-submit"><span class="crd-submit-label" data-crd="submit">提交演示预约</span><span class="crd-submit-icon" aria-hidden="true"><span class="crd-spinner"><i></i><i></i><i></i></span>${ICON.arrow}</span></button>
              </div>
            </form>
          </div>
          <div class="crd-success" role="status" hidden>
            <p class="crd-stamp crd-rise" style="--i:0" aria-hidden="true"><i class="crd-dot"></i><span>RECEIVED</span><span class="crd-stamp-line"></span><time class="crd-stamp-time"></time></p>
            <h2 class="crd-title crd-ok-title crd-rise" style="--i:1" tabindex="-1" data-crd="okTitle">预约已提交</h2>
            <p class="crd-success-copy crd-rise" style="--i:2"><span class="crd-ok-before"></span><strong class="crd-phone-echo"></strong><span class="crd-ok-after"></span></p>
            <p class="crd-success-hint crd-rise" style="--i:3">请留意来电。如果想先沟通，也可以扫码添加企业微信。</p>
            <div class="crd-qr-panel crd-rise" style="--i:4">
              <div class="crd-qr"><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i><div class="crd-qr-frame"><img src="${qrSrc}" width="136" height="136" alt="企业微信 · 扫码联系" decoding="async"></div></div>
              <div class="crd-qr-meta">
                <span class="crd-qr-k" aria-hidden="true">WECOM</span>
                <p class="crd-qr-caption" data-crd="qrLabel">企业微信 · 扫码联系</p>
                <span class="crd-qr-scan" aria-hidden="true">SCAN</span>
              </div>
            </div>
            <div class="crd-success-actions crd-rise" style="--i:5">
              <button type="button" class="crd-btn-ghost crd-done-close" data-crd="closeBtn">关闭</button>
              <button type="button" class="crd-btn-link crd-reset">${ICON.again}<span data-crd="anotherBtn">再次预约</span></button>
            </div>
          </div>
        </div>`;

      document.body.append(dScrim, dPanel);

      const formView = dPanel.querySelector('.crd-form-view');
      const okView = dPanel.querySelector('.crd-success');
      const formEl = dPanel.querySelector('.crd-form');
      const companyEl = dPanel.querySelector('#crd-company');
      const phoneEl = dPanel.querySelector('#crd-phone');
      const contactCtrl = dPanel.querySelector('.crd-contact-control');
      const contactTabs = [...dPanel.querySelectorAll('.crd-ctab')];
      const noteEl = dPanel.querySelector('#crd-topic-note');
      const noteWrap = noteEl.parentElement;
      const otherCb = dPanel.querySelector('input[name="topics"][value="other"]');
      const hpEl = dPanel.querySelector('#crd-hp-site');
      const errEl = dPanel.querySelector('.crd-error');
      const submitEl = dPanel.querySelector('.crd-submit');
      const submitTxt = dPanel.querySelector('.crd-submit-label');
      const okHeading = dPanel.querySelector('.crd-ok-title');
      const bodyEl = dPanel.querySelector('.crd-body');

      const clearErr = () => {
        errEl.hidden = true; errEl.textContent = '';
        companyEl.removeAttribute('aria-invalid');
        phoneEl.removeAttribute('aria-invalid');
      };
      const showErr = (msg, input) => {
        errEl.textContent = msg; errEl.hidden = false;
        if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
      };
      const setBusy = next => {
        dBusy = next;
        const t = DEMO_COPY[detectRootLang()] || DEMO_COPY.zh;
        submitEl.disabled = next;
        submitEl.classList.toggle('is-busy', next);
        formEl.setAttribute('aria-busy', String(next));
        submitTxt.textContent = next ? t.submitting : t.submit;
      };

      companyEl.addEventListener('input', () => { if (companyEl.getAttribute('aria-invalid') === 'true') clearErr(); });
      phoneEl.addEventListener('input', () => {
        if (phoneEl.getAttribute('aria-invalid') === 'true') clearErr();
        contactCtrl.classList.toggle('is-intl', dContactType === 'phone' && phoneEl.value.trim().startsWith('+'));
      });
      contactTabs.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          dContactManual = true;
          clearErr();
          applyDrawerContactType(btn.dataset.ct, true);
        });
        btn.addEventListener('keydown', e => {
          if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
          e.preventDefault();
          const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + contactTabs.length) % contactTabs.length;
          dContactManual = true;
          clearErr();
          applyDrawerContactType(contactTabs[nextIdx].dataset.ct, false);
          contactTabs[nextIdx].focus();
        });
      });
      otherCb?.addEventListener('change', () => { if (otherCb.checked) noteEl.focus({ preventScroll: true }); });
      noteEl.addEventListener('input', () => {
        const has = noteEl.value.trim().length > 0;
        noteWrap.classList.toggle('has-value', has);
        if (has && otherCb && !otherCb.checked) otherCb.checked = true;
      });

      dScrim.addEventListener('click', closeDemoDrawer);
      dScrim.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
      dScrim.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
      dPanel.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
      dPanel.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });
      dPanel.querySelector('.crd-close').addEventListener('click', closeDemoDrawer);
      dPanel.querySelector('.crd-done-close').addEventListener('click', closeDemoDrawer);
      dPanel.querySelector('.crd-reset').addEventListener('click', () => {
        dSubmitted = null;
        dContactManual = false;
        dDrafts = { phone: '', email: '', discord: '', lark: '' };
        formEl.reset(); noteWrap.classList.remove('has-value'); clearErr();
        applyDrawerContactType(detectRootLang() === 'zh' ? 'phone' : 'email', false);
        okView.hidden = true; formView.hidden = false;
        bodyEl.scrollTop = 0;
        requestAnimationFrame(() => companyEl.focus({ preventScroll: true }));
      });

      formEl.addEventListener('submit', async e => {
        e.preventDefault();
        if (dBusy) return;
        clearErr();
        const lg = detectRootLang();
        const t = DEMO_COPY[lg] || DEMO_COPY.zh;
        const company = companyEl.value.trim();
        if (!company || company.length > 128) { showErr(t.errCompany, companyEl); return; }
        const ct = CT_META[dContactType] ? dContactType : 'phone';
        const contact = normContact(ct, phoneEl.value, lg);
        if (!contact) { showErr(t[CT_META[ct].err] || t.errPhone, phoneEl); return; }
        const topics = [...formEl.querySelectorAll('input[name="topics"]:checked')].map(el => el.value);
        const customTopic = noteEl.value.trim();

        setBusy(true);
        try {
          const resp = await fetch(demoApiUrl(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              company,
              contact_type: ct,
              contact,
              phone: ct === 'phone' ? contact : '',
              topics,
              custom_topic: customTopic,
              source: dSource,
              locale: lg,
              website: hpEl.value || '',
            }),
          });
          let data = null;
          try { data = await resp.json(); } catch (_) { /* non-json */ }
          if (!resp.ok || !data || !data.ok) {
            if (resp.status === 429 || (data && data.code === 'rate_limited')) showErr(t.errRate);
            else if (data && data.code === 'invalid_company') showErr(t.errCompany, companyEl);
            else if (data && (data.code === 'invalid_phone' || data.code === 'invalid_contact')) showErr(t[CT_META[ct].err] || t.errPhone, phoneEl);
            else showErr((data && data.message && lg === 'zh') ? data.message : t.errNet);
            return;
          }
          dSubmitted = { type: data.contact_type || ct, value: data.contact || data.phone || contact };
          renderDrawerOkLine();
          stampNow(dPanel.querySelector('.crd-stamp-time'));
          formView.hidden = true;
          okView.hidden = false;
          bodyEl.scrollTop = 0;
          requestAnimationFrame(() => okHeading.focus({ preventScroll: true }));
        } catch (_) {
          showErr(t.errNet);
        } finally {
          setBusy(false);
        }
      });

      new MutationObserver(syncDrawerLang).observe(root, { attributes: true, attributeFilter: ['lang'] });
      syncDrawerLang();
    }

    function openDemoDrawer(source, opener) {
      ensureDrawer();
      clearTimeout(dHideTimer);
      dSource = (source && /^[a-zA-Z0-9._/-]{1,64}$/.test(source)) ? source : (page || 'direct');
      dOpener = opener || document.activeElement;
      setMenu(false); setProducts(false); setLangMenu(false);
      syncDrawerLang();
      root.classList.add('cr-demo-lock');
      dScrim.hidden = false;
      dPanel.hidden = false;
      dPanel.querySelector('.crd-body').scrollTop = 0;
      // Force a style flush so the slide-in transition always starts from the closed state.
      void dPanel.offsetWidth;
      requestAnimationFrame(() => {
        dScrim.classList.add('on');
        dPanel.classList.add('on');
      });
      const focusTarget = dPanel.querySelector('.crd-success').hidden
        ? dPanel.querySelector('#crd-company')
        : dPanel.querySelector('.crd-ok-title');
      setTimeout(() => focusTarget?.focus({ preventScroll: true }), reduced.matches ? 0 : 160);
    }

    function closeDemoDrawer() {
      if (!dPanel || dPanel.hidden) return;
      dScrim.classList.remove('on');
      dPanel.classList.remove('on');
      clearTimeout(dHideTimer);
      const done = () => {
        dScrim.hidden = true;
        dPanel.hidden = true;
        root.classList.remove('cr-demo-lock');
        if (dOpener && typeof dOpener.focus === 'function') {
          try { dOpener.focus({ preventScroll: true }); } catch (_) { /* detached */ }
        }
      };
      if (reduced.matches) done();
      else dHideTimer = setTimeout(done, 600);
    }

    window.crOpenDemoDrawer = openDemoDrawer;

    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      let u;
      try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { return; }
      if (u.origin !== location.origin) return;
      if (u.pathname.replace(/\/+$/, '') !== demoBasePath) return;
      e.preventDefault();
      openDemoDrawer(u.searchParams.get('source') || page, a);
    });

    // Capture phase: runs before the home story's window-level key handlers.
    document.addEventListener('keydown', e => {
      if (!dPanel || dPanel.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeDemoDrawer();
        return;
      }
      if (e.key === 'Tab') {
        const items = [...dPanel.querySelectorAll(FOCUSABLE)].filter(el => el.getClientRects().length);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1], active = document.activeElement;
        if (!dPanel.contains(active) || active === dPanel) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
        return;
      }
      // Keep Space / arrows / paging from reaching the page (e.g. the 3D home story) behind the dialog.
      if (SCROLL_KEYS.includes(e.key) && !dPanel.contains(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    try {
      const qDemo = new URLSearchParams(location.search).get('demo');
      if (qDemo === '1' || qDemo === 'true') openDemoDrawer(new URLSearchParams(location.search).get('source') || page);
    } catch (_) { /* ignore */ }
  }
})();
