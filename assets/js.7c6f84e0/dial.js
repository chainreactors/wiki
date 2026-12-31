// CYBER 首屏：带刻度的 C 立在星球地平线上，红日升到正中，正好拼成产品字标；地面是缓慢掠过的等高线，跳点一处接一处点亮
import { seek } from './arc.js';

const NW = 6, SC = 26, V = 0.11, UP = 0.06, SUN = 11.3 / 39.2; // SUN：红点与 C 的半径比，取自字标
const VS = `#version 300 es
void main(){ gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1); }`;
const FS = `#version 300 es
precision highp float; uniform vec2 R; uniform float D,T,S,F,Y; uniform vec3 C,P; uniform vec2 TH; uniform vec4 B,W[${NW}]; out vec4 o;
const float TAU=6.28318,SC=${SC}.,V=${V},UP=${UP}; const vec3 SIL=vec3(.80,.83,.87),RED=vec3(1.,.0685,.0762),DEEP=vec3(.62,.012,.018);
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float land(vec2 p){ p+=.55*vec2(vn(p*.7+3.),vn(p*.7+19.)); float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.52,1.14,-1.14,1.52)*p+7.; a*=.42; } return s; }
float stroke(float dist,float w){ return clamp(w*.5*D+.5-dist,0.,1.); } // dist 与 w：像素
void main(){
  vec2 u=gl_FragCoord.xy/(R*D),as=vec2(R.x/R.y,1.),p=(u-.5)*as; float px=R.y*D;
  // 视线与星球求交
  vec3 d=normalize(vec3(p.x,p.y-Y,F)),rd=vec3(d.x,d.y*TH.x-d.z*TH.y,d.y*TH.y+d.z*TH.x); float H=1.+UP,tc=-H*rd.y,m2=H*H-tc*tc,dh=tc>0.?(sqrt(max(m2,0.))-1.)/sqrt(H*H-1.)*F:1.; bool hit=tc>0.&&m2<1.;
  vec3 n=vec3(0.,H,0.)+rd*(tc-sqrt(max(0.,1.-m2))); vec2 g=n.xz*SC+vec2(0.,V*T);
  float v=land(g*.62)*17., fw=max(fwidth(v),1e-5); vec2 gw=max(fwidth(g),vec2(1e-5));
  float wake=smoothstep(0.,.35,T*.55-abs(p.x)*.7), cx=p.x-C.x; vec2 sc=vec2(C.x,mix(Y-C.z*.42,C.y,S)); float rs=length(p-sc), glow=exp(-cx*cx/.045)*smoothstep(0.,.5,S+.25);
  // 天空与红日
  vec3 c=mix(vec3(.0046,.0056,.0092),vec3(.0030,.0032,.0040),smoothstep(.0,.55,p.y-Y));
  vec2 sg=p/.05,si=floor(sg); float sr=h21(si); if(sr>.90){ vec2 j=vec2(h21(si+5.),h21(si+9.))-.5; float q=length(fract(sg)-.5-j*.8)*.05*px; c+=SIL*exp(-q*q/(.7*D*D))*(.12+.5*h21(si+2.))*(.6+.4*sin(T*.7+sr*80.)); }
  c+=DEEP*(.42*exp(-rs*rs/.030)+.16*exp(-rs*rs/.12))*smoothstep(-.1,.35,S);
  float disc=clamp((C.z*${SUN.toFixed(4)}-rs)*px+.5,0.,1.); c=mix(c,mix(vec3(.60,.012,.020),RED,smoothstep(-1.,1.,(p.y-sc.y)/(C.z*.29))),disc);
  // 地面：等高线、经纬网、散点
  if(hit){
    vec3 e=vec3(.0036,.0043,.0066); float far=smoothstep(0.,-.05,dh); e+=DEEP*.10*glow*exp(dh/.10);
    float id=floor(v+.5),major=step(mod(id,4.),.5),keep=smoothstep(.62,.16,fw),l=stroke(abs(fract(v+.5)-.5)/fw,mix(.9,1.5,major))*keep;
    float ridge=smoothstep(.35,.75,vn(g*.42+31.)),wave=0.; for(int i=0;i<${NW};i++){ vec4 w=W[i]; float q=T-w.z; if(w.w<=0.||q<0.||q>5.) continue; float x=length(g-w.xy)-q*.95; wave+=exp(-x*x/.018)*w.w*exp(-q*.75)+exp(-x*x/.16)*.25*w.w*exp(-q*.9); }
    vec2 pm=p-P.xy; float near=P.z*exp(-dot(pm,pm)/.016), lit=mix(.055,.24,ridge)*mix(1.,1.8,major)+wave*1.1+near*.45;
    vec2 q=abs(fract(g*.5+.5)-.5)/(gw*.5); float net=max(stroke(q.x,.8),stroke(q.y,.8))*smoothstep(.30,.05,max(gw.x,gw.y))*.045;
    vec2 k=g*5.,ki=floor(k); float r=h21(ki),den=pow(vn(g*.8+50.),3.); float dot_=0.; if(r<den*.75){ vec2 j=vec2(h21(ki+3.),h21(ki+7.))-.5,z=(fract(k)-.5-j*.8)/(gw*5.); float s2=dot(z,z); dot_=exp(-s2/(.55*D*D))*(.35+.65*h21(ki+1.))*smoothstep(.45,.1,max(gw.x,gw.y)*5.); }
    float show=mix(.35,1.,far)*wake; vec2 bx=(p-B.xy)/max(B.zw,vec2(.01)); float quiet=1.-.86*exp(-pow(dot(bx,bx),1.4)*.55);
    e+=SIL*(l*lit+net+dot_*(.30+wave*1.5)+wave*.010)*show*quiet; c=e;
  }
  // 地平线：一线银白，靠近红日处泛红
  float up=step(0.,dh),a=abs(dh),side=(.22+.78*exp(-cx*cx/.22))*wake; vec3 tint=mix(SIL,vec3(1.,.40,.41),glow*.8);
  vec3 L=vec3(1.)*exp(-a*px/(1.1*D))*1.5+tint*(exp(-a/mix(.0035,.0075,up))*.75+up*exp(-a/.022)*.30+up*exp(-a/.075)*.075); L*=side; c=c+(1.-c)*(1.-exp(-L));
  // 刻度 C
  vec2 z=(p-C.xy)/C.z; z/=1.+dot(z,P.xy)*P.z*.045; float ra=length(z),an=atan(z.y,z.x),aa=abs(an),U=C.z*px,gap=.6637;
  if(ra<1.4){
    float sd=max(abs(ra-.843)-.157,(gap-aa)*ra)*U, body=clamp(.5-sd,0.,1.), run=(an<0.?an+TAU:an)-gap, prog=run/(TAU-2.*gap), on=smoothstep(prog-.02,prog+.02,S*1.04), tip=exp(-pow((prog-S*1.04)/.035,2.))*step(S,.995);
    float t1=fract(T/7.)*1.5-.25, pulse=exp(-pow((prog-t1)/.045,2.))*step(.999,S);
    vec3 b=mix(vec3(.010,.013,.021),vec3(.046,.054,.074),on)*(1.+.25*z.y)+DEEP*.10*exp(-pow(length(z-(sc-C.xy)/C.z)/.95,2.)*2.)*S;
    float sec=an/(TAU/36.),lr=abs(fract(sec+.5)-.5)*(TAU/36.)*ra*U,maj=step(mod(floor(sec+.5),3.),.5); float ln=stroke(lr,mix(.8,1.3,maj))*mix(.16,.42,maj);
    for(int i=0;i<3;i++){ float r0=.765+.078*float(i); ln=max(ln,stroke(abs(ra-r0)*U,.8)*.20); }
    // 刻度盘里的灯：一格一个智能体，随时有人在动
    for(int i=0;i<2;i++){ float r0=.804+.078*float(i),k=an/(TAU/108.),ki=floor(k),h=h21(vec2(ki,float(i)*7.+1.)); vec2 q=vec2((fract(k)-.5)*(TAU/108.)*ra,ra-r0)*U; ln=max(ln,stroke(abs(q.x),1.)*step(abs(q.y),.012*U)*.20);
      float beat=floor(T*.55+h*9.),live=step(.86,h21(vec2(ki*1.7+beat*3.1,float(i)*5.+2.))),ph=fract(T*.55+h*9.); b+=SIL*exp(-dot(q,q)/(.00022*U*U))*live*sin(ph*3.1416)*1.5*on; }
    b+=SIL*ln*mix(.45,1.,on)*(1.+pulse*3.+tip*3.); b+=SIL*stroke(abs(sd+.6*D),1.5)*mix(.35,.95,on); c=mix(c,b,body*.93*wake);
    float f=an/(TAU/180.),fi=floor(f+.5),mj=step(mod(fi,5.),.5),len=mix(.045,.115,mj),fd=abs(f-fi)*(TAU/180.)*ra*U,tick=stroke(fd,mix(1.,1.5,mj))*step(1.035,ra)*step(ra,1.035+len)*step(gap-.045,aa);
    c+=(1.-c)*(SIL*tick*(mix(.13,mix(.42,.72,mj),on)+pulse+tip*1.6)+RED*tick*tip)*wake;
  }
  c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*.010; o=vec4(c,1);
}`;

export function dial(host, opt = {}) {
  const cv = host.querySelector('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.still });
  if (!gl) { host.classList.add('no-gl'); return; }
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { host.classList.add('no-gl'); return; }
  gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray()); const u = Object.fromEntries(['R', 'D', 'T', 'S', 'F', 'Y', 'C', 'P', 'TH', 'B', 'W'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const still = opt.still || matchMedia('(prefers-reduced-motion: reduce)').matches, over = opt.still ? null : host.insertBefore(document.createElement('canvas'), cv.nextSibling), g = over?.getContext('2d'), text = host.querySelector('.swarm-in');
  over?.setAttribute('aria-hidden', 'true');

  let W = 0, H = 0, D = 1, a = 1, cap = 1.75, cam = {}, quiet = [0, -9, 1, 1], T = opt.t ?? (seek || (still ? 9 : 0)), last = 0, raf = 0, seen = true, slow = 14, warm = 0;
  const ptr = { x: 0, y: 0, k: 0, want: 0 }, waves = new Float32Array(NW * 4), h = 1 + UP, dip = Math.acos(1 / h), ct = Math.cos(dip), st = Math.sin(dip); let wi = 0;
  const push = (x, z, t, k) => { waves.set([x, z, t, k], wi * 4); wi = (wi + 1) % NW; };

  // 跳点：从近处一跳一跳推进到地平线。位置只由时间决定，随时可以重画
  const HOP = 0.85, N = 6, LOOP = 9.5, fr = x => x - Math.floor(x), rnd = (i, j) => fr(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
  const route = i => { const s = i % 2 ? 1 : -1, z0 = V * (i * LOOP + 3) + 2.1; return Array.from({ length: N }, (_, j) => { const k = j / (N - 1); return [s * (Math.min(1, a * 0.8) * (2.5 + 0.5 * rnd(i, 9)) * (1 - k * 0.72) + (rnd(i, j) - 0.5) * 0.9), z0 + k * 4.6 + (rnd(i, j + 20) - 0.5) * 0.35]; }); };
  const spot = ([x, z], alt) => {
    const nx = x / SC, nz = (z - V * T) / SC, ny = Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)), r = 1 + alt, X = nx * r, Y0 = ny * r - h, Z0 = nz * r, y = Y0 * ct + Z0 * st, z1 = -Y0 * st + Z0 * ct;
    return z1 > 0.01 ? [W / 2 + X / z1 * cam.f * H, H / 2 - (y / z1 * cam.f + cam.y) * H, 0.2 / z1] : null;
  };
  const hops = () => {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    const now = Math.floor((T - 2) / LOOP);
    for (const i of [now - 1, now]) {
      if (i < 0) continue; const t = T - 2 - i * LOOP, r = route(i), out = 1 - Math.max(0, Math.min(1, (t - LOOP - 0.5) / 2)); if (out <= 0) continue;
      for (let j = 0; j < N; j++) {
        const at = t - j * HOP; if (at < 0) break; const q = spot(r[j], 0); if (!q) continue; const s = Math.max(0.35, Math.min(1.5, q[2])), pop = Math.exp(-at * 2.2), end = j === N - 1;
        g.globalAlpha = out; g.strokeStyle = end ? '#ff4a4e' : '#e7eaef'; g.fillStyle = g.strokeStyle; g.lineWidth = 1;
        g.beginPath(); g.ellipse(q[0], q[1], 1.7 * s + 1 + pop * 2, (1.7 * s + 1 + pop * 2) * 0.8, 0, 0, 7); g.fill();
        for (const [m, o] of [[6, 0.55], [11, 0.28]]) { g.globalAlpha = out * o; g.beginPath(); g.ellipse(q[0], q[1], m * s * (1 + pop), m * s * 0.36 * (1 + pop), 0, 0, 7); g.stroke(); }
        if (j === N - 1) continue; const k = Math.min(1, at / HOP), e = 1 - (1 - k) ** 2.2; g.beginPath(); let pen = false;
        for (let m = 0; m <= 26; m++) { const v = m / 26 * e, b = spot([r[j][0] + (r[j + 1][0] - r[j][0]) * v, r[j][1] + (r[j + 1][1] - r[j][1]) * v], 4 * v * (1 - v) * 0.0125); if (b) { pen ? g.lineTo(b[0], b[1]) : g.moveTo(b[0], b[1]); pen = true; } }
        g.globalAlpha = out * (0.5 + 0.5 * Math.exp(-Math.max(0, at - HOP))); g.lineWidth = Math.max(0.8, 1.5 * s); g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  let fired = -1; const pulse = () => { const i = Math.floor((T - 2) / LOOP), j = Math.floor((T - 2 - i * LOOP) / HOP), id = i * N + j; if (i < 0 || j >= N || id === fired) return; fired = id; push(...route(i)[j], T, 0.55); };

  const size = () => {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; const w = Math.round(r.width), hh = Math.round(r.height), d = opt.dpr ?? Math.min(devicePixelRatio || 1, cap);
    if (w !== W || hh !== H || d !== D) { W = w; H = hh; D = d; a = W / H; for (const c of [cv, over]) if (c) { c.width = Math.round(W * D); c.height = Math.round(H * D); } gl.viewport(0, 0, cv.width, cv.height); }
    const rad = opt.radius ?? Math.min(0.222, a * 0.345), cy = opt.cy ?? 0.5 - Math.max(0.075, rad * 0.30) - rad * 1.13; cam = { r: rad, cy, y: cy - rad * 0.75, f: a > 1 ? 1.2 : 0.9 };
    if (text) { const b = text.getBoundingClientRect(); quiet = [(b.left + b.width / 2 - r.left - W / 2) / H, (H / 2 - (b.top + b.height / 2 - r.top)) / H, b.width / H * 0.62, b.height / H * 0.66]; }
    draw();
  };
  const draw = () => {
    if (!W) return; const x = Math.max(0, Math.min(1, (T - 0.5) / 4)), rise = x * x * x * (x * (x * 6 - 15) + 10);
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.D, D); gl.uniform1f(u.T, T); gl.uniform1f(u.S, rise); gl.uniform1f(u.F, cam.f); gl.uniform1f(u.Y, cam.y); gl.uniform3f(u.C, 0, cam.cy, cam.r); gl.uniform3f(u.P, ptr.x, ptr.y, ptr.k); gl.uniform2f(u.TH, ct, st); gl.uniform4fv(u.B, quiet); gl.uniform4fv(u.W, waves);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (g) hops();
  };
  const tick = now => {
    raf = 0; if (!seen || document.hidden) return; const ms = now - last, dt = Math.min(0.05, ms / 1000 || 0.016); last = now; T += dt; ptr.k += (ptr.want - ptr.k) * Math.min(1, dt * 5);
    if (ms < 200 && ++warm > 40 && warm < 400) { slow = slow * 0.95 + ms * 0.05; if (slow > 26 && cap > 0.8) { cap = Math.max(0.75, Math.min(D, cap) * 0.75); slow = 14; warm = 0; size(); } } // 帧率不够时自动降分辨率
    pulse(); draw(); raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  if (still || seek) for (let j = 0; j < N; j++) push(...route(0)[j], 2 + j * HOP, 0.55);
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }).observe(host); document.addEventListener('visibilitychange', run); document.fonts?.ready.then(size);
  if (!still) {
    host.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left - W / 2) / H; ptr.y = (H / 2 - e.clientY + r.top) / H; ptr.want = 1; });
    host.addEventListener('pointerleave', () => { ptr.want = 0; });
  }
  size(); run();
}
