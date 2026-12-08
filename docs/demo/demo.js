(() => {
  'use strict';

  const root = document.documentElement;
  const formView = document.getElementById('demo-form-view');
  const successView = document.getElementById('demo-success-view');
  const form = document.getElementById('demo-form');
  const companyInput = document.getElementById('demo-company');
  const phoneInput = document.getElementById('demo-phone');
  const hpInput = document.getElementById('demo-website');
  const errorBox = document.getElementById('demo-error');
  const submitBtn = document.getElementById('demo-submit');
  const submitLabel = submitBtn.querySelector('.demo-submit-label');
  const successHeading = document.getElementById('demo-success-heading');
  const successPhoneLine = document.getElementById('demo-success-phone-line');
  const resetBtn = document.getElementById('demo-reset');

  const COPY = {
    zh: {
      pageTitle: '预约 CYBER 演示 · 链式反应 CHAINREACTORS',
      loginLink: '已有账号？登录 ↗',
      title: '预约 CYBER 演示',
      subtitle: '提交后，我们会联系你确认演示时间。',
      companyLabel: '企业名称',
      companyPlaceholder: '输入企业全称',
      phoneLabel: '联系手机号',
      phonePlaceholder: '请输入中国大陆手机号',
      topicsLabel: '想了解什么',
      topicsOptional: '选填 · 可多选',
      topicWorkflow: '使用流程和产出效果',
      topicPricing: '价格和计费方式',
      topicOther: '其他',
      submitBtn: '提交演示预约',
      submittingBtn: '提交中…',
      successTitle: '预约已提交',
      successPhoneBefore: '我们将通过你填写的手机号',
      successPhoneAfter: '与你联系，确认演示时间。',
      successHint: '请留意来电。如果想先沟通，也可以扫码添加企业微信。',
      qrLabel: '企业微信 · 扫码联系',
      backHome: '返回首页',
      submitAnother: '再次预约',
      errCompany: '请填写企业名称（1–128 个字符）',
      errPhone: '请填写有效的中国大陆手机号',
      errRateLimited: '提交过于频繁，请稍后再试。',
      errNetwork: '提交失败，请检查网络或稍后重试，您填写的信息仍保留在此页。',
    },
    en: {
      pageTitle: 'Book a CYBER Demo · CHAINREACTORS',
      loginLink: 'Have an account? Sign in ↗',
      title: 'Book a CYBER Demo',
      subtitle: 'Submit your details and we will reach out to confirm a demo time.',
      companyLabel: 'Company Name',
      companyPlaceholder: 'Enter full company name',
      phoneLabel: 'Phone Number',
      phonePlaceholder: 'Enter mobile or phone number (with country code)',
      topicsLabel: 'What would you like to learn about?',
      topicsOptional: 'Optional · Multi-select',
      topicWorkflow: 'Workflow & results',
      topicPricing: 'Pricing & billing',
      topicOther: 'Other',
      submitBtn: 'Request a Demo',
      submittingBtn: 'Submitting…',
      successTitle: 'Demo Request Submitted',
      successPhoneBefore: 'We will reach out via',
      successPhoneAfter: 'to confirm your demo time.',
      successHint: 'Please watch for our call. To connect sooner, scan the QR code below for WeCom.',
      qrLabel: 'WeCom · Scan to connect',
      backHome: 'Back to Home',
      submitAnother: 'Submit another',
      errCompany: 'Please enter your company name (1–128 characters).',
      errPhone: 'Please enter a valid phone number.',
      errRateLimited: 'Too many requests. Please try again later.',
      errNetwork: 'Unable to submit right now. Your inputs are preserved—please try again.',
    },
    ja: {
      pageTitle: 'CYBER デモ予約 · CHAINREACTORS',
      loginLink: 'ログイン ↗',
      title: 'CYBER デモを予約',
      subtitle: '送信後、担当者よりご連絡のうえデモ日程を調整いたします。',
      companyLabel: '企業・組織名',
      companyPlaceholder: '正式な企業・組織名を入力',
      phoneLabel: '連絡先電話番号',
      phonePlaceholder: '電話番号を入力（国際番号可）',
      topicsLabel: '知りたい内容',
      topicsOptional: '任意・複数選択可',
      topicWorkflow: '利用フローと成果イメージ',
      topicPricing: '料金プラン・課金体系',
      topicOther: 'その他',
      submitBtn: 'デモ予約を送信',
      submittingBtn: '送信中…',
      successTitle: 'デモ予約を受け付けました',
      successPhoneBefore: 'ご入力いただいた電話番号',
      successPhoneAfter: '宛にご連絡し、デモ日程を調整いたします。',
      successHint: 'お電話をお待ちください。お急ぎの場合は WeCom（企業微信）QRコードからもご連絡いただけます。',
      qrLabel: 'WeCom（企業微信）・スキャンして連絡',
      backHome: 'ホームへ戻る',
      submitAnother: 'もう一度予約する',
      errCompany: '企業・組織名を入力してください（1〜128文字）。',
      errPhone: '有効な電話番号を入力してください。',
      errRateLimited: '送信回数が上限に達しました。しばらくしてからお試しください。',
      errNetwork: '送信できませんでした。入力内容は保持されていますので再度お試しください。',
    },
  };

  let currentLang = root.getAttribute('data-lang') || 'zh';
  if (!COPY[currentLang]) currentLang = 'zh';
  let submittedPhone = '';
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

  function renderSuccessPhoneLine() {
    const t = COPY[currentLang] || COPY.zh;
    successPhoneLine.textContent = '';
    successPhoneLine.append(document.createTextNode(t.successPhoneBefore));
    if (currentLang === 'zh') {
      successPhoneLine.append(document.createElement('br'));
    } else {
      successPhoneLine.append(document.createTextNode(' '));
    }
    const strong = document.createElement('strong');
    strong.id = 'demo-echo-phone';
    strong.className = 'demo-phone-echo';
    strong.textContent = submittedPhone;
    successPhoneLine.append(strong);
    successPhoneLine.append(document.createTextNode(' ' + t.successPhoneAfter));
  }

  function applyLang(next) {
    currentLang = COPY[next] ? next : 'zh';
    root.lang = currentLang === 'zh' ? 'zh-CN' : currentLang;
    root.setAttribute('data-lang', currentLang);
    const t = COPY[currentLang];
    document.title = t.pageTitle;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && t[key] !== undefined) el.textContent = t[key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && t[key] !== undefined) el.setAttribute('placeholder', t[key]);
    });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-alt');
      if (key && t[key] !== undefined) el.setAttribute('alt', t[key]);
    });
    if (busy) submitLabel.textContent = t.submittingBtn;
    if (submittedPhone) renderSuccessPhoneLine();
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
      return /^1[3-9]\d{9}$/.test(s) ? s : null;
    }
    return (/^1[3-9]\d{9}$/.test(s) || /^\+?[0-9]{6,20}$/.test(s)) ? s : null;
  }

  companyInput.addEventListener('input', () => {
    if (companyInput.getAttribute('aria-invalid') === 'true') clearError();
  });
  phoneInput.addEventListener('input', () => {
    if (phoneInput.getAttribute('aria-invalid') === 'true') clearError();
  });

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

    const phone = normalizePhoneClient(phoneInput.value, currentLang);
    if (!phone) {
      showError(t.errPhone, phoneInput);
      return;
    }

    const topics = Array.from(form.querySelectorAll('input[name="topics"]:checked')).map((el) => el.value);
    const payload = {
      company,
      phone,
      topics,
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
        } else if (data && data.code === 'invalid_phone') {
          showError(t.errPhone, phoneInput);
        } else {
          showError((data && data.message && currentLang === 'zh') ? data.message : t.errNetwork);
        }
        return;
      }

      submittedPhone = data.phone || phone;
      renderSuccessPhoneLine();
      formView.hidden = true;
      successView.hidden = false;
      requestAnimationFrame(() => successHeading.focus({ preventScroll: true }));
    } catch (_) {
      showError(t.errNetwork);
    } finally {
      setBusy(false);
    }
  });

  resetBtn.addEventListener('click', () => {
    submittedPhone = '';
    form.reset();
    clearError();
    successView.hidden = true;
    formView.hidden = false;
    requestAnimationFrame(() => companyInput.focus());
  });

  applyLang(currentLang);
})();
