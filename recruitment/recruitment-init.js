window.RECRUITMENT_CONFIG = {
  applyEmail: "joinus@chainreactors.ai",
  applyUrl: "",     // 可选：真实的 https:// 投递页面；与邮箱可同时使用
  enableMotion: true // 进入章节自动播放；离屏暂停，回来续播；播放完保持静止；尊重系统的“减少动态效果”设置
};
(function () {
  var root = document.documentElement;
  function detect() {
    var q = "";
    try {
      var m = (location.search || "").match(/[?&]lang=([^&#]*)/i);
      if (m) q = decodeURIComponent(m[1]).trim().toLowerCase();
    } catch (_) {}
    if (q === "zh" || q === "en" || q === "ja") return q;
    try {
      var s = (localStorage.getItem("cr-lang") || localStorage.getItem("cr-sustain-lang") || "").trim().toLowerCase();
      if (s === "zh" || s === "en" || s === "ja") return s;
    } catch (_) {}
    try {
      var list = (Array.isArray(navigator.languages) && navigator.languages.length)
        ? navigator.languages
        : (navigator.language ? [navigator.language] : []);
      if (!list.length) return "zh";
      for (var i = 0; i < list.length; i++) {
        var c = String(list[i] || "").trim().toLowerCase();
        if (!c) continue;
        if (c === "ja" || c.indexOf("ja-") === 0 || c.indexOf("ja_") === 0) return "ja";
        if (c === "zh" || c.indexOf("zh-") === 0 || c.indexOf("zh_") === 0) return "zh";
        if (c === "en" || c.indexOf("en-") === 0 || c.indexOf("en_") === 0) return "en";
      }
      return "en";
    } catch (_) {}
    return "zh";
  }
  var lang = detect();
  root.dataset.lang = lang;
  root.lang = lang === "en" ? "en" : lang === "ja" ? "ja" : "zh-CN";
})();
