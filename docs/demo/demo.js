(() => {
  'use strict';

  const root = document.documentElement;
  const shell = document.querySelector('.demo-shell');
  const formView = document.getElementById('demo-form-view');
  const successView = document.getElementById('demo-success-view');
  const form = document.getElementById('demo-form');
  const companyInput = document.getElementById('demo-company');
  const phoneInput = document.getElementById('demo-phone');
  const contactCtrl = document.getElementById('demo-contact-control');
  const contactTabs = Array.from(form.querySelectorAll('.crd-ctab'));
  const noteInput = document.getElementById('demo-topic-note');
  const noteWrap = noteInput ? noteInput.parentElement : null;
  const otherCb = form.querySelector('input[name="topics"][value="other"]');
  const hpInput = document.getElementById('demo-website');
  const errorBox = document.getElementById('demo-error');
  const submitBtn = document.getElementById('demo-submit');
  const submitLabel = submitBtn.querySelector('.crd-submit-label');
  const successHeading = document.getElementById('demo-success-heading');
  const okBefore = document.getElementById('demo-ok-before');
  const okAfter = document.getElementById('demo-ok-after');
  const okHint = document.getElementById('demo-ok-hint');
  const echoPhone = document.getElementById('demo-echo-phone');
  const stamp = document.getElementById('demo-stamp');
  const resetBtn = document.getElementById('demo-reset');
  const steps = Array.from(document.querySelectorAll('.demo-steps li'));

  const CT_META = {
    phone: { type: 'tel', inputMode: 'tel', ac: 'tel', max: 32, ph: 'phPhone', err: 'errPhone', tag: '' },
    email: { type: 'email', inputMode: 'email', ac: 'email', max: 128, ph: 'phEmail', err: 'errEmail', tag: 'EMAIL' },
    discord: { type: 'text', inputMode: 'text', ac: 'off', max: 128, ph: 'phDiscord', err: 'errDiscord', tag: 'DISCORD' },
    lark: { type: 'text', inputMode: 'text', ac: 'off', max: 128, ph: 'phLark', err: 'errLark', tag: 'LARK' },
  };

  const COPY = {
    zh: {
      pageTitle: '预约 CYBER 演示 · 链式反应 CHAINREACTORS',
      loginLink: '已有Cyber账号？ 登录',
      title: '预约 CYBER 演示',
      subtitle: '提交后，我们会联系你确认演示时间。',
      stepsAria: '预约流程',
      step1: '提交预约信息',
      step2: '确认演示时间',
      step3: '产品演示',
      companyLabel: '企业名称',
      companyPlaceholder: '输入企业全称',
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
      topicsOptional: '选填 · 可多选',
      topicWorkflow: '使用流程和产出效果',
      topicPricing: '价格和计费方式',
      topicOther: '其他',
      topicNotePlaceholder: '或直接输入想了解的内容（选填，最多 200 字）',
      submitBtn: '提交演示预约',
      submittingBtn: '提交中…',
      successTitle: '预约已提交',
      successPhoneBefore: {
        phone: '我们将通过你填写的手机号',
        email: '我们将通过你填写的邮箱',
        discord: '我们将通过你填写的 Discord',
        lark: '我们将通过你填写的 Lark',
      },
      successPhoneAfter: '与你联系，确认演示时间。',
      successHint: {
        phone: '请留意来电。如果想先沟通，也可以扫码添加企业微信。',
        email: '请留意邮件查收。如果想先沟通，也可以扫码添加企业微信。',
        discord: '请留意好友申请或私信。如果想先沟通，也可以扫码添加企业微信。',
        lark: '请留意 Lark 消息。如果想先沟通，也可以扫码添加企业微信。',
      },
      qrLabel: '企业微信 · 扫码联系',
      backHome: '返回首页',
      submitAnother: '再次预约',
      errCompany: '请填写企业名称（1–128 个字符）',
      errPhone: '请填写有效的中国大陆手机号（海外号码请带 + 区号）',
      errEmail: '请填写有效的邮箱地址',
      errDiscord: '请填写有效的 Discord 用户名',
      errLark: '请填写有效的 Lark 账号或邮箱',
      errRateLimited: '提交过于频繁，请稍后再试。',
      errNetwork: '提交失败，请检查网络或稍后重试，您填写的信息仍保留在此页。',
    },
    en: {
      pageTitle: 'Book a CYBER Demo · CHAINREACTORS',
      loginLink: 'Have an account? Sign in',
      title: 'Book a CYBER Demo',
      subtitle: 'Submit your details and we will reach out to confirm a demo time.',
      stepsAria: 'Booking steps',
      step1: 'Submit details',
      step2: 'Confirm schedule',
      step3: 'Live demo',
      companyLabel: 'Company Name',
      companyPlaceholder: 'Enter full company name',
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
      topicsOptional: 'Optional · Multi-select',
      topicWorkflow: 'Workflow & results',
      topicPricing: 'Pricing & billing',
      topicOther: 'Other',
      topicNotePlaceholder: 'Or describe what you’d like to explore (optional)',
      submitBtn: 'Request a Demo',
      submittingBtn: 'Submitting…',
      successTitle: 'Demo Request Submitted',
      successPhoneBefore: {
        phone: 'We will reach out via phone at',
        email: 'We will reach out via email at',
        discord: 'We will reach out via Discord at',
        lark: 'We will reach out via Lark at',
      },
      successPhoneAfter: 'to confirm your demo time.',
      successHint: {
        phone: 'Please watch for our call. To connect sooner, scan the QR code below for WeCom.',
        email: 'Please check your inbox. To connect sooner, scan the QR code below for WeCom.',
        discord: 'Please watch for our friend request or DM. To connect sooner, scan the QR code below for WeCom.',
        lark: 'Please watch for our message on Lark. To connect sooner, scan the QR code below for WeCom.',
      },
      qrLabel: 'WeCom · Scan to connect',
      backHome: 'Back to Home',
      submitAnother: 'Submit another',
      errCompany: 'Please enter your company name (1–128 characters).',
      errPhone: 'Please enter a valid phone number.',
      errEmail: 'Please enter a valid email address.',
      errDiscord: 'Please enter a valid Discord username.',
      errLark: 'Please enter a valid Lark email or account ID.',
      errRateLimited: 'Too many requests. Please try again later.',
      errNetwork: 'Unable to submit right now. Your inputs are preserved—please try again.',
    },
    ja: {
      pageTitle: 'CYBER デモ予約 · CHAINREACTORS',
      loginLink: 'ログイン',
      title: 'CYBER デモを予約',
      subtitle: '送信後、担当者よりご連絡のうえデモ日程を調整いたします。',
      stepsAria: '予約の流れ',
      step1: '情報を送信',
      step2: '日程調整',
      step3: 'デモ実施',
      companyLabel: '企業・組織名',
      companyPlaceholder: '正式な企業・組織名を入力',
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
      topicsOptional: '任意・複数選択可',
      topicWorkflow: '利用フローと成果イメージ',
      topicPricing: '料金プラン・課金体系',
      topicOther: 'その他',
      topicNotePlaceholder: 'その他知りたい内容を自由に入力（任意・200文字以内）',
      submitBtn: 'デモ予約を送信',
      submittingBtn: '送信中…',
      successTitle: 'デモ予約を受け付けました',
      successPhoneBefore: {
        phone: 'ご入力いただいた電話番号',
        email: 'ご入力いただいたメールアドレス',
        discord: 'ご入力いただいた Discord',
        lark: 'ご入力いただいた Lark',
      },
      successPhoneAfter: '宛にご連絡し、デモ日程を調整いたします。',
      successHint: {
        phone: 'お電話をお待ちください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
        email: 'メールのご確認をお願いいたします。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
        discord: 'フレンド申請または DM をご確認ください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
        lark: 'Lark のメッセージをご確認ください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
      },
      qrLabel: 'WeCom（企業微信）・スキャンして連絡',
      backHome: 'ホームへ戻る',
      submitAnother: 'もう一度予約する',
      errCompany: '企業・組織名を入力してください（1〜128文字）。',
      errPhone: '有効な電話番号を入力してください。',
      errEmail: '有効なメールアドレスを入力してください。',
      errDiscord: '有効な Discord ユーザー名を入力してください。',
      errLark: '有効な Lark アカウントまたはメールアドレスを入力してください。',
      errRateLimited: '送信回数が上限に達しました。しばらくしてからお試しください。',
      errNetwork: '送信できませんでした。入力内容は保持されていますので再度お試しください。',
    },
  };

  let currentLang = root.getAttribute('data-lang') || 'zh';
  if (!COPY[currentLang]) currentLang = 'zh';
  let contactType = currentLang === 'zh' ? 'phone' : 'email';
  let contactManual = false;
  let drafts = { phone: '', email: '', discord: '', lark: '' };
  let submitted = null;
  let busy = false;

  function resolveApiUrl() {
    if (window.__CR_DEMO_API__) return String(window.__CR_DEMO_API__);
    try {
      const override = new URLSearchParams(location.search).get('api');
      if (override && /^https?:\/\//i.test(override)) return override;
    } catch (_) { /* ignore */ }
    const host = (location.hostname || '').toLowerCase();
    if (host === 'www.chainreactors.cn' || host === 'chainreactors.cn' || host === '127.0.0.1' || host === 'localhost') {
      return '/api/demo';
    }
    return 'https://www.chainreactors.cn/api/demo';
  }

  function resolveSource() {
    try {
      const s = (new URLSearchParams(location.search).get('source') || '').trim();
      if (s && /^[a-zA-Z0-9._/-]{1,64}$/.test(s)) return s;
    } catch (_) { /* ignore */ }
    return 'direct';
  }

  // "预约 CYBER 演示" → CYBER is set as the red Jost keyword inside the same heading.
  function setRichText(el, text) {
    el.textContent = '';
    String(text).split(/(CYBER)/).forEach((part) => {
      if (!part) return;
      if (part === 'CYBER') {
        const em = document.createElement('em');
        em.textContent = part;
        el.append(em);
      } else {
        el.append(document.createTextNode(part));
      }
    });
  }

  // Mainland mobiles read as 3-4-4 groups; email/discord/lark show channel badge + handle.
  function renderSuccessContact() {
    if (!submitted) return;
    const t = COPY[currentLang] || COPY.zh;
    const ct = submitted.type || 'phone';
    okBefore.textContent = t.successPhoneBefore[ct] || t.successPhoneBefore.phone;
    okAfter.textContent = t.successPhoneAfter;
    okHint.textContent = t.successHint[ct] || t.successHint.phone;

    echoPhone.textContent = '';
    const isHandle = ct !== 'phone';
    echoPhone.classList.toggle('is-handle', isHandle);
    if (isHandle) {
      const meta = CT_META[ct] || CT_META.email;
      if (meta.tag) {
        const tag = document.createElement('span');
        tag.className = 'crd-echo-tag';
        tag.textContent = meta.tag;
        echoPhone.append(tag);
      }
      const txt = document.createElement('span');
      txt.textContent = submitted.value;
      echoPhone.append(txt);
      return;
    }
    const p = submitted.value;
    const groups = /^1\d{10}$/.test(p) ? [p.slice(0, 3), p.slice(3, 7), p.slice(7)] : [p];
    groups.forEach((g) => {
      const span = document.createElement('span');
      span.textContent = g;
      echoPhone.append(span);
    });
  }

  function applyContactType(nextType, focusInput) {
    if (!CT_META[nextType]) return;
    if (contactType !== nextType) {
      drafts[contactType] = phoneInput.value;
      contactType = nextType;
      phoneInput.value = drafts[nextType] || '';
    }
    const meta = CT_META[contactType];
    const t = COPY[currentLang] || COPY.zh;
    contactCtrl.dataset.ct = contactType;
    contactCtrl.classList.toggle('is-intl', contactType === 'phone' && phoneInput.value.trim().startsWith('+'));
    phoneInput.type = meta.type;
    phoneInput.inputMode = meta.inputMode;
    phoneInput.autocomplete = meta.ac;
    phoneInput.maxLength = meta.max;
    phoneInput.setAttribute('placeholder', t[meta.ph] || '');
    contactTabs.forEach((btn) => {
      const active = btn.dataset.ct === contactType;
      btn.setAttribute('aria-checked', String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    if (focusInput) phoneInput.focus({ preventScroll: true });
  }

  function stampNow() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    stamp.dateTime = d.toISOString();
    stamp.textContent = `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}  ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function setStep(index) {
    steps.forEach((li, i) => {
      if (i === index) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
      li.classList.toggle('is-done', i < index);
    });
  }

  function applyLang(next) {
    currentLang = COPY[next] ? next : 'zh';
    root.lang = currentLang === 'zh' ? 'zh-CN' : currentLang;
    root.setAttribute('data-lang', currentLang);
    document.querySelectorAll('.crd-ui').forEach((el) => { el.dataset.lang = currentLang; });
    const t = COPY[currentLang];
    document.title = t.pageTitle;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && typeof t[key] === 'string') el.textContent = t[key];
    });
    document.querySelectorAll('[data-i18n-rich]').forEach((el) => {
      const key = el.getAttribute('data-i18n-rich');
      if (key && typeof t[key] === 'string') setRichText(el, t[key]);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && typeof t[key] === 'string') el.setAttribute('placeholder', t[key]);
    });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-alt');
      if (key && typeof t[key] === 'string') el.setAttribute('alt', t[key]);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key && typeof t[key] === 'string') el.setAttribute('aria-label', t[key]);
    });
    if (!contactManual && !phoneInput.value.trim()) {
      applyContactType(currentLang === 'zh' ? 'phone' : 'email', false);
    } else {
      applyContactType(contactType, false);
    }
    if (busy) submitLabel.textContent = t.submittingBtn;
    if (submitted) renderSuccessContact();
  }

  document.querySelectorAll('[data-demo-locale]').forEach((btn) => {
    btn.addEventListener('click', () => applyLang(btn.getAttribute('data-demo-locale')));
  });

  function clearError() {
    errorBox.hidden = true;
    errorBox.textContent = '';
    companyInput.removeAttribute('aria-invalid');
    phoneInput.removeAttribute('aria-invalid');
  }

  function showError(message, fieldEl) {
    errorBox.textContent = message;
    errorBox.hidden = false;
    if (fieldEl) {
      fieldEl.setAttribute('aria-invalid', 'true');
      fieldEl.focus();
    }
  }

  function normalizePhoneClient(raw, lang) {
    let s = String(raw || '').trim().replace(/[\s\-().]+/g, '');
    if (s.startsWith('+86') && s.length === 14) s = s.slice(3);
    else if (s.startsWith('86') && s.length === 13 && s[2] === '1') s = s.slice(2);
    else if (s.startsWith('0086') && s.length === 15) s = s.slice(4);
    if (lang === 'zh') {
      return (/^1[3-9]\d{9}$/.test(s) || /^\+[1-9]\d{5,19}$/.test(s)) ? s : null;
    }
    return (/^1[3-9]\d{9}$/.test(s) || /^\+?[0-9]{6,20}$/.test(s)) ? s : null;
  }

  function normalizeContactClient(type, raw, lang) {
    if (type === 'phone') return normalizePhoneClient(raw, lang);
    const s = String(raw || '').trim();
    if (!s || s.length > 128) return null;
    if (type === 'email') return /^[^\s@<>"'\\,;]+@[^\s@<>"'\\,;]+\.[^\s@<>"'\\,;]{2,}$/.test(s) ? s.toLowerCase() : null;
    return s.length >= 2 ? s : null;
  }

  companyInput.addEventListener('input', () => {
    if (companyInput.getAttribute('aria-invalid') === 'true') clearError();
  });
  phoneInput.addEventListener('input', () => {
    if (phoneInput.getAttribute('aria-invalid') === 'true') clearError();
    contactCtrl.classList.toggle('is-intl', contactType === 'phone' && phoneInput.value.trim().startsWith('+'));
  });
  contactTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      contactManual = true;
      clearError();
      applyContactType(btn.dataset.ct, true);
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + contactTabs.length) % contactTabs.length;
      contactManual = true;
      clearError();
      applyContactType(contactTabs[nextIdx].dataset.ct, false);
      contactTabs[nextIdx].focus();
    });
  });
  if (otherCb && noteInput) {
    otherCb.addEventListener('change', () => {
      if (otherCb.checked) noteInput.focus({ preventScroll: true });
    });
  }
  if (noteInput && noteWrap) {
    noteInput.addEventListener('input', () => {
      const has = noteInput.value.trim().length > 0;
      noteWrap.classList.toggle('has-value', has);
      if (has && otherCb && !otherCb.checked) otherCb.checked = true;
    });
  }

  function setBusy(nextBusy) {
    busy = nextBusy;
    const t = COPY[currentLang] || COPY.zh;
    submitBtn.disabled = nextBusy;
    submitBtn.classList.toggle('is-busy', nextBusy);
    form.setAttribute('aria-busy', String(nextBusy));
    submitLabel.textContent = nextBusy ? t.submittingBtn : t.submitBtn;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    clearError();

    const t = COPY[currentLang] || COPY.zh;
    const company = companyInput.value.trim();
    if (!company || company.length > 128) {
      showError(t.errCompany, companyInput);
      return;
    }

    const ct = CT_META[contactType] ? contactType : 'phone';
    const contact = normalizeContactClient(ct, phoneInput.value, currentLang);
    if (!contact) {
      showError(t[CT_META[ct].err] || t.errPhone, phoneInput);
      return;
    }

    const topics = Array.from(form.querySelectorAll('input[name="topics"]:checked')).map((el) => el.value);
    const payload = {
      company,
      contact_type: ct,
      contact,
      phone: ct === 'phone' ? contact : '',
      topics,
      custom_topic: noteInput ? noteInput.value.trim() : '',
      source: resolveSource(),
      locale: currentLang,
      website: hpInput ? hpInput.value : '',
    };

    setBusy(true);
    try {
      const resp = await fetch(resolveApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      let data = null;
      try { data = await resp.json(); } catch (_) { /* non-json */ }

      if (!resp.ok || !data || !data.ok) {
        if (resp.status === 429 || (data && data.code === 'rate_limited')) {
          showError(t.errRateLimited);
        } else if (data && data.code === 'invalid_company') {
          showError(t.errCompany, companyInput);
        } else if (data && (data.code === 'invalid_phone' || data.code === 'invalid_contact')) {
          showError(t[CT_META[ct].err] || t.errPhone, phoneInput);
        } else {
          showError((data && data.message && currentLang === 'zh') ? data.message : t.errNetwork);
        }
        return;
      }

      submitted = { type: data.contact_type || ct, value: data.contact || data.phone || contact };
      renderSuccessContact();
      stampNow();
      formView.hidden = true;
      successView.hidden = false;
      shell.classList.add('is-done');
      setStep(1);
      if (shell.getBoundingClientRect().top < 0) window.scrollTo({ top: 0 });
      requestAnimationFrame(() => successHeading.focus({ preventScroll: true }));
    } catch (_) {
      showError(t.errNetwork);
    } finally {
      setBusy(false);
    }
  });

  resetBtn.addEventListener('click', () => {
    submitted = null;
    contactManual = false;
    drafts = { phone: '', email: '', discord: '', lark: '' };
    form.reset();
    if (noteWrap) noteWrap.classList.remove('has-value');
    clearError();
    applyContactType(currentLang === 'zh' ? 'phone' : 'email', false);
    successView.hidden = true;
    formView.hidden = false;
    shell.classList.remove('is-done');
    setStep(0);
    requestAnimationFrame(() => companyInput.focus());
  });

  applyLang(currentLang);
})();
