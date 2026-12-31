// 加入我们首屏：一颗粒子从画面外飞来，撞上第一颗核，核裂成两半，放出的中子再去撞旁边的核，整片场逐级亮起，最后停在余温里。
// 核是在片元着色器里步进出来的实体（球被一道粗糙的断面切开），受热的断面会照亮邻近的核；火星、中子和来路都是（种子、时间）的函数，可以直接跳到任意时刻。
import { seek } from './arc.js';

const REST = 15, NB = 8; // REST：余温稳定下来的时刻，静止画面取这一帧。NB：逐像素计算光照的邻居数
const PAL = `const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);
vec3 ramp(float h){ vec3 c=mix(WINE,RED,smoothstep(.0,.30,h)); c=mix(c,ORG,smoothstep(.26,.58,h)); c=mix(c,APR,smoothstep(.56,.84,h)); return mix(c,CRM,smoothstep(.82,1.05,h)); }`;
// 相机：Z0 是距离，F 是焦距，C 是构图中心，RO 是随指针的轻微平移。长度单位是画布高度
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
uniform vec2 R,C,RO; uniform float D,T,F,Z0; ${PAL}
vec2 proj(vec3 p){ return C+F*((p.xy-RO)/(Z0-p.z)+RO/Z0); }
float zd(float z){ return clamp((Z0-z-1.)/130.,0.,1.); }`;

/* ——— 核 ——— st：温度、张开的角度、闪光、哪一半（0 为整颗） */
const NV = HEAD + `
layout(location=0) in vec4 c; layout(location=1) in vec4 n; layout(location=2) in vec4 st; layout(location=3) in vec4 a0; layout(location=4) in vec4 a1; layout(location=5) in vec4 amb; layout(location=6) in vec4 adir; layout(location=7) in vec4 t;
flat out vec3 cc,m,am,ad; flat out vec4 S; flat out ivec4 j0,j1; flat out vec2 sd; out vec2 s;
void main(){ float side=st.w,th=st.y; cc=c.xyz; m=vec3(0);
  if(side!=0.){ cc+=n.xyz*side*(sin(th)*.94+.012*step(.001,th))*c.w; m=normalize(-n.xyz*side*cos(th)+t.xyz*sin(th)); }
  S=st; sd=vec2(c.w,n.w); j0=ivec4(a0); j1=ivec4(a1); am=amb.rgb; ad=adir.xyz;
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; s=proj(cc)+q*(F*c.w/(Z0-cc.z)*1.10+2.5/(R.y*D)); gl_Position=vec4(s*2.*vec2(R.y/R.x,1.),0,1); }`;
const NF = HEAD + `
uniform sampler3D N3; uniform sampler2D ND; uniform vec4 HD;
flat in vec3 cc,m,am,ad; flat in vec4 S; flat in ivec4 j0,j1; flat in vec2 sd; in vec2 s; out vec4 o;
float ns(vec3 p){ p-=.5; vec3 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return texture(N3,(i+f+.5)/32.).r; }
float gR,gS; vec3 gK;
float rough(vec3 q){ return (ns(q*2.1/gR+gK)-.5)*.30+(abs(ns(q*4.7/gR+gK.yzx)-.5)-.22)*.26+(ns(q*12./gR+gK.zxy)-.5)*.055; }
float skin(vec3 q){ return length(q)-gR*.985+((ns(q*2.6/gR+gK.zxy)-.5)*.050+(ns(q*8./gR+gK)-.5)*.010)*gR; }
float face(vec3 q){ return dot(q,m)+gS*rough(q-m*dot(q,m))*gR; }
float sdf(vec3 q){ float d=skin(q); return gS==0.?d:max(d,face(q)); }
// 邻近的热核当作面光源；裂开之后光主要从缝里出来
vec3 light(vec3 P,vec3 N,vec3 V,int j,float spec){ vec4 e=texelFetch(ND,ivec2(j,1),0); if(e.w<.0005) return vec3(0); vec4 c=texelFetch(ND,ivec2(j,0),0),n=texelFetch(ND,ivec2(j,2),0);
  vec3 L=c.xyz-P; float d2=dot(L,L),d=sqrt(d2); vec3 l=L/d; float sa=clamp(c.w/d,0.,1.),nl=clamp((dot(N,l)+sa*.55)/(1.+sa*.55),0.,1.),k=dot(n.xyz,l),an=mix(1.,.25+1.1*sqrt(max(0.,1.-k*k)),n.w);
  vec3 r=reflect(-V,N),cr=dot(L,r)*r-L,h=normalize(normalize(L+cr*clamp(c.w*.55/length(cr),0.,1.))+V); float nh=max(dot(N,h),0.),dd=nh*nh*(.11-1.)+1.;
  return e.rgb*an*c.w*c.w/d2*(nl*nl*.016+.11/(dd*dd)*.10*clamp(dot(N,l)*4.+.6,0.,1.)*spec*.30); }
void main(){
  gR=sd.x; gS=S.w; gK=fract(sd.y*vec3(7.13,13.7,29.1))*32.;
  vec3 ro=vec3(RO,Z0),rd=normalize(vec3((s-C)/F-RO/Z0,-1.)),oc=ro-cc; float b=dot(oc,rd),dq=b*b-dot(oc,oc)+gR*gR*1.03; if(dq<0.) discard; dq=sqrt(dq);
  float t=-b-dq,t1=-b+dq,px=-b/(F*R.y*D),near=1e9,tn; bool hit=false;
  if(gS!=0.){ float k=dot(rd,m),h=dot(oc,m)-gR*.27; if(abs(k)<1e-4) k=1e-4; if(k>0.) t1=min(t1,-h/k); else t=max(t,-h/k); if(t>t1) discard; } tn=t; // 只走有石头的那一半
  for(int i=0;i<44;i++){ float d=sdf(oc+rd*t); if(d<px*.5){ hit=true; break; } if(d<near){ near=d; tn=t; } t+=max(d*.72,px*.4); if(t>t1) break; }
  float al=1.; if(!hit){ al=clamp(1.-(near-px*.5)/(px*1.2),0.,1.); if(al<=0.) discard; t=tn; }
  vec3 q=oc+rd*t,P=cc+q,V=-rd; vec2 e=vec2(1,-1)*max(px*.8,.0025*gR); vec3 N=normalize(e.xyy*sdf(q+e.xyy)+e.yyx*sdf(q+e.yyx)+e.yxy*sdf(q+e.yxy)+e.xxx*sdf(q+e.xxx));
  float cut=gS==0.?0.:smoothstep(-.012,.004,(face(q)-skin(q))/gR),ndv=max(dot(N,V),0.),x=S.x; vec3 col=vec3(0); float spec=mix(.55,1.,ns(q*21./gR+gK))*(1.-cut*.8);
  for(int k=0;k<4;k++) col+=light(P,N,V,j0[k],spec)+light(P,N,V,j1[k],spec);
  col+=am*(.45+.55*dot(N,ad))*.014; col*=.75+.5*ns(q*7./gR+gK.yzx); col+=vec3(.0105,.0092,.0086)*pow(1.-ndv,3.)*(.6+.8*max(N.y,0.))+vec3(.0016,.0014,.0014);
  col+=vec3(.052,.043,.038)*pow(max(dot(N,vec3(-.50,.78,.37))*.86+.14,0.),2.2)*(.55+.9*ns(q*5./gR+gK))/(1.+x*6.); // 还没点亮时的一道侧光，热起来就让位
  if(HD.w>0.){ vec3 L=HD.xyz-P; float d2=dot(L,L); col+=vec3(1.,.42,.17)*HD.w*max(dot(N,L)/sqrt(d2)*.8+.2,0.)/(d2+.03); } // 飞来的粒子照在石头上
  if(gS!=0.){ // 断面：凹处热、凸处先冷，外圈是不发热的石墨壳
    vec3 w=q/gR; w+=.16*(vec3(ns(w*3.3+gK),ns(w*3.3+gK.yzx+7.),ns(w*3.3+gK.zxy+13.))-.5)+.05*(vec3(ns(w*9.+gK),ns(w*9.+gK.yzx+7.),ns(w*9.+gK.zxy+13.))-.5); w=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*w+gK*.07;
    float hm=dot(q,m)/gR,rho=length(q-m*dot(q,m))/gR,deep=smoothstep(.12,-.15,hm),cool=smoothstep(1.02,.42,x),cl=ns(q*4.2/gR+gK)*.6+ns(q*9.5/gR+gK.yzx)*.4,r1=1.-abs(ns(w*4.6)*2.-1.),r2=1.-abs(ns(w.zxy*11.)*2.-1.);
    float h=x*(1.20-mix(.72,.98,cool)*pow(rho,1.9))*mix(1.,mix(.30,1.12,deep),mix(.55,1.,cool)); h+=x*.34*pow(r1,12.)*smoothstep(.40,.62,cl)+x*.13*pow(r2,9.); h*=mix(1.,.66+.60*ns(q*26./gR+gK.zxy),.45+.4*cool)*smoothstep(1.,.84,rho+(cl-.5)*.10); h=max(h,0.);
    vec3 em=ramp(h*.95)*pow(h,3.3)*5.2+RED*pow(x,3.)*.10;
    float dp=-hm,fd=max(-face(q),0.)/gR,v=abs(ns(q*3.4/gR+gK.yzx)-.5)*2.+abs(ns(q*8.3/gR+gK)-.5)*.6,vein=smoothstep(.13,.01,v+dp*.22)*exp(-fd*2.6)*x; // 断口附近的外壳有几道发亮的裂纹
    col=col*mix(1.,.35,cut)+mix(ramp(vein*.95)*pow(vein,2.2)*5.,em,cut)+ramp(x*.50*exp(-fd*6.))*pow(x,3.)*.55*exp(-fd*16.)*(1.-cut); }
  col+=ramp(min(1.1,S.z))*S.z*S.z*(3.*cut+.9*pow(1.-ndv,2.5));
  col=mix(col,INK,(1.-exp(-max(Z0-P.z-9.,0.)*.04))*(1.-clamp(dot(col,vec3(.6)),0.,.75))); gl_FragDepth=zd(P.z); o=vec4(col*al,al); }`;

/* ——— 光点 ——— 都画成沿运动方向拉长的圆点 */
const DOT = `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; out vec2 q; out vec3 col; flat out vec2 lr;
void put(vec2 A,vec2 B,float rad,vec3 c,float z,float thin){ float px=R.y*D,al=1.; if(rad<.62){ al=rad*rad/.3844; rad=.62; } vec2 d=(A-B)*px; float len=length(d); vec2 u=len>1e-3?d/len:vec2(1,0),k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float e=rad*2.4;
  q=vec2(k.x*(len*.5+e),k.y*e); lr=vec2(len*.5,rad); col=c*al/(1.+thin*len/rad); gl_Position=vec4(((A+B)*.5*px+u*q.x+vec2(-u.y,u.x)*q.y)/(R*D*.5),zd(z)*2.-1.,1); }`;
// 火星：每次裂变从断口喷出，减速、下沉、变冷，少数留下来当尘埃
const SV = HEAD + DOT + `
uniform sampler2D ND;
vec3 at(vec3 c,vec3 d,float v,float k,float u){ return c+d*v*(1.-exp(-k*u))/k+vec3(sin(a.x*40.+u*.11),sin(a.y*50.+u*.09)-(1.-exp(-u*.12)),0.)*.10*(1.-exp(-u*.35)); }
void main(){ gl_Position=vec4(2,2,2,1); int id=int(b.x); float tau=T-texelFetch(ND,ivec2(id,3),0).x; if(tau<=0.||tau>900.) return; vec4 c=texelFetch(ND,ivec2(id,0),0); vec3 n=texelFetch(ND,ivec2(id,2),0).xyz;
  float g=a.x*6.2832,z=a.y*2.-1.; vec3 r=vec3(sqrt(1.-z*z)*vec2(cos(g),sin(g)),z); r=normalize(r-n*dot(r,n)*.72); float v=(1.2+9.*pow(a.z,3.))*c.w,k=mix(1.5,3.4,a.w); vec3 f=c.xyz+r*c.w*.55,p1=at(f,r,v,k,tau),p0=at(f,r,v,k,max(0.,tau-.022)); if(p1.z>Z0-1.2) return;
  float x=exp(-tau/mix(.35,2.6,pow(fract(a.w*7.7),2.))),keep=step(.80,fract(a.z*31.))*.30*(.6+.4*sin(T*.5+a.x*90.)),big=pow(fract(a.y*17.3),12.);
  put(proj(p1),proj(p0),min((.0030+.0075*big)*F/(Z0-p1.z)*R.y*D,2.6*D),ramp(.16+.95*x+keep*.6)*(x*2.4+keep*.55)*smoothstep(0.,.04,tau)*2.2*exp(-max(Z0-p1.z-9.,0.)*.03),p1.z,.12); }`;
// 中子：从一颗核飞到下一颗核，一闪而过，不留线
const EV = HEAD + DOT + `
void main(){ gl_Position=vec4(2,2,2,1); float u=(T-a.w)/(b.w-a.w); if(u<=0.||u>=1.35) return; float h=min(u,1.),w=max(0.,u-min(.55,1.6/length(b.xyz-a.xyz))); if(w>=h) return; vec3 p=mix(a.xyz,b.xyz,h),e=mix(a.xyz,b.xyz,w); if(max(p.z,e.z)>Z0-1.) return;
  put(proj(p),proj(e),.009*F/(Z0-p.z)*R.y*D,ramp(.95)*1.6*(1.-smoothstep(1.,1.35,u)),p.z,0.); }`;
// 来的那一颗：沿途的火星慢慢冷掉，留下一条来路
const IV = HEAD + DOT + `
uniform vec3 P0,P1,P2; uniform vec2 TT; uniform float U;
void main(){ gl_Position=vec4(2,2,2,1); float u=pow(a.x,.8),tau=T-mix(TT.x,TT.y,u); if(tau<0.) return; float sp=(.006+.16*pow(a.y,7.)*(1.-exp(-tau*.8)))*(1.+1.2*(1.-exp(-tau*.25))),g=a.z*6.2832; vec3 p=mix(mix(P0,P1,u),mix(P1,P2,u),u)+vec3(-.1*u,cos(g),sin(g))*sp; if(p.z>Z0-.8) return;
  float x=exp(-tau/mix(.25,1.5,a.w*a.w)),k=.34*pow(fract(a.w*9.3),2.)*(.22+.78*u*u),big=pow(fract(a.y*23.),10.); vec2 s=proj(p); put(s,s,(.0030+.009*big)*F/(Z0-p.z)*R.y*D,ramp(.22+.85*x+k)*(x*2.2+k*1.2)*U*smoothstep(0.,.05,u),p.z,0.); }`;
const DF = `#version 300 es
precision highp float; in vec2 q; in vec3 col; flat in vec2 lr; out vec4 o;
void main(){ float x=max(abs(q.x)-lr.x,0.),k=smoothstep(4.,9.,lr.x/lr.y),h=mix(1.,clamp(q.x/lr.x*.5+.5,0.,1.),k),w=lr.y*mix(.35,1.,h); o=vec4(col*exp(-(x*x+q.y*q.y)/(w*w)*1.15)*h*h*h*mix(1.,3.,k),0); }`;

/* ——— 辉光与色调 ——— */
const PV = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1); u=p*.5+.5; gl_Position=vec4(p,0,1); }`;
const DOWN = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 E; in vec2 u; out vec4 o; vec3 t(float x,float y){ return min(texture(S,u+vec2(x,y)*E).rgb,vec3(60.)); }
void main(){ o=vec4((t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.)+t(0.,0.))*.125+(t(-2.,-2.)+t(2.,-2.)+t(-2.,2.)+t(2.,2.))*.03125+(t(0.,-2.)+t(0.,2.)+t(-2.,0.)+t(2.,0.))*.0625,1); }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 E; in vec2 u; out vec4 o; vec3 t(float x,float y){ return texture(S,u+vec2(x,y)*E).rgb; }
void main(){ o=vec4((t(0.,0.)*4.+(t(-1.,0.)+t(1.,0.)+t(0.,-1.)+t(0.,1.))*2.+t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))/16.,1); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D S,B; in vec2 u; out vec4 o; ${PAL}
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
void main(){ vec3 c=texture(S,u).rgb+texture(B,u).rgb*vec3(1.,.56,.44)*.040; c=min(c,INK)+1.-exp(-max(c-INK,0.)*1.15); float f=smoothstep(0.,.14,u.y)*smoothstep(1.,.93,u.y); c=mix(INK,c,f);
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); o=vec4(c+(h21(gl_FragCoord.xy)-.5)*.016*f,1); }`;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map(v => v * k), norm = a => mul(a, 1 / (Math.hypot(...a) || 1)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const TONES = [[.156, .006, .0176], [.672, .0075, .0343], [1, .2747, .0212], [1, .6445, .4233], [1, .8714, .7157]], STOPS = [[0, .3], [.26, .58], [.56, .84], [.82, 1.05]];
const ramp = h => STOPS.reduce((c, [a, b], i) => { const k = step(a, b, h); return c.map((v, j) => v + (TONES[i + 1][j] - v) * k); }, TONES[0]);
const Z0 = 9, HIT = 1.7;

// 场：第一颗核是主角，几颗陪衬摆好位置，其余往远处铺成一条地平线
function field(r) {
  const at = (x, y, z, R) => ({ c: [x, y, z], r: R }), all = [at(0, 0, 0, 1.3), at(4.25, 1.85, -4.8, .95), at(3.9, -2.75, -8.5, .8), at(1.2, 4.1, -14, .85), at(-.6, -4.1, -11, .75)];
  for (let k = 0; k < 24000 && all.length < 200; k++) {
    const z = -27 - 110 * r() ** 1.05, d = Z0 - z, x = (r() * 2 - 1.2) * d * .88, y = -1.1 - .052 * z + .095 * x + (r() + r() + r() - 1.5) * (.4 + d * .062), R = .6 + .55 * r();
    if (!all.some(o => dist(o.c, [x, y, z]) < (o.r + R) * 1.75)) all.push(at(x, y, z, R));
  }
  all.forEach((o, i) => {
    o.n = i ? norm([r() - .5, r() - .5, (r() - .5) * .6]) : norm([-.8, .6, .05]); const t = i ? [(r() - .5) * 1.1, (r() - .5) * 1.1, .75] : [-.30, -.28, .86]; o.t = norm(sub(t, mul(o.n, dot(o.n, t))));
    const w = r(); Object.assign(o, { seed: r(), open: i ? .16 + .34 * r() : .47, rest: i ? (i < 6 ? .31 : .26) + .18 * w * w + (w > .88 ? .10 : 0) : .70, hit: 1e9, next: 1e9, lit: false });
    const near = all.map((p, j) => [p === o ? 0 : p.r * p.r / dist(p.c, o.c) ** 2, j]).sort((a, b) => b[0] - a[0]); o.near = near.slice(0, NB).map(p => p[1]); o.far = near.slice(NB, 40);
  });
  return all;
}
// 反应：按到达先后推进。每颗核裂开后放出两三个中子，飞向附近还没裂的核；有的飞空了，所以总有几颗没亮
function react(all, first, t0, r) {
  const seen = new Set(), queue = [[t0, first]], paths = []; for (const o of all) o.next = 1e9;
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]); const [t, i] = queue.shift(), o = all[i]; if (seen.has(i)) continue; seen.add(i); o.next = t;
    const near = all.map((p, j) => [dist(p.c, o.c), j]).filter(([d, j]) => !seen.has(j) && d < 26).sort((a, b) => a[0] - b[0]).slice(0, 7), n = seen.size === 1 ? 5 : 2 + (r() < .5);
    for (let k = 0; k < n && near.length; k++) { const [d, j] = near.splice(Math.floor(r() ** 1.5 * near.length), 1)[0]; if (r() < .34 && seen.size > 6) continue; const go = t + .06 + .22 * r(), end = go + d / (10 + 6 * r() + d * 1.5 + (Z0 - o.c[2]) * .55); paths.push(...o.c, go, ...all[j].c, end); queue.push([end, j]); }
  }
  return new Float32Array(paths);
}

// 本页脚本入口：首屏，加上“有”字滚到时点亮、复制邮箱
export function join(host) {
  const have = document.querySelector('.jr-have'), copy = document.querySelector('[data-jr-copy]'), say = copy.querySelector('span'), rest = say.textContent; let timer;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { have.toggleAttribute('data-dim', true); new IntersectionObserver(([e], io) => { if (e.isIntersecting) { have.toggleAttribute('data-dim', false); io.disconnect(); } }, { threshold: .55 }).observe(have); }
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.jrCopy); say.textContent = copy.dataset.ok; } catch { say.textContent = copy.dataset.fail; } clearTimeout(timer); timer = setTimeout(() => { say.textContent = rest; }, 1800); });
  fission(host);
}

function fission(host) {
  const cv = host.querySelector('canvas'), again = host.querySelector('[data-again]'), fail = () => host.classList.add('no-gl');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return fail();
  const make = (v, f) => { const p = gl.createProgram(), u = {}; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u, ok: gl.getProgramParameter(p, gl.LINK_STATUS) }; };
  const nucleus = make(NV, NF), spark = make(SV, DF), neutron = make(EV, DF), trail = make(IV, DF), down = make(PV, DOWN), up = make(PV, UP), post = make(PV, POST); if (![nucleus, spark, neutron, trail, down, up, post].every(p => p.ok)) return fail();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let z = 20260814; const r = () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; };

  // ——— 数据 ———
  const noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, noise); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(32 ** 3).map(() => r() * 256)); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_' + k], gl.LINEAR);
  const all = field(r), N = all.length, order = all.map((_, i) => i).sort((a, b) => all[a].c[2] - all[b].c[2]);
  const data = new Float32Array(N * 16), info = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, info); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, N, 4); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.NEAREST);
  all.forEach((o, i) => data.set([...o.c, o.r], i * 4));
  const vao = (list, usage = gl.STATIC_DRAW) => { const v = gl.createVertexArray(), bufs = []; gl.bindVertexArray(v); let loc = 0; for (const [arr, n] of list) { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, usage); for (let i = 0; i < n / 4; i++, loc++) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, n * 4, i * 16); gl.vertexAttribDivisor(loc, 1); } } return { v, bufs }; };
  const body = new Float32Array(N * 64), bodies = vao([[body, 32]], gl.DYNAMIC_DRAW), seeds = [], ids = []; all.forEach((o, i) => { for (let n = i ? Math.round(Math.max(8, 760 / (Z0 - o.c[2]))) : 760; n--;) { seeds.push(r(), r(), r(), r()); ids.push(i, 0, 0, 0); } });
  const sparks = vao([[new Float32Array(seeds), 4], [new Float32Array(ids), 4]]), way = 5200, trails = vao([[new Float32Array(way * 4).map(() => r()), 4]]), none = gl.createVertexArray();
  let paths = react(all, 0, HIT, r); const flights = vao([[paths, 8]], gl.DYNAMIC_DRAW);
  const from = { P0: [-7.5, -.5, 3.2], P1: [-2.4, -1.3, 1.9], P2: [-.1, -.1, .55] }; let runs = [{ ...from, t0: HIT, end: 1e9 }];

  // ——— 画布 ———
  let W = 0, H = 0, D = 1, cap = 1.5, F = 1, C = [0, 0], main, mips = [], T = still ? REST : seek || .86, stop = REST + 6; const eye = [0, 0], want = [0, 0];
  const target = (w, h, deep) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let b; if (deep) { b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, b); } return { t, f, b, w, h }; };
  const size = () => {
    const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, cap), w = Math.round(b.width), h = Math.round(b.height); if (!w || !h || (w === W && h === H && d === D)) return; W = w; H = h; D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    for (const m of [main, ...mips]) if (m) { gl.deleteTexture(m.t); gl.deleteFramebuffer(m.f); if (m.b) gl.deleteRenderbuffer(m.b); } main = target(cv.width, cv.height, true); mips = []; for (let x = cv.width, y = cv.height; mips.length < 7 && Math.min(x, y) > 8;) mips.push(target(x = Math.ceil(x / 2), y = Math.ceil(y / 2)));
    const a = W / H; if (a > 1.05) { const k = Math.min(1, .55 + .45 * (a - 1.05) / .55); F = 1.95 * k; C = [a * .205, -.06 - (1 - k) * .30]; } else { F = Math.min(1.35, 2.05 * a); C = [a * .09, Math.max(-.22, -.5 + F * .255)]; }
    draw();
  };
  const draw = () => {
    if (!main) return;
    for (const o of all) if (T >= o.next) { o.lit = o.hit < 1e8; o.hit = o.next; o.next = 1e9; }
    const glow = all.map((o, i) => { // 温度、张角、闪光，以及照给别人的光
      const u = T - o.hit, on = u > 0; o.x = on ? o.rest + (1.12 - o.rest) * Math.exp(-u / 1.9) : 0; o.th = !on ? 0 : o.lit ? o.open * (1 + .12 * Math.exp(-u * 1.2) * (1 - Math.exp(-u * 9))) : o.open * (1 - Math.exp(-u * 1.5)) * (1 - .35 * Math.exp(-u * .5)); o.fl = on ? 1.15 * Math.exp(-u / .16) : 0;
      const e = 30 * o.x ** 3.2 * (.25 + 1.6 * o.th) + 34 * o.fl ** 2, c = mul(ramp(Math.min(.8, o.x * .9 + o.fl)), e); data.set([...c, e], (N + i) * 4); data.set([...o.n, on ? .8 : 0], (2 * N + i) * 4); data[(3 * N + i) * 4] = on ? o.hit : 1e9; return c; });
    gl.bindTexture(gl.TEXTURE_2D, info); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 4, gl.RGBA, gl.FLOAT, data);
    let n = 0; for (const i of order) { // 从远到近；远处的光合成一个方向
      const o = all[i], am = [0, 0, 0], ad = [0, 1e-6, 0]; for (const [w, j] of o.far) { const c = glow[j]; if (c[0] < .001) continue; const d = norm(sub(all[j].c, o.c)); for (let k = 0; k < 3; k++) { am[k] += c[k] * w; ad[k] += d[k] * c[0] * w; } }
      for (const side of o.th > 0 ? [-1, 1] : [0]) body.set([...o.c, o.r, ...o.n, o.seed, o.x, o.th, o.fl, side, ...o.near, ...am, 0, ...norm(ad), 0, ...o.t, 0], 32 * n++);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, bodies.bufs[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, body.subarray(0, n * 32));
    const use = p => { const u = p.u; gl.useProgram(p.p); gl.uniform2f(u.R, W, H); gl.uniform1f(u.D, D); gl.uniform1f(u.T, T); gl.uniform1f(u.F, F); gl.uniform1f(u.Z0, Z0); gl.uniform2f(u.C, ...C); gl.uniform2f(u.RO, ...eye); gl.uniform1i(u.N3, 0); gl.uniform1i(u.ND, 1); return u; };
    const quads = (o, n) => { gl.bindVertexArray(o.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, info); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, noise);
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.f); gl.viewport(0, 0, main.w, main.h); gl.depthMask(true); gl.clearColor(.0056, .0061, .0070, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); {
      const w = runs.at(-1), k = Math.min(1, Math.max(0, (T - w.t0 + 1.2) / 1.2)), at = [0, 1, 2].map(j => (1 - k) ** 2 * w.P0[j] + 2 * k * (1 - k) * w.P1[j] + k * k * w.P2[j]), o = all[w.i || 0], d = sub(at, o.c), far = Math.hypot(...d) / (o.r * 1.1); if (far < 1) at.forEach((_, j) => { at[j] = o.c[j] + d[j] / far; }); // 贴到石头时光停在表面外
      gl.uniform4f(use(nucleus).HD, ...at, k > 0 ? .085 * Math.min(1, k * 4) * Math.exp(-Math.max(0, T - w.t0) * 9) : 0); quads(bodies, n);
    }
    gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); use(neutron); quads(flights, paths.length / 8); use(spark); quads(sparks, ids.length / 4);
    for (const w of runs) { const u = use(trail); for (const k of ['P0', 'P1', 'P2']) gl.uniform3f(u[k], ...w[k]); gl.uniform2f(u.TT, w.t0 - 1.2, w.t0); gl.uniform1f(u.U, Math.exp(-Math.max(0, T - w.end) * 1.6)); quads(trails, way); }
    // 辉光：逐级缩小，再逐级叠回来
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(none);
    const pass = (p, src, dst) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : cv.width, dst ? dst.h : cv.height); gl.useProgram(p.p); gl.bindTexture(gl.TEXTURE_2D, src.t); if (p.u.E) gl.uniform2f(p.u.E, 1 / src.w, 1 / src.h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    mips.forEach((m, i) => pass(down, i ? mips[i - 1] : main, m)); gl.enable(gl.BLEND); for (let i = mips.length - 1; i > 0; i--) pass(up, mips[i], mips[i - 1]); gl.disable(gl.BLEND);
    gl.useProgram(post.p); gl.uniform1i(post.u.S, 0); gl.uniform1i(post.u.B, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mips[0].t); gl.activeTexture(gl.TEXTURE0); pass(post, main, null);
  };

  // ——— 时间 ——— 余温稳定后停下来，不再占用显卡；有新的撞击或指针移动时再继续
  let raf = 0, last = 0, seen = true, slow = 14, warm = 0;
  const tick = now => {
    raf = 0; if (!seen || document.hidden) return; const ms = now - last, dt = Math.min(.05, ms / 1000 || .016); last = now; T += dt * Math.min(1, (stop - T) / 2); again?.toggleAttribute('data-on', T > stop - 14);
    if (ms < 180 && ++warm > 10) { slow = slow * .88 + Math.min(ms, 90) * .12; if (slow > 25 && cap > .62) { cap = Math.max(.6, Math.min(cap, D) * .76); slow = 14; warm = 0; size(); } } // 帧率不够时降低分辨率
    let move = 0; for (const i of [0, 1]) { const d = want[i] - eye[i]; eye[i] += d * Math.min(1, dt * 2.2); move += Math.abs(d); }
    draw(); if (stop - T > .02 || move > .002) raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf && !still && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  // 再撞一次：从画面外飞向选中的那颗核
  const strike = i => {
    const w = runs.at(-1); if (still || T < w.t0 + 3) return; const o = all[i], t0 = T + 1.2; w.end = T; runs = [w, { P0: from.P0, P1: mul(from.P1, 1).map((v, k) => k === 2 ? Math.min(1.9, (o.c[2] + from.P0[2]) / 2 + .3) : v + o.c[k] * .5), P2: o.c.map((v, k) => v + from.P2[k] * o.r), t0, end: 1e9, i }];
    paths = react(all, i, t0, r); gl.bindBuffer(gl.ARRAY_BUFFER, flights.bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, paths, gl.DYNAMIC_DRAW); stop = t0 + REST + 4; again?.removeAttribute('data-on'); run();
  };
  new ResizeObserver(size).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(host); document.addEventListener('visibilitychange', run);
  cv.addEventListener('webglcontextlost', () => { seen = false; fail(); });
  if (!still) {
    host.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const b = cv.getBoundingClientRect(); want[0] = ((e.clientX - b.left) / b.width - .5) * .7; want[1] = (.5 - (e.clientY - b.top) / b.height) * .4; run(); });
    host.addEventListener('pointerleave', () => { want[0] = want[1] = 0; run(); });
    host.addEventListener('click', e => { if (e.target.closest('a,button')) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left - W / 2) / H, y = (H / 2 - e.clientY + b.top) / H; let hit = 0, best = 1e9; all.forEach((o, i) => { const k = F / (Z0 - o.c[2]), d = Math.hypot(C[0] + o.c[0] * k - x, C[1] + o.c[1] * k - y) / Math.max(o.r * k, .03); if (d < best) { best = d; hit = i; } }); strike(hit); });
    again?.addEventListener('click', () => strike(0));
  }
  size(); run();
}
