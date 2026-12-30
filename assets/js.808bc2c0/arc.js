// 光弧：整站共用一个发光天体，每个页面换一个机位。全部在片元着色器里按高动态范围计算。
export const NW = 10;
export const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float D,T,I,HS; uniform vec4 A; uniform vec3 P; uniform vec4 W[${NW}]; uniform int M; uniform float SD; uniform vec4 C; uniform float CR,Z; uniform vec3 BG; out vec4 o;
// 品牌色（线性空间）
const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+17.; a*=.5; } return s; }
float sq(float x){ return x*x; }
float g_l=0.,g_b=0.;
// d：到弧缘的距离（外正内负）；s：沿弧长度。返回附加光。
vec3 arc(float d,float s,float hot,float gain){
  float lift=0.; for(int i=0;i<${NW};i++){ vec4 w=W[i]; float g=T-w.y; if(w.z<=0.||g<0.||g>4.) continue; float ds=abs(s-w.x); if(M==1) ds=abs(mod(s-w.x+3.1416*A.z,6.2832*A.z)-3.1416*A.z); float x=ds-g*.62; lift+=exp(-x*x/((M==5?.010:.0011)+g*.0045))*w.z*exp(-g*1.05)+exp(-ds*ds/(M==5?.03:.004))*w.z*exp(-g*5.); }
  lift=min(lift,M==5?.42:1.25); float m=exp(-sq(s-P.x)/.03)*P.z*exp(-abs(P.y)/.28);
  float n=fbm(vec2(s*2.6-T*.035+SD,T*.045)), n2=fbm(vec2(s*7.+T*.06,SD+3.));
  float ds=s-hot; if(M==1) ds=mod(ds+3.1416*A.z,6.2832*A.z)-3.1416*A.z;
  float b=.13+.62*exp(-sq(ds/.62))+.75*exp(-sq(ds/.2)); b*=.62+.8*n; b+=lift*1.1+m*.45; b*=gain; g_b=b; g_l=lift;
  d-=lift*.020+m*.007+(n2-.5)*.0016;
  float up=step(0.,d), a=abs(d); vec3 c=vec3(0);
  float w=.0010+.0024*b*b;
  c+=CRM*(up>.5?exp(-a/w):exp(-a/(w*2.6)))*(.25+b)*b*4.6;
  c+=mix(ORG,APR,.22)*exp(-a/mix(.017,.0065,up))*b*b*2.3;
  c+=ORG*exp(-a/mix(.050,.016,up))*b*1.15;
  c+=RED*exp(-a/mix(.105,.048,up))*b*.95;
  c+=WINE*exp(-a/mix(.17,.135,up))*(b*.9+.10)*1.35;
  if(d<0.){ // 弧内：一层层折叠的光幕
    float z=-d;
    for(int i=0;i<6;i++){ float f=float(i); float k=vn(vec2(s*(1.15+f*.16)+f*7.3+T*(.045+.012*f),SD+f*3.1+T*.02)); float off=(.012+.040*f)*(.35+1.25*k); float e=z-off; float edge=smoothstep(-.0016-.004*f*k,.0008,e)*exp(-max(e,0.)/(.018+.020*f));
      c+=mix(ORG,RED,smoothstep(-.6,2.4,f))*edge*b*(M==1?.30:.92)*exp(-off*11.)*(.15+k*1.25); }
    float haze=fbm(vec2(s*5.-T*.05,z*9.+T*.03+SD)); c+=mix(ORG,RED,smoothstep(.0,.07,z))*pow(haze,3.)*exp(-z/.075)*b*1.5;
  } else { // 弧外：日冕丝缕
    float ray=fbm(vec2(s*16.+SD,d*2.2-T*.10)); c+=RED*pow(ray,2.6)*exp(-d/.10)*b*3.2; c+=ORG*pow(ray,4.)*exp(-d/.045)*b*3.;
  }
  // 被弧光照亮的尘埃
  for(int k=0;k<2;k++){ float cs=k==0?.020:.034; vec2 g=vec2(s+T*(k==0?.010:-.006),d-T*(k==0?.0045:.0026))/cs, id=floor(g), f=fract(g)-.5; float r=h21(id+SD+float(k)*31.); if(r>(k==0?.86:.90)){ vec2 j=vec2(h21(id+3.1),h21(id+7.7))-.5; float q=length(f-j*.7)*cs, mag=pow(h21(id+11.),4.); float tw=.5+.5*sin(T*(1.+r*3.)+r*90.); c+=mix(ORG,CRM,h21(id+1.3))*exp(-sq(q/(.0007+.0011*mag)))*tw*exp(-a/.085)*(b+.08)*(1.+5.*mag); } }
  return c;
}
vec3 tone(vec3 c){ return 1.-exp(-c); }
vec3 down(float z){ vec3 c=mix(CRM,APR,smoothstep(-.02,.05,z)); c=mix(c,ORG,smoothstep(.04,.14,z)); c=mix(c,RED,smoothstep(.13,.32,z)); return mix(c,WINE,smoothstep(.30,.56,z)); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D, uv=px/R.y, q=uv-A.xy; float ra=length(q), d=ra-A.z, th=atan(q.x,-q.y); if(M==2) th=atan(-q.y,-q.x); float s=th*A.z; if(M==5){ d/=Z; s/=Z; }
  vec3 c;
  float s0=-A.w, on=smoothstep(0.,.30,I-(s-s0)*.9); // 点亮：从弧的一端烧到另一端
  float head=exp(-sq((I-(s-s0)*.9-.06)/.055))*smoothstep(4.,2.,I);
  if(M==1) on=smoothstep(0.,.5,I-abs(th)*.33), head=exp(-sq((I-abs(th)*.33-.08)/.07))*smoothstep(3.,1.6,I);
  if(M==5) on=smoothstep(0.,.35,I-abs(s)*.9), head=exp(-sq((I-abs(s)*.9-.06)/.05))*.55*smoothstep(0.,.5,I);
  vec3 L=arc(d,s,HS,1.); if(M==1){ float C=6.2832*A.z, k=smoothstep(.86,1.,s/C+.5); if(k>0.) L=mix(L,arc(d,s-C,HS,1.),k); } L*=on; L+=(CRM*exp(-abs(d)/.004)*5.+ORG*exp(-abs(d)/(M==5?.016:.05))*1.6)*head;
  if(M==0){ // 首页
    vec2 g=uv/.045, id=floor(g); float r=h21(id+SD); float star=0.; if(r>.86&&d>0.){ vec2 j=vec2(h21(id+5.),h21(id+9.))-.5; star=exp(-sq(length(fract(g)-.5-j*.8)*.045/.00075))*(.25+.75*h21(id+2.))*(.6+.4*sin(T*.8+r*70.)); }
    float fl=smoothstep(1.,.74,uv.y); c=INK+tone(L)*mix(.25,1.,fl)+APR*star*.35;
  } else if(M==1){ // CYBER：日全食
    float a=atan(q.y,q.x); vec3 sw=vec3(0);
    if(d>0.) for(int k=0;k<3;k++){ float fk=float(k), rr=log(ra/A.z+.02)*(9.+fk*4.)+T*(.22+fk*.09); vec2 g=vec2((a+rr*.10+T*.02)*(38.+fk*22.)/6.2832*3.,rr*2.2); g.x=mod(g.x,(38.+fk*22.)*3.); vec2 id=floor(g), f=fract(g)-.5; float r=h21(id+fk*19.); if(r>.70+.24*smoothstep(.0,.7,d)){ float y=f.x+(h21(id+4.)-.5)*.5, mg=.35+1.5*pow(h21(id+6.),3.); sw+=mg*mix(RED,mix(ORG,CRM,h21(id+8.)),.35+.6*exp(-d/.12))*exp(-sq(y/.07))*smoothstep(.42,.0,abs(f.y))*exp(-d/.30)*1.7; } }
    vec3 bg=mix(WINE*.95,WINE*.42,smoothstep(.0,.75,d)); float inside=smoothstep(.002,-.002,d); bg=mix(bg,INK,inside);
    c=bg+tone(L*mix(vec3(.62,.8,.8),mix(vec3(.24),vec3(.8),exp(-abs(d)/.020)),inside)+sw*on);
  } else if(M==2){ // CyberGuard：竖立的边界。左侧是行动，右侧是受保护的一边
    vec3 out_=mix(RED,RED*.62,smoothstep(.25,1.1,d)); out_=mix(out_,ORG,exp(-max(d,0.)/.07)*.75*min(1.,g_b)*on); vec3 in_=INK;
    float side=smoothstep(.0008,-.0008,d); vec3 b=mix(out_,in_,side); c=b+(1.-b)*tone(L);
  } else if(M==3){ // 守护计划：穹顶，浅底
    float z=-d-g_l*.02, f=0.; for(int i=0;i<4;i++){ float k=vn(vec2(s*(1.1+float(i)*.3)+float(i)*5.+T*.05,float(i)*2.+T*.02)); float off=(.05+.10*float(i))*(.5+k); f+=smoothstep(-.004,.003,z-off)*exp(-max(z-off,0.)/.05)*.055*(1.-float(i)*.16); }
    float r=smoothstep(-.0012,.0012,z)*on; vec3 inn=down(z*.98-f*(.7+g_b*.6)-.05*g_b+.05); vec3 sky=mix(CRM,APR,exp(-max(d,0.)/.09)*.8*min(1.,.35+g_b)*on); sky=mix(sky,ORG,exp(-max(d,0.)/.018)*.55*min(1.,g_b)*on);
    c=mix(sky,inn,r); c=mix(c,vec3(1.),exp(-abs(d)/(.0014+.004*g_b))*min(1.,.4+g_b)*on); c+=(1.-c)*CRM*g_l*exp(-abs(d)/.05)*.8;
  } else if(M==5){ // 滚动叙事：蜂群点燃后的光弧，随后收进视频框
    c=BG+(1.-BG)*tone(L); vec2 b=abs(uv-C.xy)-C.zw+CR; float e=length(max(b,0.))+min(max(b.x,b.y),0.)-CR; c=mix(c,BG,smoothstep(-.0007,.0007,e));
  } else { // 加入我们：日出
    vec3 sky=mix(ORG,APR,exp(-max(d,0.)/.13)*(.25+.75*min(1.,g_b))*on); sky=mix(sky,CRM,exp(-max(d,0.)/.045)*min(1.,g_b)*on); float side=smoothstep(.0008,-.0008,d); vec3 b=mix(sky,INK,side); c=b+(1.-b)*tone(L*mix(vec3(.45),vec3(1.-side*smoothstep(.70,1.,uv.y)),side));
  }
  c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*.022; o=vec4(c,1);
}`;
export const VS = `#version 300 es
in vec2 q; void main(){ gl_Position=vec4(q,0,1); }`;

// 机位：[圆心x, 圆心y, 半径]，单位是画布高度；hot 是最亮处沿弧的位置（按画面横向比例）
const CAM = {
  home: a => a > 1 ? { c: [a * 0.86, 0.525 + 3.7, 3.7], hot: 0.76 } : { c: [a * 1.05, 0.44 + 0.95, 0.95], hot: 0.72 },
  eclipse: a => { const r = Math.min(0.40, a * 0.40); return { c: [a / 2, 0.5, r], hot: 0.62 }; },
  wall: a => a > 1 ? { c: [a * 0.66 + 1.7, 0.5, 1.7], hot: 0.66 } : { c: [a * 0.64 + 0.42, 0.79, 0.42], hot: 0.76 },
  dome: a => a > 1 ? { c: [a * 0.70, 0.50 + 1.25, 1.25], hot: 0.60 } : { c: [a * 0.5, 0.60 + 0.62, 0.62], hot: 0.6 },
  dawn: a => a > 1 ? { c: [a * 0.60, 0.66 + 2.3, 2.3], hot: 0.72 } : { c: [a * 0.5, 0.68 + 1.1, 1.1], hot: 0.6 },
};
const MODE = { home: 0, eclipse: 1, wall: 2, dome: 3, dawn: 4 };

// 调试用：地址后加 #t=8 直接跳到第 8 秒
export const seek = +new URLSearchParams(location.hash.slice(1)).get('t') || 0;

export function arc(host, opt = {}) {
  const kind = host.dataset.arc, cv = host.querySelector('canvas'), mode = MODE[kind];
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.still });
  if (!gl) { host.classList.add('no-gl'); return null; }
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(h)); host.classList.add('no-gl'); return null; } gl.attachShader(pr, h); }
  gl.bindAttribLocation(pr, 0, 'q'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['R', 'D', 'T', 'I', 'HS', 'A', 'P', 'W', 'M', 'SD'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const still = opt.still || matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, D = 1, cap = 1.75, A = [0, 0, 1, 0], hot0 = 0, hot = 0, T = opt.t ?? (seek || (still ? 6 : 0)), last = 0, raf = 0, seen = true, next = T + 3.6, slow = 0, warm = 0;
  const ptr = { x: 0, y: 0, s: 0, d: 1, k: 0, want: 0 }, waves = new Float32Array(NW * 4); let wi = 0;
  const polar = (x, y) => { const X = x / H - A[0], Y = y / H - A[1], th = mode === 2 ? Math.atan2(-Y, -X) : Math.atan2(X, -Y); return [th * A[2], Math.hypot(X, Y) - A[2]]; };
  const push = (s, dt = 0, amp = 1) => { waves.set([s, T + dt, amp, 0], wi * 4); wi = (wi + 1) % NW; };
  // 链式反应：一处点燃，隔一段弧长再点燃下一处
  const chain = (s, amp = 1) => { push(s, 0, amp); for (const [ds, dt, k] of [[-0.42, 0.62, 0.6], [0.42, 0.62, 0.6], [0.86, 1.25, 0.38], [-0.86, 1.25, 0.38]]) push(s + ds, dt, amp * k); };

  const size = () => {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return; const d = opt.dpr ?? Math.min(devicePixelRatio || 1, cap);
    if (Math.round(r.width) === W && Math.round(r.height) === H && d === D) return;
    W = Math.round(r.width); H = Math.round(r.height); D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height);
    const cam = opt.cam ? opt.cam(W / H) : CAM[kind](W / H); A = [...cam.c, 0];
    if (mode === 1) hot0 = 0.7 * A[2]; else if (mode === 2) hot0 = polar(W * 0.66, H * cam.hot)[0]; else { hot0 = polar(W * cam.hot, 0)[0]; const X = W * cam.hot / H - A[0]; hot0 = Math.asin(Math.max(-1, Math.min(1, X / A[2]))) * A[2]; }
    const half = mode === 2 ? Math.asin(Math.min(1, Math.max(A[1], 1 - A[1]) / A[2])) : Math.asin(Math.max(-1, Math.min(1, (0 - A[0]) / A[2]))); A[3] = Math.abs(half) * A[2] + 0.02; hot = hot0; draw();
  };
  const draw = () => {
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.D, D); gl.uniform1f(u.T, T); gl.uniform1f(u.I, still ? 99 : T * (mode === 1 ? 0.95 : 1.35)); gl.uniform1f(u.HS, hot); gl.uniform4fv(u.A, A); gl.uniform3f(u.P, ptr.s, ptr.d, ptr.k); gl.uniform4fv(u.W, waves); gl.uniform1i(u.M, mode); gl.uniform1f(u.SD, opt.seed ?? 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tick = now => {
    raf = 0; if (!seen || document.hidden) return; const ms = now - last, dt = Math.min(0.05, ms / 1000 || 0.016); last = now; T += dt;
    if (ms < 200 && ++warm > 40 && warm < 400) { slow = slow * 0.95 + ms * 0.05; if (slow > 26 && cap > 0.8) { cap = Math.max(0.75, Math.min(D, cap) * 0.75); slow = 14; warm = 0; size(); } } // 帧率不够时自动降分辨率
    ptr.k += (ptr.want - ptr.k) * Math.min(1, dt * 5);
    const goal = hot0 + (ptr.want ? (ptr.s - hot0) * (mode === 1 ? 1 : 0.7) : Math.sin(T * 0.16) * 0.12); hot += (goal - hot) * Math.min(1, dt * 1.7);
    if (T > next && mode !== 2) { chain(mode === 1 ? (Math.random() - 0.5) * 6 * A[2] : hot0 + (Math.random() - 0.6) * 0.7, 0.7); next = T + 6 + Math.random() * 3; }
    draw(); opt.frame?.(dt, T, { W, H, A }); raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf && !still) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }).observe(host); document.addEventListener('visibilitychange', run);
  if (!still) {
    host.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(); [ptr.s, ptr.d] = polar(e.clientX - r.left, e.clientY - r.top); ptr.want = 1; });
    host.addEventListener('pointerleave', () => { ptr.want = 0; });
    host.addEventListener('click', e => { if (e.target.closest('a,button')) return; const r = cv.getBoundingClientRect(); chain(polar(e.clientX - r.left, e.clientY - r.top)[0], 1.15); next = T + 6; });
  }
  size(); run();
  return { push, polar, still, view: () => ({ W, H, A }) };
}
