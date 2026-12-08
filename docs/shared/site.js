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
})();
