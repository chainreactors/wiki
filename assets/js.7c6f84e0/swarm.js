// 蜂群：同一群粒子随滚动依次是 CYBER 字样 → 蜂群 → 沉降成临界的地平线 → 点燃成光弧 → 画面收进视频框。
// 位置全部是（随机种子、时间、滚动进度）的函数，在顶点着色器里算，所以来回滚动都能对上。
import { seek, NW, FS as ARC } from './arc.js';

const PAL = `const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);`;
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 s; layout(location=1) in vec2 w;
uniform vec2 R; uniform float D,T,DT,U,FC,BS; uniform vec4 X,X0,BX,FR,AC; uniform vec3 G; uniform vec3 M; out vec2 q; out vec3 col; flat out vec2 lr;
${PAL}
const float TAU=6.28318;
float AS,h1,h2,h3,heat,al,dz;
vec3 ball(vec2 u){ float z=u.x*2.-1.,a=u.y*TAU,r=sqrt(max(0.,1.-z*z)); return vec3(r*cos(a),r*sin(a),z); }
float lag(float x,float k,float c){ x=clamp(x*(1.+c)-k*c,0.,1.); return x*x*(3.-2.*x); }
// 蜂群：对一团随机点反复做正弦折叠，自然形成鸟群那样的致密褶皱
vec3 flock(float t){ vec3 p=ball(s.xy)*pow(s.z,.42)*vec3(1.25,.9,1.); float a=.46,f=1.;
  for(int i=0;i<4;i++){ p+=a*sin(p.yzx*vec3(2.1,2.6,1.9)*f+vec3(t*.31,t*.23+1.7,t*.27+4.1)+float(i)*2.3); a*=.62; f*=1.75; }
  return p*vec3(max(AS*mix(.30,.46,G.x),.32),mix(.28,.44,G.x),.46); }
vec2 frame(float u,float off){ vec2 h=FR.zw; float r=min(FC,min(h.x,h.y)),c=1.5708*r,l=u*(4.*(h.x+h.y-2.*r)+4.*c); vec2 p=vec2(0);
  for(int i=0;i<4;i++){ vec2 ax=i==0?vec2(1,0):i==1?vec2(0,-1):i==2?vec2(-1,0):vec2(0,1),n=vec2(-ax.y,ax.x); float e=i%2==0?h.x:h.y,m=i%2==0?h.y:h.x,L=2.*(e-r);
    if(l<L){ p=ax*(l-e+r)+n*(m+off); break; } l-=L; if(l<c){ float g=l/r; vec2 v=n*cos(g)+ax*sin(g); p=ax*(e-r)+n*(m-r)+v*(r+off); break; } l-=c; }
  return FR.xy+p; }
// 地平线上距中心 x 处的点，抬高 d
vec2 rim(float x,float d){ float dx=clamp(x-AC.x,-AC.z*.995,AC.z*.995); vec2 n=vec2(dx,sqrt(AC.z*AC.z-dx*dx))/AC.z; return AC.xy+n*(AC.z+d); }
vec3 place(float t,vec4 x){
  float m,mm; vec3 p=vec3(w,0.); heat=.95; al=0.; dz=0.;
  if(x.x>0.&&x.y<1.){ m=lag(x.x,clamp(w.x/AS+.5,0.,1.)*.8+h2*.2,1.6); vec3 f=flock(t); p=mix(p,f,m); p.y+=sin(m*3.1416)*(.10*h3+.03); p.x+=sin(m*3.1416)*.12*h1; p.z+=sin(m*3.1416)*.5*h2;
    float z=smoothstep(-.55,.55,p.z); heat=mix(.95,mix(.12,.62,z)+.36*pow(h2,3.),m); al=smoothstep(0.,.04,m)*mix(1.5,mix(.35,1.15,z),m); al*=mix(1.,smoothstep(-.03,.03,G.x-s.w),m); }
  if(x.y>0.){ m=x.x<=0.?1.:lag(x.y,h1*.75+.25*s.z,1.1); mm=lag(x.z,h2,.35);
    // 沉降：一层层粒子沿地平线对流，越压越薄，向最亮处汇集
    float q=G.y,thick=mix(.36,.085,q),u=fract(s.x+t*(.004+.020*h1)*(h2>.5?1.:-1.))*2.-1.,X1=u*mix(1.,.42+.58*u*u,q)*(AS*.5+.16),L=pow(s.z,1.5);
    float wv=sin(X1*6.+L*7.+t*.5)*.5+sin(X1*13.-L*12.-t*.7+2.)*.3+sin(X1*27.+L*21.+t*.9)*.2, d=-thick*L+wv*thick*.16*(.25+L)+.004*(h3-.5), c=(X1-AC.w)/min(1.,AS*.8), near=exp(-c*c/mix(.30,.10,q));
    float a2=mix(.34,.75,near)*mix(1.,.45,L), t2=mix(.16,.42,q)+near*mix(.30,.62,q)-L*.30+.16*(1.-L); a2*=smoothstep(1.,.86,abs(u));
    if(h2<.17){ float g=fract(h1*7.+t*(.07+.12*h3)); d=(1.-g*g)*(.25+.55*h3); a2=smoothstep(0.,.12,g)*.8*(.35+near); t2=.45+.5*g; } // 仍在坠落的
    // 点燃之后：从光弧上不断升起的火星
    float g3=fract(h1*5.+t*(.035+.09*h3)), hi=.05+.55*pow(h2,3.), X2=AC.w+(X1-AC.w)*.9, d3=pow(g3,.75)*hi; X2+=.05*g3*sin(t*.6+s.x*40.+d3*8.);
    float a3=pow(1.-g3,1.4)*smoothstep(0.,.05,g3)*step(s.w,.42)*(.25+1.3*exp(-c*c/.16)), t3=1.-.62*g3-.2*h2;
    vec3 b=vec3(rim(mix(X1,X2,mm),mix(d,d3,mm)),0.); float dzz=(h3-.45)*.9; float sw=sin(m*3.1416); b.x+=sw*.16*(h2-.5);
    p=mix(p,b,m); dz=dzz*m; heat=mix(heat,mix(t2,t3,mm),m); al=mix(al,mix(a2,a3,mm),m); }
  if(x.w>0.){ m=lag(x.w,h1,.9); float o=pow(h2,8.)*.014-.0006; vec2 f=frame(fract(s.x+t*(.010+.016*h1)),o); p=mix(p,vec3(f,0.),m); p.xy+=sin(m*3.1416)*.10*vec2(sin(s.y*TAU),cos(s.y*TAU)); dz*=1.-m; heat=mix(heat,.9-o*10.,m); al=mix(al,mix(.085,.03,smoothstep(0.,.004,o))*step(s.w,.6),m); }
  return p; }
vec2 proj(vec3 p){ return p.xy*2.2/max(.25,2.2-p.z); }
vec3 ramp(float h){ vec3 c=mix(WINE,RED,smoothstep(.0,.28,h)); c=mix(c,ORG,smoothstep(.25,.58,h)); c=mix(c,APR,smoothstep(.55,.82,h)); return mix(c,CRM,smoothstep(.8,1.,h)); }
void main(){
  AS=R.x/R.y; h1=fract(s.w*97.13+s.x*13.7); h2=fract(s.y*71.31+s.w*31.9); h3=fract(s.z*57.77+s.y*11.3);
  vec2 a=proj(place(T-DT,X0)); vec3 P=place(T,X); vec2 b=proj(P); float pz=2.2/max(.25,2.2-P.z-dz);
  vec2 dm=b-M.xy; float mk=M.z*exp(-dot(dm,dm)/.012); vec2 sh=normalize(dm+1e-5)*.055*mk; a+=sh; b+=sh; heat+=mk*.5;
  vec2 bx=abs(b-BX.xy)-BX.zw; float far=smoothstep(0.,.13,length(max(bx,0.))); al*=mix(1.,mix(.07,1.,far),BS);
  float px=R.y*D, big=pow(h3,16.), rad=(.42+1.0*big)*D*clamp(pz,.55,2.8); al*=1.9+2.*big; if(rad<.62){ al*=rad*rad/.3844; rad=.62; }
  vec2 v=(b-a)*px; float len=length(v); vec2 dir=len>1e-3?v/len:vec2(1,0); len=min(len,60.*D); al/=1.+.30*len/rad;
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float e=rad*2.4; q=vec2(c.x*(len*.5+e),c.y*e); lr=vec2(len*.5,rad);
  vec2 o=b*px-dir*len*.5+dir*q.x+vec2(-dir.y,dir.x)*q.y; col=ramp(heat)*al*U; gl_Position=al<.002?vec4(2,2,2,1):vec4(o/(R*D*.5),0,1);
}`;
const FS = `#version 300 es
precision highp float; in vec2 q; in vec3 col; flat in vec2 lr; out vec4 o;
void main(){ float x=max(abs(q.x)-lr.x,0.),h=clamp(q.x/max(lr.x,lr.y)*.5+.5,0.,1.),d=(x*x+q.y*q.y)/(lr.y*lr.y*mix(1.,mix(.35,1.,h),smoothstep(1.,4.,lr.x/lr.y))); o=vec4(col*exp(-d*1.15)*mix(1.,h*h*1.8,smoothstep(1.,4.,lr.x/lr.y)),1); }`;
// CYBER 字标：产品原版的银白字，C 里的红点微微发光，一层柔和的高光随时间和指针移动；滚动时从左到右烧成火星
const WF = `#version 300 es
precision highp float; uniform sampler2D W; uniform vec2 R; uniform vec3 O; uniform float D,T,F,I,L; out vec4 o; // O：红点的圆心与半径；L：高光的横向位置
${PAL}
const vec3 SIL=vec3(.799,.823,.863),DOT=vec3(1.,.0685,.0762);
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float left(vec2 u){ vec2 p=u*vec2(R.x/R.y,1.); return u.x-F+(vn(p*16.)*.6+vn(p*52.)*.4-.5)*.13; } // 大于 0 是还没烧到的部分
void main(){
  vec2 u=gl_FragCoord.xy/(R*D),as=vec2(R.x/R.y,1.),p=(u-.5)*as; vec4 t=texture(W,u); float m=t.r,red=m>.02?1.-t.g/m:0.,e=left(u),keep=smoothstep(0.,.012,e);
  float dx=(p.x-L)/as.x,r=length(p-O.xy)/O.z,beat=.5+.5*sin(T*1.6);
  vec3 c=mix(SIL*.90,vec3(1.),exp(-dx*dx/.022)*.75); c*=mix(vec3(1.),vec3(1.,.62,.62),.7*exp(-max(r-2.38,0.)/.30)); c*=mix(.10,1.,I); // C 的内沿被红点映红一点
  c=mix(c,DOT*mix(.35,.94+.06*beat,I),red); float hot=smoothstep(.034,.0,e)*keep; c=mix(c,mix(ORG,vec3(1.,.93,.84),smoothstep(.3,1.,hot)),hot);
  vec3 b=vec3(1.,.028,.034)*(.24*exp(-r*r/4.)+.045*exp(-r*r/18.))*(.86+.14*beat)*I*smoothstep(-.04,.05,O.x/as.x+.5-F); b=1.-exp(-b);
  float a=m*keep; c=c*a+b*(1.-a); c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*.012*smoothstep(0.,.03,c.r); o=vec4(c,a); }`;
// 合成：辉光、点燃时的冲击光环、色调映射，再以滤色叠到光弧上
const PV = `#version 300 es
void main(){ gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1); }`;
const PF = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 R; uniform float D,T,K,Q,E; uniform vec4 AC; out vec4 o;
${PAL}
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float ray(float a){ float i=floor(a),f=a-i; f=f*f*(3.-2.*f); float k=mix(h21(vec2(i,3.)),h21(vec2(i+1.,3.)),f); return .2+.8*k*k; }
vec3 tent(vec2 u,float l){ vec2 e=exp2(l)*.75/(R*D); return (textureLod(S,u,l).rgb*2.+textureLod(S,u+e,l).rgb+textureLod(S,u-e,l).rgb+textureLod(S,u+vec2(e.x,-e.y),l).rgb+textureLod(S,u+vec2(-e.x,e.y),l).rgb)/6.; }
void main(){
  vec2 u=gl_FragCoord.xy/(R*D),p=(u-.5)*vec2(R.x/R.y,1.); vec2 hot=vec2(AC.w,AC.y+sqrt(AC.z*AC.z-(AC.w-AC.x)*(AC.w-AC.x))),v=p-hot; float r=length(v),up=length(p-AC.xy)-AC.z;
  vec3 c=textureLod(S,u,0.).rgb+tent(u,2.)*.30+tent(u,3.5)*vec3(.36,.28,.26)+(tent(u,5.)*.44+tent(u,6.3)*.40)*vec3(1.,.52,.46);
  c+=(RED*.30*exp(-abs(up)/.13)*exp(-v.x*v.x/.30)+ORG*.26*exp(-r*r/.022))*Q*exp(-max(-up,0.)/.05);
  if(K>0.&&K<1.){ float rs=.02+K*1.35,d=r-rs,a=abs(d),i=pow(1.-K,1.8)*smoothstep(0.,.08,K)*smoothstep(-.004,.05,up)*ray(atan(v.y,v.x)*46.)*exp(-pow(v.x/(.55*rs+.02),2.)*.9); c+=(CRM*exp(-a/(.003+.010*K))*.55+ORG*exp(-a/(d<0.?.06:.012))*.7+RED*exp(-a/(d<0.?.20:.03))*.7)*i; c+=(CRM*exp(-r*r/.010)*1.4+ORG*exp(-r*r/.06)*.9+RED*exp(-r*r/.24)*.7)*pow(1.-K,5.)*smoothstep(0.,.05,K)*1.5; }
  c=1.-exp(-c); c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=h21(gl_FragCoord.xy+fract(T)*61.)*.010*smoothstep(0.,.03,max(c.r,c.b)); c*=mix(1.,smoothstep(0.,.03,u.y),E); o=vec4(c,1);
}`;

const clamp = x => Math.max(0, Math.min(1, x)), ramp = (x, a, b) => clamp((x - a) / (b - a)), sm = x => x * x * (3 - 2 * x);
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
// 每一幕文字的出现与离开（滚动进度 0–1）
const CUES = [[0.17, 0.21, 0.385, 0.42], [0.455, 0.49, 0.59, 0.622], [0.67, 0.705, 0.79, 0.82], [0.845, 0.88, 2, 3]];

export function swarm(sec) {
  if (!matchMedia('(scripting: enabled) and (prefers-reduced-motion: no-preference)').matches) return;
  const $ = q => sec.querySelector(q), stage = $('.stage'), cv = $('canvas'), word = $('.word'), beats = [...sec.querySelectorAll('.beat')], screen = $('.screen');
  const texts = beats.map(b => b.querySelector('.say') || b), from = word ? 0 : 0.2;
  const set = (el, k, v) => { v = v.toFixed(3); if (el['_' + k] !== v) { el['_' + k] = v; el.style.setProperty(k, v); } };
  const fade = (p, c) => sm(ramp(p, c[0], c[1])) * (1 - sm(ramp(p, c[2], c[3])));

  // ——— 滚动进度与文字：不依赖 WebGL ———
  let p = null, vel = 0;
  const goal = () => { const r = sec.getBoundingClientRect(), h = stage.offsetHeight, raw = (parseFloat(getComputedStyle(stage).top) - r.top) / (r.height - h); return from + (1 - from) * Math.max(-0.12, Math.min(1, raw)); };
  const words = () => {
    if (word) set(word, '--k', ramp(p, 0.015, 0.15));
    beats.forEach((b, i) => {
      const c = CUES[i], out = 1 - sm(ramp(p, c[2], c[3])); set(b, '--o', out);
      const parts = b.querySelectorAll('.part'), n = parts.length; parts.forEach((s, j) => { const d = i === 0 ? j * 0.05 : j * 0.018; set(s, '--i', sm(ramp(p, c[0] + d, c[1] + d))); });
      b.classList.toggle('on', p > c[0] - 0.01 && out > 0);
    });
    if (screen) set(screen, '--i', sm(ramp(p, 0.885, 0.945)));
  };
  screen?.addEventListener('focusin', () => { const r = sec.getBoundingClientRect(); if (p < 0.94) scrollTo({ top: scrollY + r.bottom - innerHeight, behavior: 'instant' }); });

  // ——— 粒子 ———
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  let paint = () => {}, size = () => {}, W = 0, H = 0, D = 1, cap = 1.5, share = 1, T = seek || 0;
  const ptr = { x: 0, y: 0, k: 0, want: 0 };
  if (gl) {
    const make = (v, f) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); } gl.linkProgram(pr); const u = {}; for (let i = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(pr, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(pr, n); } return { pr, u, ok: gl.getProgramParameter(pr, gl.LINK_STATUS) }; };
    const A = make(VS, FS), B = make(PV, PF), C = make(PV, ARC), G = word && make(PV, WF); if (!A.ok || !B.ok || !C.ok || (G && !G.ok)) { sec.classList.add('no-gl'); }
    else {
      sec.classList.add('gl'); const N = innerWidth < 760 ? 14000 : 38000, seeds = new Float32Array(N * 4), spots = new Float32Array(N * 2); let z = 20261108; const rnd = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; }; for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
      const va = gl.createVertexArray(); gl.bindVertexArray(va); const sb = gl.createBuffer(), wb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, wb); gl.bufferData(gl.ARRAY_BUFFER, spots, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
      const none = gl.createVertexArray(), hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')), fb = gl.createFramebuffer(); let tex = null;
      const css = getComputedStyle(sec).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number).map(lin), ink = [17, 18, 20].map(lin);
      const waves = new Float32Array(NW * 4); let wi = 0, lit = false, next = 0; const push = (x, dt, k) => { waves.set([x, T + dt, k, 0], wi * 4); wi = (wi + 1) % NW; }, chain = (x, k) => { push(x, 0, k); for (const e of [-1, 1]) { push(x + e * 0.42, 0.62, k * 0.6); push(x + e * 0.86, 1.25, k * 0.38); } };
      let boxes = [], frame = [0, 0, 0.5, 0.3], corner = 0.03;
      // 把页面上的 CYBER 字标画成一张遮罩：既用来渲染光影，也采样成粒子的起点。红点只写红通道
      let mask = null; const wm = word?.querySelector('.wm'), dot = [0, 0, 1];
      const sample = () => {
        if (!wm) return; const o = cv.getBoundingClientRect(), b = wm.getBoundingClientRect(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), vb = wm.viewBox.baseVal, k = b.width / vb.width; c.width = cv.width; c.height = cv.height;
        g.fillRect(0, 0, c.width, c.height); g.setTransform(D * k, 0, 0, D * k, D * (b.left - o.left - vb.x * k), D * (b.top - o.top - vb.y * k));
        g.fillStyle = '#fff'; wm.querySelectorAll('.wm-g').forEach(el => g.fill(new Path2D(el.getAttribute('d'))));
        const [x, y, r] = ['cx', 'cy', 'r'].map(n => +wm.querySelector('.wm-dot').getAttribute(n)); g.fillStyle = '#f00'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        dot[0] = (b.left - o.left + (x - vb.x) * k - W / 2) / H; dot[1] = (H / 2 - (b.top - o.top + (y - vb.y) * k)) / H; dot[2] = r * k / H;
        const px = g.getImageData(0, 0, c.width, c.height).data, hit = []; for (let i = 0; i < px.length; i += 4) if (px[i] > 120) hit.push(i >> 2); if (!hit.length) return;
        for (let i = 0; i < N; i++) { const h = hit[Math.floor(seeds[i * 4 + 1] * 0.999 * hit.length)]; spots[i * 2] = ((h % c.width + seeds[i * 4]) / D - W / 2) / H; spots[i * 2 + 1] = (H / 2 - (Math.floor(h / c.width) + seeds[i * 4 + 2]) / D) / H; }
        gl.bindBuffer(gl.ARRAY_BUFFER, wb); gl.bufferData(gl.ARRAY_BUFFER, spots, gl.DYNAMIC_DRAW);
        if (mask) gl.deleteTexture(mask); mask = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, mask); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, v] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
      };
      size = () => {
        const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, cap); if (!r.width || !r.height) return; const w = Math.round(r.width), h = Math.round(r.height), re = w !== W || h !== H || d !== D; W = w; H = h; D = d;
        cv.width = Math.round(W * D); cv.height = Math.round(H * D); if (tex) gl.deleteTexture(tex); tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(cv.width, cv.height))) + 1, hdr ? gl.RGBA16F : gl.RGBA8, cv.width, cv.height);
        for (const [k, v] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        if (re) sample();
        const box = (el, grow = 0) => { const rg = document.createRange(); rg.selectNodeContents(el); const b = grow ? rg.getBoundingClientRect() : el.getBoundingClientRect(); return [(b.left + b.width / 2 - r.left - W / 2) / H, (H / 2 - (b.top + b.height / 2 - r.top)) / H, b.width / 2 / H, b.height / 2 / H]; };
        boxes = texts.map(t => box(t, 1)); if (screen) { frame = box(screen); corner = parseFloat(getComputedStyle(screen).borderTopLeftRadius) / H; }
      };
      const stagesAt = q => [word ? ramp(q, 0.02, 0.2) : 1, ramp(q, 0.375, 0.5), ramp(q, 0.618, 0.735), ramp(q, 0.79, 0.915)];
      paint = () => {
        if (!tex) return; const x = stagesAt(p), dt = 0.055, x0 = stagesAt(p - Math.max(-0.02, Math.min(0.02, vel * dt))), a = W / H, f = sm(x[3]), mixf = (u, v) => u + (v - u) * f;
        // 机位：先是一整道地平线，最后拉远，正好落进视频框里
        const fh = frame[3] * 2, ih = fh / 0.9, cam = a > 1 ? [0, 0.735 + 2.3, 2.3] : [0, 0.70 + 1.15, 1.15], end = [frame[0], 0.5 - frame[1] - frame[3] - 0.0556 * fh + 2.32 * ih, 1.7 * ih];
        const cx = mixf(cam[0], end[0]), cy = mixf(cam[1], end[1]), cr = mixf(cam[2], end[2]), heat = sm(ramp(p, 0.44, 0.615)), hot = cx + Math.sin(T * 0.16) * 0.10 * ramp(p, 0.70, 0.76) * (1 - f), ac = [cx, 0.5 - cy, cr, hot], fire = ramp(p, 0.612, 0.735);
        let on = 0, bs = 0; CUES.forEach((c, i) => { const v = fade(p, c); if (v > bs) { bs = v; on = i; } });
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(A.pr); const u = A.u, n = Math.round(N * share);
        gl.uniform2f(u.R, W, H); gl.uniform1f(u.D, D); gl.uniform1f(u.T, T); gl.uniform1f(u.DT, dt); gl.uniform1f(u.U, Math.sqrt(26000 / n) * Math.min(1.15, Math.sqrt(W * H / 9e5)) * 0.9); gl.uniform1f(u.FC, corner); gl.uniform1f(u.BS, bs); gl.uniform4fv(u.AC, ac);
        gl.uniform4fv(u.X, x); gl.uniform4fv(u.X0, x0); gl.uniform4fv(u.BX, boxes[on] || [0, 0, 0, 0]); gl.uniform4fv(u.FR, frame); gl.uniform3f(u.G, 0.1 + 0.95 * ramp(p, 0.15, 0.37), heat, 0); gl.uniform3f(u.M, ptr.x, ptr.y, ptr.k);
        gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
        const k = sm(ramp(p, 0.24, 0.47)), bg = css.map((c, i) => c + (ink[i] - c) * k); gl.bindVertexArray(none);
        if (fire > 0) {
          if (!lit || T > next) { chain(lit ? (Math.random() - 0.5) * a * 0.7 : 0, lit ? 0.4 : 0.7); lit = true; next = T + 6; }
          const v = C.u, g = f > 0 ? [frame[0] + a / 2, 0.5 - frame[1], mixf(a / 2 + 0.05, frame[2]), mixf(0.62, frame[3])] : [a / 2, 0.5, a, 1]; if (f > 0) { g[0] = mixf(a / 2, g[0]); g[1] = mixf(0.5, g[1]); }
          gl.useProgram(C.pr); gl.uniform2f(v.R, W, H); gl.uniform1f(v.D, D); gl.uniform1f(v.T, T); const Z = mixf(a > 1 ? 1 : 0.55, ih); gl.uniform1f(v.Z, Z); gl.uniform1f(v.I, fire * (0.5 + a * 0.75 / Z) * 1.25 * (1 + f)); gl.uniform1f(v.HS, Math.asin((hot - cx) / cr) * cr / Z); gl.uniform4f(v.A, cx + a / 2, cy, cr, 0); gl.uniform3f(v.P, 0, 1, 0); gl.uniform4fv(v.W, waves); gl.uniform1i(v.M, 5); gl.uniform1f(v.SD, 0); gl.uniform4fv(v.C, g); gl.uniform1f(v.CR, corner * f); gl.uniform3f(v.BG, ...bg);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else { lit = false; const e = bg.map(c => c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); gl.clearColor(...e, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
        gl.useProgram(B.pr); gl.uniform2f(B.u.R, W, H); gl.uniform1f(B.u.D, D); gl.uniform1f(B.u.T, T); gl.uniform1f(B.u.K, ramp(p, 0.612, 0.76)); gl.uniform1f(B.u.Q, heat * (1 - ramp(p, 0.62, 0.7))); gl.uniform1f(B.u.E, ramp(p, 0.88, 0.94)); gl.uniform4fv(B.u.AC, ac);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (mask && x[0] < 0.62) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          const glint = Math.sin(T * 0.32 + 0.9) * a * 0.42;
          const v = G.u; gl.useProgram(G.pr); gl.bindVertexArray(none); gl.bindTexture(gl.TEXTURE_2D, mask); gl.uniform2f(v.R, W, H); gl.uniform1f(v.D, D); gl.uniform1f(v.T, T); gl.uniform3fv(v.O, dot); gl.uniform1f(v.L, glint + (ptr.x - glint) * ptr.k); gl.uniform1f(v.F, x[0] > 0 ? (x[0] * 1.625 - 0.1) / 0.8 : -0.2); gl.uniform1f(v.I, sm(ramp(p, -0.12, -0.02))); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.disable(gl.BLEND);
      };
      document.fonts?.ready.then(() => { W = 0; size(); step(0); });
      stage.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left - W / 2) / H; ptr.y = (H / 2 - e.clientY + r.top) / H; ptr.want = 1; });
      stage.addEventListener('pointerleave', () => { ptr.want = 0; });
    }
  } else sec.classList.add('no-gl');

  let raf = 0, last = 0, seen = false, slow = 14, warm = 0;
  const step = dt => { const g = goal(), old = p; p = p === null || seek ? g : p + (g - p) * (1 - Math.exp(-dt * 9)); vel = old === null || !dt ? 0 : (p - old) / dt; words(); paint(); };
  const tick = now => {
    raf = 0; if (!seen || document.hidden) return; const ms = now - last, dt = Math.min(0.05, ms / 1000 || 0.016); last = now; T += dt; ptr.k += (ptr.want - ptr.k) * Math.min(1, dt * 5);
    if (ms < 200 && ++warm > 40) { slow = slow * 0.95 + Math.min(ms, 80) * 0.05; if (slow > 25 && share > 0.4) { share *= 0.75; cap = Math.max(0.8, Math.min(cap, D) * 0.8); slow = 14; warm = 0; size(); } } // 帧率不够时减少粒子、降低分辨率
    step(dt); raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(() => { size(); step(0); }).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }, { rootMargin: '10%' }).observe(sec);
  document.addEventListener('visibilitychange', run); if (seek) addEventListener('scroll', () => step(0));
}
