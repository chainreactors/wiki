// 统计图：每根胶囊就是一个漏洞或一家企业，点亮的数量与数字一致
export function pills(cv) {
  const total = +cv.dataset.pills, lit = +cv.dataset.lit, g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let k = still ? 1 : 0, started = still;
  const draw = () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return; const D = Math.min(devicePixelRatio || 1, 2), W = r.width, H = r.height; if (cv.width !== Math.round(W * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    const cs = getComputedStyle(cv), on = cs.color, off = cs.getPropertyValue('--off'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    const rows = Math.max(1, Math.round(Math.sqrt(total * H / W * 1.0))), cols = Math.ceil(total / rows), cw = W / cols, ch = H / rows, w = Math.min(cw, ch) * 0.42, len = Math.max(0.01, ch * 0.72 - w), shown = lit * k;
    const seg = (a, b, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = a; i < b; i++) { const x = (Math.floor(i / rows) + 0.5) * cw, y = (i % rows + 0.5) * ch; g.moveTo(x, y - len / 2); g.lineTo(x, y + len / 2); } g.stroke(); };
    seg(Math.round(shown), total, off); seg(0, Math.round(shown), on);
  };
  new ResizeObserver(draw).observe(cv);
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting || started) return; started = true; o.disconnect(); const t0 = performance.now(); const f = n => { const x = Math.min(1, (n - t0) / 1500); k = 1 - (1 - x) ** 3; draw(); if (x < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { threshold: 0.35 }).observe(cv);
  draw();
}
