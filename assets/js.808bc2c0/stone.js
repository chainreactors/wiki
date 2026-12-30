// 底石：一座用四百多块石头垒起来的塔，全部压在最底下一块发光的小石头上，光只从那块石头来。
// 光照只在尺寸变化时逐像素求一次交（分几十帧累积，越来越干净），之后每帧只是把结果调暗调亮，开销很小。
// 滚到“失守”那段，底石熄灭，塔从下往上逐层变暗；再往下，底石重新点亮，光一层层爬回去。

// ——— 塔的形状：固定随机种子，构建时 guardian.mjs 也用它画没有脚本时的静止画面 ———
export function tower() {
  let z = 4111; const R = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; };
  const rows = [{ y: 0, h: 0.17, yaw: 0.06, box: [[0, 0.085, 0, 0.1, 0.085, 0.1]] }]; let y = 0.17, wide = 0.6;
  for (let r = 1; y < 3.7; r++) {
    const grow = Math.min(1, y / 1.15), h = r < 3 ? 0.085 + 0.03 * r : 0.065 + 0.15 * R() ** 1.5, aim = 0.55 + 1.95 * Math.sin(grow * Math.PI / 2) ** 1.15;
    wide += (aim - wide) * 0.6; const w = Math.max(0.55, wide * (0.86 + 0.3 * R())), d = (0.42 + 0.60 * w) * (0.9 + 0.2 * R()), ox = (R() - 0.5) * 0.16 * grow, oz = (R() - 0.5) * 0.12 * grow, yaw = (R() - 0.5) * 0.13;
    const cut = (len, n) => { const c = Array.from({ length: n }, () => 0.55 + R()), s = c.reduce((a, b) => a + b); let x = -len / 2; return c.map(v => { const e = [x, x + len * v / s]; x = e[1]; return e; }); };
    const box = []; for (const [z0, z1] of cut(d, Math.max(1, Math.round(d / 0.62)))) for (const [x0, x1] of cut(w, Math.max(1, Math.round(w / (0.3 + 0.4 * R()))))) {
      const out = Math.abs(x0 + x1) / w > 0.5 && y > 0.6; if (out && R() < 0.07) continue;
      const push = () => 0.05 * (R() - 0.35) * grow, a = x0 + 0.004 - (x0 < -w / 2 + 0.01 ? push() : 0), b = x1 - 0.004 + (x1 > w / 2 - 0.01 ? push() : 0), c = z0 + 0.004 - (z0 < -d / 2 + 0.01 ? push() : 0), e = z1 - 0.004 + (z1 > d / 2 - 0.01 ? push() : 0), t = h * (0.93 + 0.06 * R());
      box.push([ox + (a + b) / 2, y + t / 2, oz + (c + e) / 2, (b - a) / 2, t / 2, (e - c) / 2]);
    }
    rows.push({ y, h, yaw, box }); y += h + 0.006;
  }
  return rows;
}
// 机位：眼睛贴近地面往上看。画面坐标以高度为单位，原点在正中
export const EYE = { r: 4, y: 0.24, yaw: 0.5, f: 1.35 };
export const FRAME = { wide: { x: 0.415, y: -0.175, z: 1.08 }, tall: { x: 0.02, y: -0.155, z: 1.62 } };

const PAL = `const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);`;
const TRI = `#version 300 es
void main(){ gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1); }`;
const BAKE = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D B,L; uniform vec2 RS; uniform vec3 C; uniform float D,SN; uniform int NR; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; ${PAL}
uint sd; float rnd(){ sd=sd*747796405u+2891336453u; uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u; return float((w>>22u)^w)/4294967296.; }
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.3+7.)*.28+vn(p*5.1+3.)*.22; }
// L：每层一行 [包围盒中心, 起点][包围盒半长, 块数][层底 y, 层高, 转角]；B：每块石头两格 [中心, 随机数][半长]
bool slab(vec3 k,vec3 m,vec3 h,out float u,out vec3 a){ a=-m*k-abs(m)*h; vec3 b=-m*k+abs(m)*h; u=max(max(a.x,a.y),a.z); float v=min(min(b.x,b.y),b.z); return u<v&&v>1e-4; }
float hit(vec3 ro,vec3 rd,int from,float mx,bool any,out int id,out int rw,out vec3 n){
  float t=mx; id=-1; rw=-1; n=vec3(0);
  for(int r=from;r<NR;r++){ vec4 a0=texelFetch(L,ivec2(0,r),0),a1=texelFetch(L,ivec2(1,r),0),a2=texelFetch(L,ivec2(2,r),0); float s=sin(a2.z),c=cos(a2.z); mat2 q=mat2(c,s,-s,c); vec3 o=ro,d=rd; o.xz=q*o.xz; d.xz=q*d.xz; vec3 m=1./d,a; float u;
    if(!slab(o-a0.xyz,m,a1.xyz,u,a)||u>t) continue; int s0=int(a0.w),k=int(a1.w);
    for(int i=s0;i<s0+k;i++){ if(slab(o-texelFetch(B,ivec2(i,0),0).xyz,m,texelFetch(B,ivec2(i,1),0).xyz,u,a)&&u<t&&u>1e-4){ if(any) return 0.; t=u; id=i; rw=r; n=-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz); n.xz=transpose(q)*n.xz; } } }
  return any?1.:t; }
vec3 stoneAt(){ return vec3((rnd()-.5)*.2,rnd()*.17,(rnd()-.5)*.2); }
float direct(vec3 q,vec3 n){ vec3 p=stoneAt(),l=p-q; float d=length(l); l/=d; float nl=dot(n,l); if(nl<=0.) return 0.; int i,r; vec3 m; return nl/(d*d*1.5+.03)*hit(q,l,1,d-.01,true,i,r,m); }
float pool(vec3 q){ float r=dot(q.xz,q.xz); return .085/pow(r+.012,1.5)*.10; } // 地面在底石旁边有多亮
vec3 dirn(vec3 n){ float a=6.2832*rnd(),z=2.*rnd()-1.,s=sqrt(1.-z*z); return normalize(n*1.001+vec3(s*cos(a),z,s*sin(a))); }
// 层缝：光从石缝里断断续续漏出来，越高越少
float seam(int r,float s){ if(r<1||r>=NR) return 0.; float y=texelFetch(L,ivec2(2,r),0).x,w=vn(vec2(s*1.9+float(r)*17.,float(r)*3.7)),v=vn(vec2(s*5.,float(r)*9.1)); return smoothstep(.54+.05*y,1.02,w*.86+v*.16+.28*exp(-y*2.4))*exp(-y*.26); }
void main(){
  sd=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(SN)*26699u+1u; rnd(); rnd();
  vec2 p=((gl_FragCoord.xy-.5+vec2(rnd(),rnd()))/(RS*D)-.5)*vec2(RS.x/RS.y,1.)-C.xy; float cy=cos(${EYE.yaw}),sy=sin(${EYE.yaw});
  vec3 ri=vec3(cy,0,sy),fw=vec3(-sy,0,cy),ro=-fw*${EYE.r.toFixed(1)}+vec3(0,${EYE.y},0),rd=normalize(ri*p.x*C.z+vec3(0,1,0)*p.y*C.z+fw*${EYE.f}); o0=vec4(0); o1=vec4(0,0,0,1);
  int id,rw; vec3 n; float t=hit(ro,rd,0,1e9,false,id,rw,n),tg=-ro.y/rd.y; bool gr=tg>0.&&tg<t; vec3 q=ro+rd*(gr?tg:t);
  if(!gr&&id<0) return; if(!gr&&rw==0){ vec2 w=vec2(dot(q,ri),q.y); o1.b=(abs(dot(n,ri))>.6?.42:1.)*(.72+.42*fbm(w*26.)-.16*vn(w*70.))*mix(1.12,.86,clamp(q.y/.17,0.,1.)); return; }
  if(gr){ // 地面：磨过的石板，映出底石和塔底
    float g=.55+.6*fbm(q.xz*vec2(5.,5.)); vec3 c=mix(ORG,APR,.42)*min(direct(q+vec3(0,1e-3,0),vec3(0,1,0)),30.)*g*.42; vec3 rf=normalize(reflect(rd,vec3(0,1,0))+vec3(rnd()-.5,rnd()*.4,rnd()-.5)*(.06+.30*fbm(q.xz*9.)+.10*length(q.xz))); int i2,r2; vec3 m; float u=hit(q+vec3(0,1e-3,0),rf,0,1e9,false,i2,r2,m); float fr=.05+.55*pow(1.-max(-rd.y,0.),5.);
    if(r2==0) c+=mix(ORG,CRM,.50)*2.6*fr; else if(r2>0){ vec3 z=q+rf*u; c+=mix(RED,ORG,.30)*fr*.26*exp(-z.y*2.6-dot(q.xz,q.xz)*.35); }
    o0=vec4(c*exp(-dot(q.xz,q.xz)*.055),.02+.05*min(1.,length(q.xz))); return; }
  vec4 b0=texelFetch(B,ivec2(id,0),0),b1=texelFetch(B,ivec2(id,1),0),w0=texelFetch(L,ivec2(2,rw),0); float lv=(float(rw)+(b0.w-.5)*1.6)/float(NR-1);
  vec2 uv=abs(n.y)>.5?q.xz:(abs(dot(n,ri))>.6?vec2(dot(q,fw),q.y):vec2(dot(q,ri),q.y)); uv+=b0.w*13.; float e=.004,f0=fbm(uv*19.)*.62+vn(uv*110.)*.38,fx=fbm((uv+vec2(e,0))*19.)*.62+vn((uv+vec2(e,0))*110.)*.38-f0,fy=fbm((uv+vec2(0,e))*19.)*.62+vn((uv+vec2(0,e))*110.)*.38-f0;
  vec3 tx=abs(n.y)>.5?vec3(1,0,0):normalize(cross(vec3(0,1,0),n)),ty=cross(n,tx),bn=normalize(n-(tx*fx+ty*fy)*1.5); float al=(.22+.95*f0*f0+.25*vn(uv*3.1))*(.45+.85*b0.w); q+=n*1.5e-3;
  float li=min(direct(q,bn),22.); vec3 c=mix(ORG,APR,.42)*li*al*.80;
  // 一次反弹：多半照到被底石打亮的地面，石块之间自然互相遮挡
  vec3 gi=vec3(0); for(int k=0;k<2;k++){ vec3 d=dirn(bn); int i2,r2; vec3 m; float u=hit(q,d,0,1e9,false,i2,r2,m),ug=d.y<0.?-q.y/d.y:1e9; if(ug<u){ vec3 z=q+d*ug; gi+=mix(RED,ORG,.62)*min(pool(z),5.)*.9; } else if(r2==0) gi+=ORG*.8; else if(r2>0){ vec3 z=q+d*u; gi+=mix(WINE,RED,.8)*.16*exp(-z.y*1.35); } }
  c+=gi*.80*al*1.25; c+=mix(RED,ORG,.12)*al*(n.y<-.5?.050:.018)*exp(-q.y*.75);
  // 漏光：贴着上下两道层缝，照亮缝边一小条石面
  float sp=dot(q,tx)*1.7+b0.w*.6,m0=max(q.y-w0.x,0.),m1=max(w0.x+w0.y-q.y,0.); vec2 lk=vec2(0); if(abs(n.y)<.5){ float s0=seam(rw,sp),s1=seam(rw+1,sp); lk=s0*vec2(exp(-m0/.0045),.010/(m0+.012))+s1*vec2(exp(-m1/.0035),.005/(m1+.012)); }
  else if(n.y<-.5) lk.y=seam(rw,sp)*.30*exp(-length(q.xz)*.3);
  c+=mix(RED,ORG,.50)*lk.y*al*1.15; o1.g=lk.x*(.35+1.2*vn(uv*34.)*vn(uv*90.+5.)*1.8);
  o0=vec4(c,lv); o1.r=al*(.35+.65*max(0.,dot(bn,normalize(-ri*.8+vec3(0,.45,0)-fw*.35))))*exp(-q.y*.12);
}`;
const HEAD = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 P; out vec4 o;`;
const DOWN = HEAD + `void main(){ vec2 u=gl_FragCoord.xy*P,e=P*.5; o=vec4((texture(S,u).rgb*4.+texture(S,u+e).rgb+texture(S,u-e).rgb+texture(S,u+vec2(e.x,-e.y)).rgb+texture(S,u+vec2(-e.x,e.y)).rgb)/8.,1); }`;
const UP = HEAD + `void main(){ vec2 u=gl_FragCoord.xy*P,e=P; vec3 c=texture(S,u).rgb*4.; c+=(texture(S,u+vec2(e.x,0)).rgb+texture(S,u-vec2(e.x,0)).rgb+texture(S,u+vec2(0,e.y)).rgb+texture(S,u-vec2(0,e.y)).rgb)*2.; c+=texture(S,u+e).rgb+texture(S,u-e).rgb+texture(S,u+vec2(e.x,-e.y)).rgb+texture(S,u+vec2(-e.x,e.y)).rgb; o=vec4(c/16.,1); }`;
// 打光：X 是熄灭爬到的高度，Y 是重新点亮爬到的高度，P 是底石自己的亮度
const LIGHT = `#version 300 es
precision highp float; uniform sampler2D A,G; uniform vec2 R; uniform float T,X,Y,P; out vec4 o; ${PAL}
float n1(float x){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(fract(sin(i*127.1)*43758.5),fract(sin((i+1.)*127.1)*43758.5),f); }
void main(){ vec2 u=gl_FragCoord.xy/R; vec4 a=texture(A,u),g=texture(G,u); float k=max(g.a,1.); a/=k; g/=k; float cov=max(a.a,1e-4),s=a.a;
  float off=smoothstep(-.045,.02,X-s),on=smoothstep(-.09,.02,Y-s),lit=1.-off*(1.-on),lead=1.-smoothstep(-.02,.02,X-s-.02)*(1.-smoothstep(-.05,.02,Y-s+.05)),crest=off*exp(-pow((Y-s)/.05,2.))*step(-.09,Y),burn=(1.-on)*exp(-pow((X-s-.01)/.022,2.))*step(.001,X);
  float br=1.+.05*(n1(T*.55)-.5)+.03*sin(T*.8), fl=.80+.4*n1(T*.35+s*40.+u.x*9.); float near=step(s,.075); lit=mix(lit,P,near); lead=mix(lead,P,near);
  vec3 c=a.rgb*lit*br*(1.+crest*1.1)+a.rgb*vec3(.40,.05,.06)*burn;
  c+=(mix(ORG,APR,.45)*g.g*2.3*lead*fl)*(1.+crest*1.6); c+=mix(WINE,RED,.12)*g.r*mix(.090,.030,lit); // 暗下去以后，只剩一点酒红色的轮廓光
  c+=g.b*mix((RED*.16+ORG*.012)*(.55+.9*n1(u.x*R.x*.06+T*.2)*n1(u.y*R.y*.05-T*.1)),mix(mix(ORG,APR,.35)*.9,CRM*1.35,smoothstep(.25,1.05,g.b)),P)*mix(1.,1.45,P)*br; o=vec4(c,1); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D S,BL; uniform vec2 R; uniform float D,T,Q; uniform vec2 V; uniform vec4 N; out vec4 o; ${PAL}
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
void main(){ vec2 u=gl_FragCoord.xy/(R*D); vec3 c=texture(S,u).rgb+texture(BL,u).rgb*vec3(1.,.62,.54)*.115; vec2 h=(u-.5)*vec2(R.x/R.y,1.)-N.xy; float d=length(h)/N.z; c+=(CRM*.55*exp(-d*d*1.6)+ORG*.34*exp(-d*.95)+RED*.10*exp(-d*.36))*N.w; c=1.-exp(-c*1.75*Q); c*=smoothstep(1.,V.x,u.y)*smoothstep(0.,V.y,u.y); // 上下两端没入底色，和导航栏、下一段无接缝
  c=INK+(1.-INK)*c; c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*(.0034+.0086*smoothstep(.070,.10,c.r)); o=vec4(c,1); }`;

const ease = x => x * x * (3 - 2 * x), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// solo：结尾那张小画面，塔不见了，只剩底石
function paint(root, solo) {
  const cv = root.querySelector('canvas'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }), fail = () => { root.classList.add('no-gl'); };
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return fail();
  const make = f => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, TRI], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; if (gl.getProgramParameter(p, gl.LINK_STATUS)) for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } else u.bad = true; return { p, u }; };
  const [bake, down, up, light, post] = [BAKE, DOWN, UP, LIGHT, POST].map(make); if ([bake, down, up, light, post].some(x => x.u.bad)) return fail();
  gl.bindVertexArray(gl.createVertexArray());
  const tex = (w, h, fmt, type, data, filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, type, data); for (const [k, v] of [['MIN_FILTER', filter], ['MAG_FILTER', filter], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return t; };
  const rows = solo ? tower().slice(0, 1) : tower(), all = rows.flatMap(r => r.box), nb = all.length, bd = new Float32Array(nb * 8), ld = new Float32Array(rows.length * 12); let at = 0;
  all.forEach((b, i) => { bd.set([b[0], b[1], b[2], (Math.sin(i * 91.7) * 43758.5) % 1 * 0.5 + 0.5], i * 4); bd.set([b[3], b[4], b[5], 0], (nb + i) * 4); });
  rows.forEach((r, i) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const b of r.box) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b[k] - b[k + 3]); hi[k] = Math.max(hi[k], b[k] + b[k + 3]); } ld.set([...lo.map((v, k) => (v + hi[k]) / 2), at, ...lo.map((v, k) => (hi[k] - v) / 2), r.box.length, r.y, r.h, r.yaw, 0], i * 12); at += r.box.length; });
  const TB = tex(nb, 2, gl.RGBA32F, gl.FLOAT, bd, 'NEAREST'), TL = tex(3, rows.length, gl.RGBA32F, gl.FLOAT, ld, 'NEAREST');

  const target = (w, h, n = 1) => { const f = gl.createFramebuffer(), t = Array.from({ length: n }, () => tex(w, h, gl.RGBA16F, gl.HALF_FLOAT, null, 'LINEAR')); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return { f, t, w, h }; };
  const free = l => { l.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(l.f); }, to = l => { gl.bindFramebuffer(gl.FRAMEBUFFER, l.f); gl.viewport(0, 0, l.w, l.h); }, use = (p, ...t) => { gl.useProgram(p.p); t.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); }, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  let W = 0, H = 0, D = 1, lift = 0, acc = null, lv = [], done = 0, strip = 0, pace = 2; const SPP = 72, STRIPS = 6;
  const size = () => {
    const r = cv.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), d = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.75 : 1.5); if (!w || !h || (w === W && h === H && d === D)) return;
    W = w; H = h; D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D); if (acc) free(acc); lv.forEach(free); lv = [];
    // 竖屏上底石要露在标题和说明之间，说明越长，画面抬得越高
    const say = root.querySelector('.gw-lede'); lift = say && W <= H * 0.9 ? clamp(0.76 - say.offsetTop / H, 0, 0.18) : 0;
    acc = target(cv.width, cv.height, 2); to(acc); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); done = strip = 0;
    let a = cv.width, b = cv.height; lv.push(target(a, b)); for (let i = Math.round(Math.log2(b / 11)); i > 0; i--) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); lv.push(target(a, b)); }
  };
  // 每帧只算几条横带，机器越快算得越多
  const more = ms => {
    if (done >= SPP) return; pace = clamp(pace * (ms < 21 ? 1.12 : ms > 34 && ms < 120 ? 0.8 : 1), 1, STRIPS * 3);
    to(acc); use(bake, TB, TL); gl.uniform1i(bake.u.B, 0); gl.uniform1i(bake.u.L, 1); gl.uniform2f(bake.u.RS, W, H); gl.uniform1f(bake.u.D, D); gl.uniform3f(bake.u.C, ...frame()); gl.uniform1i(bake.u.NR, rows.length);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
    for (let i = Math.round(pace); i-- && done < SPP;) { gl.uniform1f(bake.u.SN, done); const y0 = Math.floor(acc.h * strip / STRIPS), y1 = Math.floor(acc.h * (strip + 1) / STRIPS); gl.scissor(0, y0, acc.w, y1 - y0); tri(); if (++strip === STRIPS) { strip = 0; done++; } }
    gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  };

  const frame = () => { if (solo) return [W / H * (W > H ? 0.24 : 0.16), -0.13, W > H ? 0.78 : 1.05]; const f = W > H * 0.9 ? FRAME.wide : FRAME.tall; return [f === FRAME.wide ? Math.min(f.x, W / H * 0.24) : f.x, f.y + lift, f.z]; };
  const halo = () => { const [x, y, z] = frame(); return [x, y + (0.085 - EYE.y) / EYE.r * EYE.f / z, 0.06 / z]; };
  let T = 0, X = 0, Y = -1, P = still ? 1 : 0, Q = 1, phase = still ? 'lit' : 'wake', k = 0, want = 'lit', dim = 1;
  const draw = () => {
    to(lv[0]); use(light, ...acc.t); gl.uniform1i(light.u.A, 0); gl.uniform1i(light.u.G, 1); gl.uniform2f(light.u.R, lv[0].w, lv[0].h); gl.uniform1f(light.u.T, T); gl.uniform1f(light.u.X, X); gl.uniform1f(light.u.Y, Y); gl.uniform1f(light.u.P, P); tri();
    for (let i = 1; i < lv.length; i++) { to(lv[i]); use(down, lv[i - 1].t[0]); gl.uniform2f(down.u.P, 1 / lv[i].w, 1 / lv[i].h); tri(); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = lv.length - 1; i > 1; i--) { to(lv[i - 1]); use(up, lv[i].t[0]); gl.uniform2f(up.u.P, 1 / lv[i - 1].w, 1 / lv[i - 1].h); tri(); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); use(post, lv[0].t[0], lv[1].t[0]); gl.uniform1i(post.u.S, 0); gl.uniform1i(post.u.BL, 1); gl.uniform2f(post.u.R, W, H); gl.uniform1f(post.u.D, D); gl.uniform1f(post.u.T, T); gl.uniform1f(post.u.Q, Q); gl.uniform4f(post.u.N, ...halo(), P * (1 + 0.05 * Math.sin(T * 0.8))); gl.uniform2f(post.u.V, ...(solo ? [0.7, 0.22] : W > H * 0.9 ? [0.80, 0.16] : [0.62, 0.10])); tri();
  };
  // 四个阶段：点亮（进场时也用它）→ 亮着 → 逐层熄灭 → 暗着
  const TOP = 1.16, move = dt => {
    const hurry = (phase === 'out' && want === 'lit') || (phase !== 'out' && want === 'dark') ? 2.2 : 1;
    if (phase === 'lit' && want === 'dark') { phase = 'out'; k = 0; } else if (phase === 'dark' && want === 'lit') { phase = 'back'; k = 0; }
    if (phase === 'out') { k = Math.min(1, k + dt / 4.2 * hurry); const f = Math.min(1, k * 7); P = 1 - ease(f) * (0.75 + 0.25 * Math.cos(k * 95) * (1 - f)); if (f === 1) P = 0; X = clamp((k - 0.10) / 0.9) ** 1.15 * TOP; if (k === 1) phase = 'dark'; }
    if (phase === 'back' || phase === 'wake') { if (phase === 'wake') X = TOP; k = Math.min(1, k + dt / 4.6 * hurry); P = ease(Math.min(1, k * 4)); Y = ease(clamp((k - 0.06) / 0.94)) * (TOP + 0.1) - 0.1; if (k === 1) { phase = 'lit'; X = 0; Y = -1; P = 1; } }
    Q += (dim - Q) * Math.min(1, dt * 1.8);
  };

  let raf = 0, last = 0, seen = false, skip = 0;
  const tick = now => {
    raf = 0; if (!seen || document.hidden) return; const ms = now - last, dt = clamp(ms / 1000, 0.001, 0.05); last = now; T += dt; more(ms); if (!still) move(dt);
    const calm = done >= SPP && (phase === 'lit' || phase === 'dark') && Math.abs(Q - dim) < 0.004; if (!calm || (skip = !skip)) draw(); // 没有变化时隔一帧画一次
    cv.classList.add('on'); if (still && done >= SPP) return; raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  let q; new ResizeObserver(() => { if (!W) return size(), run(); clearTimeout(q); q = setTimeout(() => { size(); run(); }, 160); }).observe(cv);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }).observe(cv); document.addEventListener('visibilitychange', run);
  cv.addEventListener('webglcontextlost', () => { seen = false; fail(); });
  // 文字滚到哪一段，塔就是哪种状态。只看位置，不接管滚动
  const beats = [...root.querySelectorAll('[data-light]')], look = () => { const mid = innerHeight * 0.62; let cur = null; for (const b of beats) if (b.getBoundingClientRect().top < mid) cur = b; want = cur?.dataset.light || 'lit'; dim = cur && innerWidth < 960 ? 0.85 : 1; };
  if (!still) { addEventListener('scroll', look, { passive: true }); look(); }
}

// ——— 写邮件：把信里的空填上，生成邮件或复制。内容只在浏览器里 ———
function letter(form) {
  const say = form.querySelector('[role=status]'), fields = [...form.querySelectorAll('[name]')], note = say.textContent; let t;
  // 空格随内容变宽；浏览器支持 field-sizing 时交给它
  if (!CSS.supports('field-sizing', 'content')) { const g = document.createElement('canvas').getContext('2d'); for (const f of fields) { const fit = () => { if (f.tagName === 'TEXTAREA') { f.style.height = 'auto'; f.style.height = f.scrollHeight + 'px'; return; } const s = getComputedStyle(f); g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; f.style.width = g.measureText(f.value || f.placeholder).width + 24 + 'px'; }; f.addEventListener('input', fit); fit(); document.fonts?.ready.then(fit); } }
  const text = () => form.dataset.body.replace(/\{(\w+)\}/g, (_, k) => { const f = form.elements[k]; return f.value.trim() || `[${f.getAttribute('aria-label')}]`; });
  const tell = s => { say.textContent = s; clearTimeout(t); t = setTimeout(() => { say.textContent = note; }, 3200); };
  form.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.copy || text()); tell(b.dataset.done); } catch { tell(form.dataset.fail); } });
  form.addEventListener('submit', e => { e.preventDefault(); location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(form.dataset.subject)}&body=${encodeURIComponent(text().replace(/\r?\n/g, '\r\n'))}`; tell(form.dataset.sent); });
}

export function stone(root) { paint(root); paint(document.querySelector('.gw-end'), true); letter(document.querySelector('.gw-letter')); }
