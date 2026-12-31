// 面壁者：行动从左侧飞向光界。允许的穿过去，越界的撞在边界上被烧掉
import { arc, seek } from './arc.js';
export function guard(host) {
  const txt = host.querySelector('p'), cv = host.querySelector('canvas.acts'), g = cv.getContext('2d'); let acts = [], sparks = [], due = 0, live = false, W = 0, H = 0, D = 1, A, ctl;
  const edge = y => { const Y = y / H - A[1]; return (A[0] - Math.sqrt(Math.max(0, A[2] ** 2 - Y * Y))) * H; };
  const frame = (dt, T, v) => {
    if (v.W !== W || v.H !== H) { W = v.W; H = v.H; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D; } A = v.A;
    due -= dt; if (due < 0 && T > 0.9) { const top = Math.min(H * 0.8, txt.offsetTop + txt.offsetHeight + 28), rows = Math.max(3, Math.floor((H - top - 64) / 28)), y = top + (0.5 + (Math.random() * rows | 0)) * ((H - top - 64) / rows); if (!acts.some(a => Math.abs(a.y - y) < 6 && a.x < 200)) acts.push({ x: -60, y, v: (0.2 + Math.random() * 0.22) * Math.max(W, 700), bad: Math.random() < 0.3, len: 26 + Math.random() * 46, k: 1 }); due = 0.07 + Math.random() * 0.14; }
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    for (const a of acts) {
      const e = edge(a.y); if (Number.isNaN(e)) continue; a.x += a.v * dt * (a.x > e ? 1.25 : 1);
      if (a.bad && a.x >= e - 2) { a.k = 0; if (live) ctl?.push(ctl.polar(e, a.y)[0], 0, 0.55); for (let i = 0; i < 16; i++) { const t = Math.PI + (Math.random() - 0.5) * 2.5, s = 60 + Math.random() * 240; sparks.push({ x: e - 3, y: a.y, vx: Math.cos(t) * s, vy: Math.sin(t) * s, k: 1, r: 0.8 + Math.random() * 1.5 }); } continue; }
      const past = a.x > e, col = a.bad ? '17,18,20' : past ? '255,240,220' : '255,210,174', gr = g.createLinearGradient(a.x - a.len, 0, a.x, 0); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},1)`);
      g.strokeStyle = gr; g.lineWidth = a.bad ? 4 : 3; g.beginPath(); g.moveTo(a.x - a.len, a.y); g.lineTo(a.x, a.y); g.stroke();
    }
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * 2.6; s.vy *= 1 - dt * 2.6; s.k -= dt * 1.5; if (s.k > 0) { g.fillStyle = `rgba(255,${190 + s.k * 50 | 0},${120 + s.k * 100 | 0},${s.k})`; g.beginPath(); g.arc(s.x, s.y, s.r * (0.5 + s.k), 0, 6.3); g.fill(); } }
    acts = acts.filter(a => a.k > 0 && a.x < W + 90); sparks = sparks.filter(s => s.k > 0);
  };
  ctl = arc(host, { frame });
  if (ctl && (seek || ctl.still)) for (let i = 0; i < 260; i++) frame(0.016, 9, ctl.view());
  live = true;
}
