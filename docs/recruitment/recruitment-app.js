(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const config = window.RECRUITMENT_CONFIG || {};
  const email = typeof config.applyEmail === "string" ? config.applyEmail.trim() : "";
  const validEmail = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) && !/[\r\n]/.test(email);
  let applicationUrl = "";
  try { const url = new URL(config.applyUrl || ""); if (url.protocol === "https:" && !url.username && !url.password) applicationUrl = url.href; } catch (_) { /* 空配置保持无投递状态。 */ }

  // 渐入不影响无脚本阅读，并尊重操作系统的减少动态效果设置。
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.remove("waiting"); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: "0px 0px -20px 0px" });
    $$(".reveal").forEach(el => {
      if (el.getBoundingClientRect().top > innerHeight * .94) { el.classList.add("waiting"); observer.observe(el); }
    });
    reducedMotion.addEventListener("change", event => {
      if (event.matches) { $$(".reveal.waiting").forEach(el => el.classList.remove("waiting")); observer.disconnect(); }
    });
  }
  let frame = 0;
  function updateProgress() {
    frame = 0;
    const total = document.documentElement.scrollHeight - innerHeight;
    $("#reading-progress").style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, scrollY / total)) : 0})`;
  }
  function requestProgress() { if (!frame) frame = requestAnimationFrame(updateProgress); }
  addEventListener("scroll", requestProgress, { passive: true });
  addEventListener("resize", requestProgress, { passive: true });
  updateProgress();

  // 申请文本只在当前页面内存在；没有 fetch、跟踪、Cookie 或 localStorage。
  const dialog = $("#application-dialog");
  const form = $("#application-form");
  const result = $("#application-result");
  const note = $("#config-note");
  let previousFocus = null;
  let previousOverflow = "";
  let generatedText = "";
  const rcI18n = window.__RC_I18N__;
  const dCopy = () => rcI18n.getCopy().dialog;
  function syncDialogNotes() {
    const d = dCopy();
    note.textContent = (validEmail || applicationUrl) ? d.noteConfigured : d.noteFallback;
    if (result.hidden) {
      $("#result-note").textContent = (validEmail || applicationUrl) ? d.resultNoteConfigured : d.resultNoteFallback;
    }
  }
  syncDialogNotes();
  rcI18n.onChange(() => syncDialogNotes());
  function showForm() { form.hidden = false; result.hidden = true; $("#copy-status").textContent = ""; }
  function openApplication(button) {
    previousFocus = button;
    showForm();
    if (button.dataset.role) $("#app-role").value = button.dataset.role;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (typeof dialog.showModal === "function") dialog.showModal();
    else { dialog.setAttribute("open", ""); dialog.style.cssText += ";position:fixed;inset:24px 0;z-index:100;margin:auto;"; }
    $("#app-name").focus({ preventScroll: true });
  }
  $$(".open-application").forEach(button => button.addEventListener("click", () => openApplication(button)));
  function closeApplication() {
    if (typeof dialog.close === "function") dialog.close();
    else { dialog.removeAttribute("open"); restorePage(); }
  }
  function restorePage() { document.body.style.overflow = previousOverflow; if (previousFocus && document.contains(previousFocus)) previousFocus.focus({ preventScroll: true }); }
  $("#close-dialog").addEventListener("click", closeApplication);
  dialog.addEventListener("close", restorePage);
  let downOnBackdrop = false;
  dialog.addEventListener("pointerdown", event => { downOnBackdrop = event.target === dialog && !isInsideDialog(event); });
  dialog.addEventListener("click", event => { if (downOnBackdrop && event.target === dialog && !isInsideDialog(event)) closeApplication(); downOnBackdrop = false; });
  function isInsideDialog(event) { const r = dialog.getBoundingClientRect(); return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom; }
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape" && typeof dialog.close !== "function") closeApplication();
  });
  const resumeInput = $("#app-resume");
  const resumeLater = $("#app-resume-later");
  function updateResumeMode() {
    resumeInput.disabled = resumeLater.checked;
    resumeInput.required = !resumeLater.checked;
    resumeInput.setCustomValidity("");
  }
  resumeLater.addEventListener("change", updateResumeMode);
  updateResumeMode();
  // References only; file attachment happens in the configured email/application channel.
  function validReference(value) {
    try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password; }
    catch (_) { return false; }
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const value = key => String(data.get(key) || "").trim();
    const d = dCopy();
    if (!value("contact")) { $("#app-contact").setCustomValidity(d.errContact); $("#app-contact").reportValidity(); return; }
    if (!resumeLater.checked && !validReference(value("resume"))) {
      resumeInput.setCustomValidity(d.errResume); resumeInput.reportValidity(); return;
    }
    if (value("work") && !validReference(value("work"))) {
      $("#app-work").setCustomValidity(d.errWork); $("#app-work").reportValidity(); return;
    }
    const modeVal = value("mode");
    const modeText = (d.modes && d.modes[modeVal]) || modeVal;
    generatedText = d.formatDoc({
      name: value("name"),
      contact: value("contact"),
      role: value("role"),
      modeText,
      resume: value("resume"),
      resumeLater: resumeLater.checked,
      work: value("work"),
      note: value("note")
    });
    $("#result-text").value = generatedText;
    $("#result-note").textContent = (validEmail || applicationUrl) ? d.resultNoteConfigured : d.resultNoteFallback;
    if (resumeLater.checked) $("#result-note").textContent += d.resultNoteResumeSuffix;
    if (validEmail) {
      const subject = d.mailSubject(value("role"), value("name"));
      const mail = $("#mail-application");
      let href = `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}`;
      const withBody = `${href}&body=${encodeURIComponent(generatedText)}`;
      if (withBody.length <= 1800) href = withBody;
      else $("#result-note").textContent = d.resultNoteLong;
      mail.href = href; mail.hidden = false;
    }
    if (applicationUrl) { $("#external-application").href = applicationUrl; $("#external-application").hidden = false; }
    form.hidden = true; result.hidden = false;
    dialog.scrollTop = 0;
    $("#copy-application").focus({ preventScroll: true });
  });
  [$("#app-work"), $("#app-contact"), $("#app-resume"), $("#app-note")].forEach(input => input.addEventListener("input", () => input.setCustomValidity("")));
  $("#edit-application").addEventListener("click", () => { showForm(); $("#app-name").focus({ preventScroll: true }); });
  $("#copy-application").addEventListener("click", async () => {
    const status = $("#copy-status");
    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(generatedText); copied = true; } catch (_) { /* file:// 或权限限制时尝试兼容路径。 */ }
    }
    if (!copied) {
      const text = $("#result-text"); text.focus(); text.select();
      try { copied = document.execCommand("copy"); } catch (_) { copied = false; }
    }
    status.textContent = copied ? dCopy().copiedOk : dCopy().copiedFail;
  });
  $("#save-application").addEventListener("click", () => {
    if (!generatedText) return;
    const d = dCopy();
    const blob = new Blob(["\uFEFF" + generatedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = d.fileName; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    $("#copy-status").textContent = d.savedOk;
  });
})();
