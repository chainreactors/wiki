// 加入我们首屏：一颗带着火尾的陨石冲进来，撞在一颗又黑又沉的大陨石上。裂纹从撞击点跑开，壳一块块崩出去，露出里面烧红的核；飞出去的火石再点着下一颗，一颗引一颗。
// 石头先切后凿：先按一堆平面切成严丝合缝的凸块，再用同一套凹凸把所有面一起凿糙。所以合起来没有缝，裂开后每个断面都对得上。全部是时间的函数，可以直接跳到任意时刻。
// 动作都在显卡的顶点里算，每帧脚本几乎为零；撞击和扩散时画的东西和停下来时差不多，不会在那一下卡住。
import { seek } from './arc.js';
import { pace, compiled, later } from './pace.js';

const HIT = 1.5, NR = 10, SPARKS = 520;
const PAL = `const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),VER=vec3(.89,.055,.012),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 fire(float h){ return WINE*.9*smoothstep(.02,.30,h)+RED*.75*smoothstep(.22,.55,h)+ORG*1.5*smoothstep(.45,.80,h)+CRM*3.2*smoothstep(.78,1.05,h); }`; // 由冷到热：酒红、朱红、橙、奶油
const NOISE = `uniform sampler3D NT; vec4 n3(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return texture(NT,(i+f+.5)/32.)*2.-1.; }`;
// 硬断口：空间分成一格一格，每格一个自己的朝向；e 是离格子边多远
const CHIP = `vec4 chip(vec3 p,out float e){ ivec3 g=ivec3(floor(p-.5)); vec3 f=p-.5-vec3(g); float a=9., b=9.; vec4 r=vec4(0); for(int k=0;k<8;k++){ ivec3 o=ivec3(k&1,k>>1&1,k>>2); vec4 h=texelFetch(NT,(g+o)&31,0); vec3 q=vec3(o)+(h.xyz-.5)*.85-f; float d=dot(q,q); if(d<a){ b=a; a=d; r=h; } else b=min(b,d); } e=sqrt(b)-sqrt(a); return vec4(r.zxy*2.-1.,r.w); }`;
// 相机：ZC 距离，F 焦距，C 主石在画面里的位置（以画布高度为单位，原点在正中），VM 整体的轻微转动
const CAM = `uniform vec2 R,C; uniform float F,ZC,T; uniform mat3 VM; vec4 at4(vec2 s,float d){ return vec4(s*d*vec2(2.*R.y/R.x,2.),(d-.6)/40.*d*2.-d,d); } vec4 proj(vec3 p){ float d=ZC-p.z; return at4(C+F*p.xy/d,d); }
vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } vec4 aq(vec3 a,float t){ return vec4(a*sin(t*.5),cos(t*.5)); }`;
const TRI = `void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1); }`;
// 一块石头在哪。CT 每列一块：（中心，几时崩开）（往哪飞，多快停）（绕哪转，转多少）。RK 每颗陨石三个：（位置，大小）（朝向）（几时被撞，飞多散，多热，编号）
const ROCK = CAM + `layout(location=0) in vec3 p0; layout(location=1) in vec4 n0; layout(location=2) in vec4 at; uniform sampler2D CT; uniform vec4 RK[${NR * 3}]; uniform float BACK; uniform int R0;
float u, age; int id; vec4 rs; vec3 place(out vec3 n){ int i=(gl_InstanceID+R0)*3; vec4 ps=RK[i], q=RK[i+1]; rs=RK[i+2]; id=int(round(n0.w*127.)); vec4 c=texelFetch(CT,ivec2(id,0),0), o=texelFetch(CT,ivec2(id,1),0), a=texelFetch(CT,ivec2(id,2),0); age=T-rs.x; u=age-c.w;
  float x=max(u,0.), f=(1.-exp(-x*o.w))*BACK, j=smoothstep(0.,.2,age)*.016*BACK*step(0.,age); vec4 r=aq(a.xyz,a.w*(f+.012*x*BACK)); vec3 p=qr(r,p0-c.xyz)+c.xyz*(1.+j)+o.xyz*rs.y*(f+.004*x*BACK); n=qr(q,qr(r,n0.xyz)); return ps.xyz+ps.w*qr(q,p); }`;
const RV = ROCK + `out vec3 wp,rp,N; out vec4 A; flat out vec4 I; flat out float ID; void main(){ vec3 n; wp=VM*place(n); N=VM*n; rp=p0; A=at; I=vec4(age,u,rs.z,rs.w); ID=float(id); gl_Position=proj(wp); }`;
const SHV = ROCK + `uniform mat3 LM; void main(){ vec3 n, p=LM*(VM*place(n)); gl_Position=vec4(p.xy/3.2,-p.z/6.,1); }`, SHF = `void main(){}`; // 从灯那边看的远近，投影子用
// 碎石：小的凸块
const CV = CAM + `layout(location=0) in vec3 p0; layout(location=1) in vec4 n0; layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 i3; uniform float BACK,T0; out vec3 wp,rp,N; out vec4 A; flat out vec4 I; flat out float ID;
void main(){ float u=T-T0-i3.x, x=max(u,0.), f=(1.-exp(-x*i3.y))*BACK; vec4 r=aq(i2.xyz,i2.w*(f+.02*x)+i3.w*6.); float s=i0.w*step(0.,u)*min(1.,BACK*3.)*min(1.,x*14.); wp=VM*(i0.xyz+i1.xyz*(f+.006*x*BACK)+s*qr(r,p0)); N=VM*qr(r,n0.xyz); rp=p0*.3+i3.w*7.; A=vec4(.5,.5,1.,0.); I=vec4(u,u,i3.z,i3.w*9.); ID=99.; gl_Position=proj(wp); }`;
const RF = PAL + NOISE + CHIP + `uniform sampler2DShadow SM; uniform mat3 LM; uniform vec4 MP,CP; uniform vec3 KD,IP,FD; uniform float ZC,LIT; in vec3 wp,rp,N; in vec4 A; flat in vec4 I; flat in float ID; out vec4 o;
void main(){ bool ext=A.w>.5, imp=I.w>20.; vec3 V=normalize(vec3(0,0,ZC)-wp), q=rp+I.w*3.7; vec4 a=n3(q*2.3), b=n3(q*7.1+a.xyz*.6), d=n3(q*41.); float e1,e2; vec4 f1=chip(q*vec3(3.1,3.7,3.3)+b.xyz*.10,e1), f2=chip(q*9.7+a.xyz*.3,e2);
  float pw=length(fwidth(q)), k2=1.-smoothstep(.02,.07,pw), k3=1.-smoothstep(.006,.02,pw); float rg=smoothstep(.25,.75,f1.y*.5+.5), k4=1.-smoothstep(.004,.011,pw); vec4 g4=n3(q*103.); vec3 gn=normalize(N), n=normalize(gn+f1.xyz*mix(.13,.36,rg)+f2.xyz*mix(.07,.30,rg)*k2+b.xyz*.035+d.xyz*.12*k3+g4.xyz*.16*k4);
  float wear=1.-smoothstep(.0,.022,A.y*.5+b.w*.008+d.w*.004); vec3 al=(ext?vec3(.0104,.0101,.0110):vec3(.0140,.0112,.0104))*(.86+.28*(f2.w-.5)*k2+.18*d.w*k3+.30*g4.w*k4-.12*rg); al+=wear*vec3(.022,.020,.019)*(.7+.5*d.w);
  vec3 lp=LM*(wp+gn*.03); float sh=max(abs(lp.x),abs(lp.y))>3.1?1.:texture(SM,vec3(lp.xy/6.4+.5,.5-lp.z/12.-.0012));
  vec3 H=normalize(KD+V); float dif=max(dot(n,KD),0.)*sh, sp=pow(max(dot(n,H),0.),26.)*sh, edge=pow(1.-max(dot(n,V),0.),3.);
  vec3 col=al*(CRM*11.*dif*dif*dif+CRM*1.1*dif+vec3(.22,.24,.29)*(.3+.7*max(n.y,0.)))+CRM*sp*.10*(.35+f2.w);
  col+=edge*(vec3(.013,.014,.017)+(RED*.055+VER*.045)*max(dot(n,normalize(vec3(.8,-.3,-.5))),0.)); // 轮廓边上一点冷光，背后一点暗红
  vec3 ml=MP.xyz-wp; float m2=dot(ml,ml); if(!imp) col+=(al*3.+.006)*(ORG*.8+APR*.35)*MP.w*max(dot(n,ml/sqrt(m2)),0.)/(m2+.05); // 飞来的火照在石头上
  vec3 cl=CP.xyz-wp; float c2=dot(cl,cl); if(ID>.5) col+=(al*3.+.004)*(ORG*.9+VER*.5)*CP.w*max(dot(n,cl/sqrt(c2))+.1,0.)/(c2+.12); // 核的光照在四周的断面上
  float age=I.x, cool=exp(-max(I.y,0.)*.55), t=A.z*1.5+a.w*.10, line=1.-smoothstep(.0,.05+.03*b.w,e1), fine=(1.-smoothstep(.0,.07,e2))*k2, slab=smoothstep(.30,.36,f1.w), far=length(rp-IP), run=age*6.5-.05, tip=age>0.&&run>far?exp(-(run-far)*4.):0.; vec3 e=vec3(0);
  if(ID>98.) e=fire(I.z*exp(-max(I.y,0.)*.45)*(.9+.5*b.w));
  else if(imp){ float k=dot(gn,FD); e=fire(clamp(k*.75+.20+(f1.w-.5)*.35+.30*line+.12*fine,0.,1.06)*I.z); }
  else if(age>0.){
    if(!ext){ float base=1.-smoothstep(.26,.74+.36*cool,t), core=ID<.5?1.:0.; base=max(max(base,core*(.94-.12*(1.-cool))),1.4*exp(-age*2.5)*(1.-.15*t)+.5*tip); // 越靠近核越热；凉下来的地方结一层黑壳，只剩缝里还亮着
      float plate=base*(1.+.10*b.w)-(slab*mix(.50,.34,core)+.20)*smoothstep(.0,.42,e1)*(1.-.6*cool*(1.-smoothstep(.35,.75,t)))-.08*f2.w*k2; e=fire(max(plate,(base*1.10+.05)*max(line,fine*.62)*smoothstep(.03,.25,base))*I.z); }
    else { float w=(.0035+.016*exp(-far*1.5)*exp(-age*.8))*(1.+.5*b.w), g=smoothstep(run,run-.06,far); e=fire(.36+.34*exp(-age*.7)+.50*tip)*(1.-smoothstep(w*.3,w,A.x*.5+b.w*.003))*g*I.z; }
  }
  float glow=max(e.r,e.g); o=vec4(min((col*(1.-.75*smoothstep(.1,.8,glow))+e)*LIT*mix(.12,1.,smoothstep(-14.,-.5,wp.z)),vec3(30.)),1); }`;
// 火尾：TA 头（位置，半径），TB 尾巴伸向哪（向量，亮度）。头前面压着一层弓形的火，后面是一缕缕往后扯的火焰
const TV = CAM + `uniform vec4 TA[${NR}],TB[${NR}]; out vec2 q; flat out vec4 K; void main(){ vec4 A=TA[gl_InstanceID], B=TB[gl_InstanceID]; vec3 a=VM*A.xyz, b=VM*(A.xyz+B.xyz); float d=ZC-a.z, r=F*A.w/d; vec2 sa=C+F*a.xy/d, sb=C+F*b.xy/max(ZC-b.z,.4), v=sb-sa; float l=max(length(v),1e-3); v/=l; vec2 k=vec2(gl_VertexID&1,(gl_VertexID>>1)*2-1);
  float x=mix(-2.2*r,l,k.x), w=r*mix(2.6,4.2,k.x); q=vec2(x,k.y*w)/r; K=vec4(l/r,B.w,float(gl_InstanceID),0); gl_Position=at4(sa+v*x+vec2(-v.y,v.x)*k.y*w,d); }`;
const TF = PAL + NOISE + `uniform float T; in vec2 q; flat in vec4 K; out vec4 o; void main(){ float X=q.x, Y=q.y, r=length(q), x=clamp(X/K.x,0.,1.), s=K.z*5.3, nr=min(1.,max(X,0.)*.22);
  vec4 a=n3(vec3(X*.15-T*4.,Y*.6,s)), b=n3(vec3(X*.34-T*9.,Y*2.1,s+2.)), d=n3(vec3(X*.62-T*15.,Y*5.5,s+5.)); float w=(1.10-.15*x)*(1.-.72*pow(x,1.3))+.5*a.w*nr*(1.-x), y=abs(Y+(a.y*.45+b.y*.16)*nr)/max(w,.05);
  float g=max(1.-y,0.), h=g*(1.16-.50*x)-.02+(.42*b.w+.46*d.w)*(.30+.70*nr)*smoothstep(1.3,.3,y)-x*x*.55-.16*nr; vec3 c=fire(h)*smoothstep(-.3,.7,X)*(1.-smoothstep(.70,1.,x))*(.62+.9*exp(-X*.35));
  float fr=smoothstep(.45,-.85,X/max(r,.01)); c+=(CRM*2.4+ORG*1.6)*exp(-max(r-1.02,0.)/.055)*fr+ORG*.55*exp(-max(r-1.,0.)/.30)*fr; c*=smoothstep(4.2,2.8,abs(Y))*smoothstep(-2.2,-1.5,X); o=vec4(c*K.y,0); }`;
// 撞上那一下：接触点的白光、几道利落的光芒、一圈往外推的冲击。BU（位置，大小），BT（多久了，撞来的方向）
const UV = CAM + `uniform vec4 BU[${NR}],BT[${NR}]; out vec2 q; flat out vec4 K; void main(){ vec4 A=BU[gl_InstanceID]; K=BT[gl_InstanceID]; K.yzw=VM*K.yzw; q=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*3.4; vec3 a=VM*A.xyz; float d=ZC-a.z; gl_Position=K.x<0.||K.x>1.6?vec4(2,2,2,1):at4(C+F*a.xy/d+q*A.w*F/d,max(d-A.w*1.6,.7)); }`;
const UF = PAL + NOISE + `in vec2 q; flat in vec4 K; out vec4 o; void main(){ float u=K.x, l=length(q); vec2 v=normalize(K.yz+1e-4), g=vec2(dot(q,v)/max(abs(K.w),.22),dot(q,vec2(-v.y,v.x))); float r=length(g), at=atan(g.y,g.x), R=2.1*(1.-exp(-u*5.)), nz=n3(vec3(cos(at)*3.,sin(at)*3.,u*1.5)).w;
  vec3 c=(CRM*26.*exp(-l*l/(.030+.10*u))+APR*5.*exp(-l/.22)+ORG*.6*exp(-l/.7))*exp(-u*9.); float a2=atan(q.y,q.x), ray=pow(max(n3(vec3(cos(a2)*6.,sin(a2)*6.,3.)).w,0.),2.5); c+=(CRM*9.+ORG*5.)*ray*exp(-l/.55)*exp(-u*11.);
  float z=r-R*(1.+.02*nz), ring=z>0.?exp(-z/.012):exp(z/.34)*.16+exp(z/.035)*.84; c+=mix(ORG,CRM,exp(-u*6.))*ring*1.5*(.75+.5*nz)*exp(-u*7.5)*smoothstep(3.4,2.6,l); o=vec4(c*smoothstep(3.4,2.4,l),0); }`;
// 底：撞击点后面的余晖
const BF = PAL + `uniform vec2 R,C; uniform float F,ZC,HOT; uniform vec3 GL; out vec4 o; void main(){ vec2 s=(gl_FragCoord.xy-.5*R)/R.y; float q=length(s-GL.xy)*ZC/F; vec3 c=WINE*.030*exp(-q/2.4)+(WINE*.15*exp(-q/1.6)+RED*.030*exp(-q/.9)+ORG*.03*exp(-q/.5))*HOT; o=vec4(c+(h21(gl_FragCoord.xy)-.5)*.0012,1); }`;
// 火星：从每颗被撞开的石头里迸出来，飞一阵就浮着慢慢飘
const SV = CAM + `layout(location=0) in vec4 i0; layout(location=1) in vec2 i1; uniform vec4 BU[${NR}],BT[${NR}]; uniform float BACK,px; out vec2 q; flat out vec3 c;
void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=k; int n=int(i1.x); vec4 nd=BU[n]; float u=BT[n].x; gl_Position=vec4(2,2,2,1); c=vec3(0); if(nd.w<=0.||u<=0.||BACK<.02) return;
  float z=i0.x*2.-1., a=i0.y*6.2832, s=sqrt(1.-z*z), m=i0.z; vec3 d=normalize(vec3(s*cos(a),s*sin(a),z)-BT[n].yzw*.75); float amp=nd.w*(.6+4.2*m*m), e=exp(-u*(1.3+1.6*i0.w)); vec3 w=VM*(nd.xyz+d*amp*(1.-e)+.05*vec3(sin(T*.21+i0.w*40.),cos(T*.17+m*50.),sin(T*.13+i0.y*30.))); vec2 v=(VM*d).xy*amp*e; float sp=length(v); vec2 x=sp>1e-4?v/sp:vec2(1,0);
  float D=ZC-w.z, sz=max(.004+.012*pow(i0.w,6.),px*D/F*.8), tw=.5+.5*sin(T*(.5+1.4*m)+i0.w*80.); vec2 k2=k*vec2(sz+sp*.06,sz); gl_Position=at4(C+F*(w.xy+x*k2.x+vec2(-x.y,x.x)*k2.y)/D,D); c=vec3(m,i0.w,(2.2*exp(-u*1.4)+.22*tw*step(.6,i1.y))*min(1.,u*20.)*BACK); }`;
const SF = PAL + `in vec2 q; flat in vec3 c; out vec4 o; void main(){ float l=dot(q,q); if(l>1.) discard; float f=1.-l; o=vec4(mix(ORG,CRM,c.x*c.x)*f*f*c.z*1.5,0); }`;
// 辉光：缩小几级再叠回来；最后合成、压亮度、加一点抖动防色带
const DOWN = `uniform sampler2D S; uniform vec2 E,M; uniform float st; out vec4 o; void main(){ vec2 p=gl_FragCoord.xy*st*E, m=M-E; vec3 c=vec3(0); for(int i=0;i<4;i++){ vec3 s=min(texture(S,min(p+E*(vec2(i&1,i>>1)*2.-1.)*st*.25,m)).rgb,vec3(9)); float l=max(s.r,s.g); c+=st>3.?s*l/(l+.9):s; } o=vec4(c*.25,1); }`; // 头一级只收亮的，暗处不起雾
const UP = `uniform sampler2D S; uniform vec2 E,M; out vec4 o; void main(){ vec2 p=gl_FragCoord.xy*.5*E, m=M-E*.5; vec3 c=texture(S,min(p,m)).rgb*4.; for(int i=0;i<4;i++){ vec2 k=vec2(i&1,i>>1)*2.-1.; c+=texture(S,min(p+E*k,m)).rgb+2.*texture(S,min(p+E*(i<2?vec2(k.x,0):vec2(0,k.x)),m)).rgb; } o=vec4(c/16.*.8,1); }`;
const POST = PAL + `uniform sampler2D S,B; uniform vec2 R,KS,KB; uniform float amt; out vec4 o; float lu(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); return l/(l+.35); }
void main(){ vec2 p=gl_FragCoord.xy/R, e=.75/R; vec3 c=texture(S,p*KS).rgb; // 棱线要顺：沿着亮暗交界的方向抹一下
  vec3 a=texture(S,(p+e*vec2(-1,-1))*KS).rgb, b=texture(S,(p+e*vec2(1,-1))*KS).rgb, f=texture(S,(p+e*vec2(-1,1))*KS).rgb, g=texture(S,(p+e)*KS).rgb; float la=lu(a), lb=lu(b), lf=lu(f), lg=lu(g), lc=lu(c), hi=max(max(la,lb),max(lf,lg)), lo=min(min(la,lb),min(lf,lg)); hi=max(hi,lc); lo=min(lo,lc);
  if(hi-lo>.05){ vec2 d=vec2((la+lb)-(lf+lg),(la+lf)-(lb+lg)); d=vec2(-d.x,d.y); d*=min(1./(min(abs(d.x),abs(d.y))+.04),4./max(length(d),1e-4)); d/=R; vec3 m=.5*(texture(S,(p+d*-.1667)*KS).rgb+texture(S,(p+d*.1667)*KS).rgb), w=m*.5+.25*(texture(S,(p-d*.5)*KS).rgb+texture(S,(p+d*.5)*KS).rgb); float l=lu(w); c=l<lo||l>hi?m:w; }
  c+=texture(B,p*KB).rgb*amt; c*=smoothstep(0.,.14,p.y)*smoothstep(1.,.93,p.y); c=1.-exp(-c*1.2); c=INK+(1.-INK)*c; c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); o=vec4(c+(h21(gl_FragCoord.xy)-.5)/255.,1); }`;

/* ——— 小工具 ——— */
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, dice = z => () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; }, side = d => norm(cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
const qmul = (a, b) => [...add(add(mul(b, a[3]), a, b[3]), cross(a, b)), a[3] * b[3] - dot(a, b)], qrot = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, t, q[3]), cross(q, t)); }, conj = q => [-q[0], -q[1], -q[2], q[3]], turn = (d, t) => [...mul(d, Math.sin(t / 2)), Math.cos(t / 2)];
const aim = (d, t) => { const a = [1, 0, 0], c = cross(a, d), w = 1 + dot(a, d), l = Math.hypot(...c, w) || 1; return qmul(w < 1e-4 ? [0, 1, 0, 0] : [...mul(c, 1 / l), w / l], turn(a, t)); }; // 让石头的撞击面（自己的 -x 那头）正对来路 d，再绕来路拧 t
const ball = r => { const z = r() * 2 - 1, t = r() * 6.2832, s = Math.sqrt(1 - z * z); return [s * Math.cos(t), s * Math.sin(t), z]; }, IMPACT = [-.95, 0, 0];

// 一小块可以平铺的随机数：这里用它凿石头，显卡里用它做细纹
const GRAIN = (() => { const r = dice(77), d = new Uint8Array(32 ** 3 * 4); for (let i = 0; i < d.length; i++) d[i] = r() * 256; return d; })();
const bump = (o, p, f, k) => { // 在 p 处按疏密 f、深浅 k 推一下
  const x = p[0] * f + 64, y = p[1] * f + 64, z = p[2] * f + 64, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = x - X, b = y - Y, c = z - Z; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c); k /= 127.5;
  for (let i = 0; i < 8; i++) { const w = (i & 1 ? a : 1 - a) * (i & 2 ? b : 1 - b) * (i & 4 ? c : 1 - c) * k, n = ((X + (i & 1) & 31) + 32 * ((Y + (i >> 1 & 1) & 31) + 32 * (Z + (i >> 2) & 31))) * 4; o[0] += (GRAIN[n] - 127.5) * w; o[1] += (GRAIN[n + 1] - 127.5) * w; o[2] += (GRAIN[n + 2] - 127.5) * w; }
};
// 把一个凸块按平面 n·p ≤ d 切掉外面那部分，切口补成新的一面
const slice = (faces, n, d, ext) => {
  const out = [], rim = []; let hit = false;
  for (const f of faces) { const q = []; for (let i = 0; i < f.p.length; i++) { const a = f.p[i], b = f.p[(i + 1) % f.p.length], x = dot(n, a) - d, y = dot(n, b) - d; if (x <= 0) q.push(a); if (x > 0 !== y > 0) { const m = add(a, add(b, a, -1), x / (x - y)); q.push(m); rim.push(m); hit = true; } else if (x > 0) hit = true; } if (q.length > 2) out.push({ n: f.n, d: f.d, ext: f.ext, p: q }); }
  if (!hit) return faces; if (rim.length < 3) return out; const c = mul(rim.reduce((s, v) => add(s, v), [0, 0, 0]), 1 / rim.length), u = side(n), w = cross(n, u), an = v => Math.atan2(dot(add(v, c, -1), w), dot(add(v, c, -1), u));
  rim.sort((a, b) => an(a) - an(b)); const p = rim.filter((v, i) => len(add(v, rim[(i + 1) % rim.length], -1)) > 1e-5); if (p.length > 2) out.push({ n, d, ext, p }); return out;
};
const BOX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(n => { const u = side(n), w = cross(n, u), c = mul(n, 2); return { n, d: 2, ext: 1, p: [[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([a, b]) => add(add(c, u, a), w, b)) }; });

// 一颗陨石：cells 大块，near 撞击点附近的碎块，cuts 外形切几刀，fine 三角形多细。核是正中那一块，永远留着
function* rock({ seed, cells, near, cuts, fine, core = true, rough = 1 }) {
  const r = dice(seed), S = core ? [[0, 0, 0]] : [], spin = r() * 6, skin = [], pits = [];
  for (let i = 0; i < cells; i++) { const y = 1 - 2 * (i + .5) / cells, t = i * 2.39996 + spin, s = Math.sqrt(1 - y * y); S.push(mul(norm(add([s * Math.cos(t), y, s * Math.sin(t)], ball(r), .34)), .74 + .16 * r())); }
  for (let i = 0; i < near; i++) S.push(add(mul(IMPACT, .88), ball(r), .12 + .34 * r()));
  for (let i = 0; i < cuts; i++) { const y = 1 - 2 * (i + .5) / cuts, t = i * 2.39996 + spin * 2, s = Math.sqrt(1 - y * y); skin.push([norm(add([s * Math.cos(t), y, s * Math.sin(t)], ball(r), .30)), .84 + .17 * r()]); }
  for (let i = 0; i < 16; i++) pits.push([ball(r), .12 + .26 * r() * r(), .05 + .05 * r()]);
  const push = p => { const o = [...p]; bump(o, p, 1.7, .11 * rough); bump(o, p, 4.3, .055 * rough); bump(o, p, 9.1, .026 * rough); const l = len(p), k = clamp((l - .68) / .2); if (k > 0) for (const [c, w, h] of pits) { const t = len(add(mul(p, 1 / l), c, -1)) / w; if (t < 1) { const e = 1 - t * t, g = -h * w * 4 * e * e * k; o[0] += c[0] * g; o[1] += c[1] * g; o[2] += c[2] * g; } } return o; };
  const V = [], X = [], chunks = []; let nv = 0;
  for (let id = 0; id < S.length; id++) { const a = S[id]; yield;
    let f = BOX; for (const [n, d] of skin) f = slice(f, n, d, 1); S.forEach((b, j) => { if (j === id) return; const v = add(b, a, -1), l = len(v), n = mul(v, 1 / l); f = slice(f, n, dot(n, add(a, b)) / 2, 0); });
    let c = [0, 0, 0], k = 0, R = 0; for (const g of f) for (const v of g.p) { c = add(c, v); k++; } c = mul(c, 1 / (k || 1)); for (const g of f) for (const v of g.p) R = Math.max(R, len(add(v, c, -1))); chunks.push({ c: id || !core ? c : [0, 0, 0], R, r: r(), spin: ball(r), rim: f.some(g => g.ext) });
    for (const g of f) {
      const seen = new Map(), u = side(g.n), w = cross(g.n, u), e = .012, rest = f.filter(h => h !== g);
      const vert = p => { const key = Math.round(p[0] * 4000) + 2e4 + 4e4 * (Math.round(p[1] * 4000) + 2e4 + 4e4 * (Math.round(p[2] * 4000) + 2e4)); let i = seen.get(key); if (i !== undefined) return i; const o = push(p), A = push(add(p, u, e)), B = push(add(p, w, e)), n = norm(cross(add(A, o, -1), add(B, o, -1))); let crack = 1, wear = 1; for (const h of rest) { const t = h.d - dot(h.n, p); if (t < wear) wear = t; if (!h.ext && t < crack) crack = t; } V.push([o, n, id, crack, wear, len(p), g.ext]); seen.set(key, i = nv++); return i; };
      const tri = (a, b, c) => { const x = len(add(a, b, -1)), y = len(add(b, c, -1)), z = len(add(c, a, -1)), m = Math.max(x, y, z); if (m < fine) { X.push(vert(a), vert(b), vert(c)); return; } if (m === x) { const q = mul(add(a, b), .5); tri(a, q, c); tri(q, b, c); } else if (m === y) { const q = mul(add(b, c), .5); tri(b, q, a); tri(q, c, a); } else { const q = mul(add(c, a), .5); tri(c, q, b); tri(q, a, b); } };
      const o = mul(g.p.reduce((s, v) => add(s, v), [0, 0, 0]), 1 / g.p.length); for (let i = 0; i < g.p.length; i++) { tri(o, g.p[i], g.p[(i + 1) % g.p.length]); yield; }
    }
  }
  return { chunks, verts: pack(V), index: new Uint32Array(X) };
}
const pack = V => { const b = new ArrayBuffer(V.length * 24), f = new Float32Array(b), s = new Int8Array(b), h = new Uint16Array(b); V.forEach(([p, n, id, crack, wear, rad, ext], i) => { f.set(p, i * 6); for (let k = 0; k < 3; k++) s[i * 24 + 12 + k] = Math.round(n[k] * 127); s[i * 24 + 15] = id; h.set([Math.min(1, crack) * 65535, Math.min(1, wear) * 65535, Math.min(1, rad / 1.5) * 65535, ext ? 65535 : 0], i * 12 + 8); }); return b; };
// 四种碎石，平面着色；每种的起点和个数
function shards() { const r = dice(41), V = [], at = []; for (let s = 0; s < 4; s++) { let f = BOX; for (let i = 0; i < 11; i++) f = slice(f, norm(add(ball(r), [0, 0, (i & 1) * 2 - 1], .3)), .45 + .5 * r(), 0); const from = V.length; for (const g of f) for (let i = 1; i + 1 < g.p.length; i++) for (const p of [g.p[0], g.p[i], g.p[i + 1]]) V.push([p, g.n, 0, 1, 1, 1, 0]); at.push([from, V.length - from]); } return { verts: pack(V), at }; }

/* ——— 构图 ——— C 主石在画面里的位置；D 来路；S 大小；K 灯的方向；open 裂开后（都让一点，朝前的让多少，往来路溅多少，劈成两半多开）；m 飞来那颗多大；chain 一颗颗被点着的石头（位置、大小、被谁点着、隔多久） */
const WIDE = { F: 2, ZC: 9, C: [.17, -.19], D: [-.70, -.60, -.38], S: 1.36, twist: 3.4, K: [-.55, .74, .38], open: [.06, .52, .85, .20], m: .38,
  chain: [[[-2.25, -.62, .3], .36, 0, .70], [[-3.45, -.95, -.2], .33, 1, .46], [[-4.75, -.70, -1.4], .36, 2, .40], [[-6.5, -1.15, -3], .40, 3, .34], [[3.6, 2.3, -4.6], .46, 0, 1.1], [[5.4, .9, -7], .52, 5, .40]] };
// 竖屏：石头在下半屏，陨石从按钮右边的空处砸下来，连锁沿着底边跑
const TALL = { ...WIDE, F: 1.22, D: [-.50, -.74, -.38], S: 1.30, open: [.07, .64, .74, .20], m: .40,
  chain: [[[-1.55, -1.22, .3], .33, 0, .70], [[-.85, -1.98, .2], .31, 1, .46], [[.02, -2.12, -.9], .32, 2, .40], [[2.1, 1.75, -4.6], .46, 0, 1.1], [[2.9, -.3, -6], .5, 4, .40]] };

export function join(host) {
  const have = document.querySelector('.jr-have'), copy = document.querySelector('[data-jr-copy]'), say = copy.querySelector('span'), rest = say.textContent; let timer;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { have.toggleAttribute('data-dim', true); new IntersectionObserver(([e], io) => { if (e.isIntersecting) { have.toggleAttribute('data-dim', false); io.disconnect(); } }, { threshold: .55 }).observe(have); }
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.jrCopy); say.textContent = copy.dataset.ok; } catch { say.textContent = copy.dataset.fail; } clearTimeout(timer); timer = setTimeout(() => { say.textContent = rest; }, 1800); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) host.classList.add('no-gl'); else later(() => meteor(host));
}

function meteor(host) {
  const cv = host.querySelector('canvas'), again = host.querySelector('[data-again]'), upright = matchMedia('(max-aspect-ratio: 1/1)'); let dead = false, veil = null, raf = 0;
  // 静止画面：动画来不及、显卡太慢时盖在画布上，渐渐显出来；动画好了再渐渐撤掉
  const cover = () => { if (veil) return; const v = veil = new Image(); v.className = 'jr-still is-soft'; v.alt = ''; v.src = `/assets/covers/join${upright.matches ? '-tall' : ''}.webp`; cv.after(v); v.decode().catch(() => {}).then(() => requestAnimationFrame(() => v.classList.toggle('on', v === veil))); };
  const uncover = () => { const v = veil; if (!v) return; veil = null; v.classList.remove('on'); setTimeout(() => v.remove(), 1000); };
  const fail = () => { dead = true; cancelAnimationFrame(raf); host.classList.add('no-gl'); }, quit = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); again?.removeAttribute('data-on'); cover(); setTimeout(() => { fail(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }, 1200); };
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return fail(); const fine = gl.getExtension('EXT_color_buffer_float'), khr = gl.getExtension('KHR_parallel_shader_compile'); if (!fine && !gl.getExtension('EXT_color_buffer_half_float')) return fail();
  // A 是画布的清晰度（一个 CSS 像素画几个点），只随窗口变；q 是眼下用到画布的几成，慢了就降它，画布不用重建
  let W = 0, H = 0, A = 1, q = 1, step = 0;
  const steps = [2.6, 2, 1.5, 1.2, 1, .8, .62, .5], top = () => { let i = 0; while (i < 3 && steps[i + 1] >= A) i++; return i; }; // 一点画几个像素；top 是这个窗口用得上的最高一档
  const fit = () => { const b = cv.getBoundingClientRect(), w = Math.round(b.width), h = Math.round(b.height), d = Math.min(clamp(devicePixelRatio || 1, 1.5, 2.6), Math.max(Math.sqrt(2.9e6 / (w * h)), Math.min(1.5, Math.sqrt(4.2e6 / (w * h))))); if (!w || !h || w === W && h === H && d === A) return false; const best = step <= top(); W = w; H = h; A = d; step = best ? top() : Math.max(step, top()); q = Math.min(1, steps[step] / A); cv.width = Math.round(W * A); cv.height = Math.round(H * A); return true; }; fit(); cv.style.opacity = 0; // 第一帧画好之前先不露面，不然是一块黑
  const make = (v, f) => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow;\n' + s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, hs, u: {} }; };
  const frame = () => new Promise(f => requestAnimationFrame(f)), ready = async list => { for (const p of list) { while (!dead && !compiled(gl, khr, p.p)) await frame(); if (dead) return; if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) { p.hs.forEach(h => gl.getShaderParameter(h, gl.COMPILE_STATUS) || console.error(gl.getShaderInfoLog(h))); return fail(); } for (let i = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p.p, i).name; p.u[n.replace('[0]', '')] = gl.getUniformLocation(p.p, n); } } };
  // 先交底和辉光，第一帧只靠它们；石头的跟在后面
  const back = make(TRI, BF), post = make(TRI, POST), down = make(TRI, DOWN), up = make(TRI, UP), stone = make(RV, RF), chip = make(CV, RF), shade = make(SHV, SHF), tail = make(TV, TF), boom = make(UV, UF), spark = make(SV, SF); gl.flush();

  // ——— 料 ———
  const none = gl.createVertexArray(), tex = (w, h, f, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const [k, v] of [['MIN_FILTER', filter], ['MAG_FILTER', filter], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t; };
  const grain = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, grain); gl.texStorage3D(gl.TEXTURE_3D, 6, gl.RGBA8, 32, 32, 32); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, 32, 32, 32, gl.RGBA, gl.UNSIGNED_BYTE, GRAIN); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const MAP = 1024, lamp = tex(MAP, MAP, gl.DEPTH_COMPONENT24), lampF = gl.createFramebuffer(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.bindFramebuffer(gl.FRAMEBUFFER, lampF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, lamp, 0);
  // 三种石头：主石、飞来的那颗、远处的。每帧只凿几毫秒，不卡页面
  const meshes = [], feed = (bytes, index) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW); [[3, gl.FLOAT, false, 0], [4, gl.BYTE, true, 12], [4, gl.UNSIGNED_SHORT, true, 16]].forEach(([n, t, k, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, k, 24, o); }); if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } return v; };
  let chips = null, chipBuf = null; const CHIPS = 168, carve = async () => {
    for (const o of [{ seed: 44, cells: 22, near: 9, cuts: 34, fine: .11 }, { seed: 19, cells: 8, near: 0, cuts: 18, fine: .2, core: false }, { seed: 31, cells: 10, near: 2, cuts: 18, fine: .26 }]) { const g = rock(o); let k; for (let t = performance.now(); !(k = g.next()).done;) if (performance.now() - t > 9) { await frame(); if (dead) return; t = performance.now(); } const m = k.value; meshes.push({ vao: feed(m.verts, m.index), n: m.index.length, chunks: m.chunks, table: tex(64, 3, gl.RGBA32F, gl.NEAREST) }); await frame(); if (dead) return; }
    const s = shards(); chipBuf = gl.createBuffer(); chips = s.at.map(([from, n], k) => { const v = feed(s.verts); gl.bindBuffer(gl.ARRAY_BUFFER, chipBuf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, k * CHIPS / 4 * 64 + i * 16); gl.vertexAttribDivisor(3 + i, 1); } return { vao: v, from, n }; }); gl.bindVertexArray(none); lay();
  };
  const dust = new Float32Array(SPARKS * 6), rnd = dice(11); for (let i = 0; i < SPARKS; i++) dust.set([rnd(), rnd(), rnd(), rnd(), i < 240 ? 0 : 1 + i % (NR - 3), rnd()], i * 6);
  const sand = gl.createVertexArray(); gl.bindVertexArray(sand); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dust, gl.STATIC_DRAW); [[4, 0], [2, 16]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1); });

  // ——— 构图 ———
  let look = WIDE, words = [], hit = HIT, born = HIT, gone = 1e9, T = seek, LM = []; const eye = [0, 0], want = [0, 0], RK = new Float32Array(NR * 12), TA = new Float32Array(NR * 4), TB = new Float32Array(NR * 4), BU = new Float32Array(NR * 4), BT = new Float32Array(NR * 4).fill(-1);
  const put = (m, rows) => { const d = new Float32Array(64 * 3 * 4); rows.forEach((q, i) => q.forEach((v, k) => d.set(v, (k * 64 + i) * 4))); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.table); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 3, gl.RGBA, gl.FLOAT, d); };
  let links = [];
  const lay = () => {
    if (meshes.length < 3) return; const L = look, D = norm(L.D), K = norm(L.K), u = side(K), w = cross(K, u), q = aim(D, L.twist), r = dice(3); LM = [u[0], w[0], K[0], u[1], w[1], K[1], u[2], w[2], K[2]];
    // 主石：靠近撞击点的碎、飞得远；背后的大、只推开一点，让核露出来
    put(meshes[0], meshes[0].chunks.map(({ c, R, r: k, spin }, i) => { if (!i && len(c) < .01) return [[0, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, .25]]; const cw = qrot(q, c), n = norm(cw), front = -dot(n, D), v = apart(L, cw, n, front, R, k); const dist = Math.hypot(...add(c, IMPACT, -1)); return [[...c, .20 + .16 * dist + .06 * k], [...qrot(conj(q), v), .9 + .5 * k + .25 / R], [...spin, (.25 + .9 * k) * Math.min(1.6, .28 / R) * (front > 0 ? 1.5 : .5)]]; }));
    put(meshes[1], meshes[1].chunks.map(({ c, R, r: k, spin }) => [[...c, .01], [...add(mul(norm(add(c, [-1.2, 0, 0])), 2.2 + 3 * k), ball(r), .6), 2.4], [...spin, 5 * k + 2]]));
    put(meshes[2], meshes[2].chunks.map(({ c, R, r: k, spin }, i) => i ? [[...c, .05 + .1 * k], [...mul(norm(add(c, [.3, 0, 0])), .35 + 1.1 * k * k + (c[0] < -.3 ? .6 : 0)), 1.6], [...spin, .5 + k]] : [[0, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, .2]]));
    RK.set([0, 0, 0, L.S, ...q, 0, 1, 1, 0], 0); links = L.chain.map(([p, s, from, dt], i) => { const a = from ? L.chain[from - 1][0] : [0, 0, 0], d = norm(add(p, a, -1)), t = (from ? links0[from - 1] : .30) + dt; links0[i] = t; RK.set([...p, s, ...aim(d, i * 2.1), 0, 1, .95, i + 1], (i + 2) * 12); return { p, s, d, t, a, from }; });
    // 碎石：大半从撞击点往回溅，少数顺着裂开的方向散
    const e = new Float32Array(CHIPS * 16); for (let i = 0; i < CHIPS; i++) { const a = norm(add(ball(r), D, i % 3 ? -.75 : .1)), back = i % 3, o = back ? add(mul(D, -L.S * .9), ball(r), .25) : mul(a, L.S * (.5 + .4 * r())), far = (back ? .5 + 3.2 * r() ** 1.6 : .4 + 1.6 * r()) * L.open, sz = .012 + .075 * r() ** 3.2; e.set([...o, sz, ...mul(a, far), 0, ...ball(r), 3 + 9 * r(), .01 + .25 * r(), 1.1 + 1.6 * r(), r() < .3 ? .9 : .25, r()], i * 16); }
    gl.bindBuffer(gl.ARRAY_BUFFER, chipBuf); gl.bufferData(gl.ARRAY_BUFFER, e, gl.STATIC_DRAW);
  }, links0 = [];
  // 一块该飞去哪：往两边让开、露出核；撞击面上的往来路溅回去，越小越远。落点压到字就推开，但别推到核前面
  const apart = (L, c, n, front, R, k) => { const D = norm(L.D), [base, wide, back, split] = L.open, f = Math.max(0, front), l = Math.hypot(n[0], n[1]) || 1, light = Math.min(1.7, .30 / R), up = norm(cross([0, 0, 1], D)), g = (base + .10 * k + wide * Math.max(0, n[2]) * (.6 + .5 * k)) ;
    let v = [n[0] / l * g, n[1] / l * g, n[2] * .12]; v = add(v, up, (dot(c, up) > 0 ? 1 : -1) * split); v = add(v, D, -back * f * f * light * (.5 + 1.1 * k)); return room(L, c, v, R * .88); };
  const room = (L, c, v, R) => { for (let i = 0; i < 12; i++) { const p = mul(add(c, v), L.S), d = L.ZC - p[2], x = L.C[0] + L.F * p[0] / d, y = L.C[1] + L.F * p[1] / d, r = L.F * R * L.S / d + .035; let ok = true; for (const [l, b, R2, t] of words) { const ex = R2 + r - x, ey = y - b + r; if (ex > 0 && ey > 0 && x > l - r && y < t + r) { const k = d / L.F / L.S; const low = add(v, [0, -ey * k, 0]); v = ex < ey || Math.hypot(c[0] + low[0], c[1] + low[1]) < .78 ? add(v, [ex * k, 0, 0]) : low; ok = false; break; } } if (ok) break; } return v; };
  const frameUp = () => { const b = cv.getBoundingClientRect(); words = [...host.querySelectorAll('h1, .wrap p, .btn, .jr-again')].flatMap(e => { const t = document.createRange(); t.selectNodeContents(e); return (e.matches('.btn, .jr-again') ? [e.getBoundingClientRect()] : [...t.getClientRects()]).map(r => [(r.left - b.left - W / 2) / H, (H / 2 - r.bottom + b.top) / H, (r.right - b.left - W / 2) / H, (H / 2 - r.top + b.top) / H]); });
    const a = W / H, t = upright.matches, L = look = { ...(t ? TALL : WIDE) }, k = clamp((a - .5) / .3); if (t) { L.F = mix(1.22, 1.42, k); L.C = [mix(.045, .09, k), -.155]; } else L.C = [.17 + .10 * (a - 1.73), -.19]; const r = L.F * L.S * .93 / L.ZC; // 主石也要让开字：先往右，右边不够再往下
    for (let i = 0; i < 8; i++) { const w = words.slice(0, -1).find(([l, b, R, t]) => { const x = L.C[0] - clamp(L.C[0], l, R), y = L.C[1] - clamp(L.C[1], b, t); return x * x + y * y < r * r; }); if (!w) break; if (L.C[0] < a / 2 - r * 1.15) L.C[0] += .02; else L.C[1] -= .02; } lay(); };

  // ——— 画布 ——— 主画布每点 4 字节、不叠多重采样，辉光从四分之一大小做起
  let main = null, mips = [], depth = null; const wide = (w, h) => { const t = tex(w, h, fine ? gl.R11F_G11F_B10F : gl.RGBA16F), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h, vw: w, vh: h }; };
  const crop = () => { let x = main.vw = Math.round(main.w * q), y = main.vh = Math.round(main.h * q), k = 4; for (const m of mips) { x = m.vw = Math.min(m.w, Math.ceil(x / k)); y = m.vh = Math.min(m.h, Math.ceil(y / k)); k = 2; } };
  const shed = () => { for (const m of [main, ...mips]) if (m) { gl.deleteTexture(m.t); gl.deleteFramebuffer(m.f); } if (depth) gl.deleteRenderbuffer(depth); main = depth = null; mips = []; }; // 没人看的时候把显存还回去，画布上留着最后一帧
  const size = () => { if (dead || !fit() && main || !W) return; shed(); main = wide(cv.width, cv.height); depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, main.w, main.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    for (let x = main.w, y = main.h, k = 4; mips.length < 6 && Math.min(x, y) / k > 5; k = 2) mips.push(wide(x = Math.ceil(x / k), y = Math.ceil(y / k))); crop(); frameUp(); draw(); };
  const ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  let stage = 0, dawn = 0, primed = !!seek; // stage：0 还没编好，1 只有底，2 石头也能画了（从 dawn 起由黑里亮起来）。primed：清晰度挑好了，可以撞了；在那之前陨石越飞越慢，悬在撞上之前
  const draw = peek => {
    if (!main || !stage || dead) return; if (T > gone + .9) { born = hit; gone = 1e9; }
    const L = look, D = norm(L.D), u = T - born, BACK = 1 - ease(0, .85, T - gone), s = T - hit, on = u > 0 ? BACK : 0, flash = s > 0 ? Math.exp(-s * 7) : 0, hot = on * (.75 + 1.6 * Math.exp(-u * 1.6)), kick = s > 0 ? .014 * Math.exp(-s * 6) * Math.sin(s * 42) : 0;
    const FF = L.F * (1 + .035 * ease(-.9, 0, s) - .035 * ease(0, 1.4, s)), CC = [L.C[0] + kick * D[0], L.C[1] + kick], ya = .05 * Math.sin(T * .17) + eye[0], pi = .03 * Math.sin(T * .13 + 1) + eye[1], a = Math.cos(ya), b = Math.sin(ya), c = Math.cos(pi), d = Math.sin(pi), VM = [a, d * b, -c * b, 0, c, d, b, -d * a, c * a], view = p => [0, 1, 2].map(i => VM[i] * p[0] + VM[3 + i] * p[1] + VM[6 + i] * p[2]);
    // 飞来的那颗：远处冲得飞快，贴近时慢下一瞬，然后撞上
    const left = Math.max(0, -s), gap = .9 * left + 5.8 * Math.max(0, left - .16) ** 1.25, touch = mul(D, -L.S * .90), mp = add(touch, D, -L.m * .55 - gap), fly = s < 0 && left < 1.5, push = on ? .10 * (1 - Math.exp(-u * 3)) * BACK : 0;
    RK.set([...mul(D, push * L.S), L.S], 0); RK.set([...(s < 0 ? mp : add(touch, D, -L.m * .3)), fly || s < .9 && s >= 0 ? L.m : 0, ...qmul(turn([.3, .9, .2].map(v => v / .97), T * 1.3), aim(D, 0)), hit, 1, s < 0 ? 1 : Math.exp(-s * 2.5), 21], 12); RK[8] = born; for (let i = 0; i < links.length; i++) RK[(i + 2) * 12 + 8] = born + links[i].t;
    TA.fill(0); TB.fill(0); BT.fill(-1); let nt = 0; const trail = (h, r, v, k) => { TA.set([...h, r], nt * 4); TB.set([...v, k], nt * 4); nt++; };
    if (fly || s >= 0 && s < .5) { const k = s < 0 ? 1 : Math.exp(-s * 9); trail(s < 0 ? mp : touch, L.m * .92, mul(D, -L.m * 17 * Math.min(1, .35 + left * 3) * (s < 0 ? 1 : k)), s < 0 ? 1.15 : k); }
    BU.set([...touch, L.S * .62], 0); BT.set([u >= 0 && BACK > .9 ? u : -1, ...D], 0);
    links.forEach((n, i) => { const v = u - n.t, from = n.from ? links[n.from - 1] : null, fl = .42, k = 1 + v / fl; if (v < 0 && k > 0 && BACK > .9) { const end = add(n.p, n.d, -n.s * .9), beg = add(n.a, n.d, (from ? from.s : L.S) * .6); trail(add(beg, add(end, beg, -1), k), .085 + .07 * n.s, mul(n.d, -Math.min(len(add(end, beg, -1)) * k, 2.2)), 1); } BU.set([...add(n.p, n.d, -n.s * .9), n.s * .8], (i + 1) * 4); BT.set([v >= 0 && BACK > .9 ? v : -1, ...n.d], (i + 1) * 4); });
    const light = s < 0 ? [...view(mp), fly ? 5 * (1 - left / 1.5) ** 1.5 : 0] : [...view(add(touch, D, -.25)), 26 * flash], use = p => { const k = p.u; gl.useProgram(p.p); const f = (n, v) => k[n] && gl.uniform1f(k[n], v), g = (n, v) => k[n] && gl.uniform4fv(k[n], v), h = (n, v) => k[n] && gl.uniform1i(k[n], v), e = (n, v) => k[n] && gl.uniform3f(k[n], ...v);
      if (k.R) gl.uniform2f(k.R, main.vw, main.vh); if (k.C) gl.uniform2f(k.C, ...CC); f('F', FF); f('ZC', L.ZC); f('T', T); f('T0', born); f('BACK', BACK); f('px', 1 / main.vh); f('HOT', hot); f('LIT', ease(-.05, .6, T - dawn)); g('RK', RK); g('TA', TA); g('TB', TB); g('BU', BU); g('BT', BT); h('CT', 0); h('NT', 1); h('SM', 2); e('KD', norm(L.K)); e('IP', IMPACT); e('FD', view(D)); if (k.MP) gl.uniform4f(k.MP, ...light); if (k.CP) gl.uniform4f(k.CP, ...view(mul(D, push * L.S)), on * (1.5 + 3 * Math.exp(-u * 1.5))); if (k.VM) gl.uniformMatrix3fv(k.VM, false, VM); if (k.LM) gl.uniformMatrix3fv(k.LM, false, LM); return k; };
    const bind = (i, t, k = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(k, t); }, rocks = (p, m, from, n) => { const u = p.u; bind(0, m.table); gl.uniform1i(u.R0, from); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, n); };
    gl.disable(gl.BLEND); gl.depthMask(true); bind(1, grain, gl.TEXTURE_3D); let v;
    if (stage > 1) { bind(2, null); gl.bindFramebuffer(gl.FRAMEBUFFER, lampF); gl.viewport(0, 0, MAP, MAP); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); use(shade); rocks(shade, meshes[0], 0, 1); if (fly) rocks(shade, meshes[1], 1, 1); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.f); gl.viewport(0, 0, main.vw, main.vh); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
    v = use(back); gl.uniform3f(v.GL, ...CC, 0); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (stage > 1) {
      bind(2, lamp); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE);
      use(stone); rocks(stone, meshes[0], 0, 1); if (fly || s >= 0 && s < .9) rocks(stone, meshes[1], 1, 1); rocks(stone, meshes[2], 2, links.length);
      if (u > 0) { use(chip); for (const c of chips) { gl.bindVertexArray(c.vao); gl.drawArraysInstanced(gl.TRIANGLES, c.from, c.n, CHIPS / 4); } }
      gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(none);
      if (nt) { use(tail); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nt); } if (u > 0 && u < 6) { use(boom); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, links.length + 1); } if (u > 0) { use(spark); gl.bindVertexArray(sand); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SPARKS); }
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    }
    if (peek) return; gl.bindVertexArray(none);
    const pass = (p, src, dst, st) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.vw : cv.width, dst ? dst.vh : cv.height); gl.useProgram(p.p); bind(0, src.t); gl.uniform2f(p.u.E, 1 / src.w, 1 / src.h); gl.uniform2f(p.u.M, src.vw / src.w, src.vh / src.h); if (st) gl.uniform1f(p.u.st, st); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    mips.forEach((m, i) => pass(down, i ? mips[i - 1] : main, m, i ? 2 : 4)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = mips.length - 1; i > 0; i--) pass(up, mips[i], mips[i - 1]); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(post.p); bind(1, mips[0].t); bind(0, main.t); v = post.u; gl.uniform1i(v.S, 0); gl.uniform1i(v.B, 1); gl.uniform2f(v.R, cv.width, cv.height); gl.uniform2f(v.KS, main.vw / main.w, main.vh / main.h); gl.uniform2f(v.KB, mips[0].vw / mips[0].w, mips[0].vh / mips[0].h); gl.uniform1f(v.amt, .11); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ——— 清晰度 ——— 慢了一档一档降，降到底还低于每秒二十帧就停在静止画面上；顺了几秒再升回去，升了又慢就等更久
  const meter = pace(); let sunk = 0, easy = 0, need = 4000, rose = false, calm = false, seen = true, last = 0;
  const set = i => { step = clamp(i, top(), steps.length - 1); q = Math.min(1, steps[step] / A); if (main) crop(); meter.reset(); }, worth = i => .12 + Math.min(A, steps[i]) ** 2;
  const tune = m => { const beat = meter.beat;
    if (m > beat * 1.32) { easy = 0; if (rose) need = Math.min(need * 2, 64000); rose = false; if (meter.thrift(m)) return set(0); if (step === steps.length - 1) { sunk = m > 50 ? sunk + meter.span : Math.max(0, sunk - meter.span); if (sunk > 2500) { sunk = -4000; doubt(); } return; } let i = step + 1; while (i < steps.length - 1 && worth(i) / worth(step) > beat / m * 1.1) i++; set(i); }
    else { sunk = 0; meter.smooth(); easy = m < beat * 1.07 ? easy + meter.span : 0; if (easy > need && step > top()) { easy = 0; rose = true; set(step - 1); } } };
  // 量一次最费的那一刻要多久：在幕后画，不上屏
  const tap = () => new Promise(f => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); f(); }; c.port2.postMessage(0); });
  const cost = async work => { const t0 = performance.now(); work(); const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (!dead && performance.now() - t0 < 1500 && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) await (performance.now() - t0 < 30 ? tap() : new Promise(f => setTimeout(f, 4))); gl.deleteSync(s); return performance.now() - t0; };
  const full = () => { const was = [T, gone]; T = born + 7.5; gone = 1e9; draw(true); [T, gone] = was; };
  // 一直慢，也可能是窗口被挡住、浏览器自己压了帧：停下之前先量一下显卡，真是它慢才停；不是就按它的本事把清晰度还回去
  const doubt = async () => { const ms = await cost(full); if (dead) return; if (ms > 20) return quit(); let k = 0; while (k < step && worth(k) / worth(step) * ms > 9) k++; set(k); };

  // ——— 时间 ——— 停下来以后碎块还在慢慢飘，所以一直在画，但减到每秒三十帧；滚出画面或切走标签就停
  const tick = t => {
    raf = 0; if (dead || !seen || document.hidden) return; if (!main) { size(); meter.reset(6); } if (calm && t - last < 30) { raf = requestAnimationFrame(tick); return; }
    const ms = t - last, dt = Math.min(.1, ms / 1000 || .016); last = t; T += dt * (primed ? 1 : clamp((hit - .2 - T) / .4)); const u = T - hit; again?.toggleAttribute('data-on', u > 4.5);
    if (primed && stage > 1) { const m = meter.frame(calm ? Math.max(1, ms - meter.beat) : ms); if (m) tune(m); if (dead) return; const c = u > 7 && Math.hypot(want[0] - eye[0], want[1] - eye[1]) < .004; if (c !== calm) { calm = c; meter.reset(); } }
    for (const i of [0, 1]) eye[i] += (want[i] - eye[i]) * Math.min(1, dt * 2.2); draw(); raf = requestAnimationFrame(tick);
  };
  const run = () => { if (raf || dead || !stage || !seen || document.hidden) return; last = performance.now(); meter.reset(); raf = requestAnimationFrame(tick); };
  // 再撞一次：碎块先合拢，下一颗已经在路上。还在飞的时候再点不算
  const strike = () => { if (dead || !primed || T < hit + 1.2) return; gone = T; hit = T + 1.9; calm = false; again?.removeAttribute('data-on'); run(); };
  new ResizeObserver(() => { meter.reset(6); size(); }).observe(cv); new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }).observe(host);
  let idle; document.addEventListener('visibilitychange', () => { clearTimeout(idle); if (document.hidden) idle = setTimeout(shed, 5000); else run(); }); // 切走一会儿就还显存，切回来再要（见 tick）
  addEventListener('pagehide', shed); addEventListener('pageshow', e => { if (e.persisted) { size(); run(); } }); cv.addEventListener('webglcontextlost', fail);
  for (const [ms, late] of [[1000, () => !stage], [3200, () => !primed]]) setTimeout(() => { if (!dead && late()) cover(); }, ms); // 第一帧或石头迟迟不来，先给静止画面
  host.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const b = cv.getBoundingClientRect(); want[0] = ((e.clientX - b.left) / b.width - .5) * .24; want[1] = ((e.clientY - b.top) / b.height - .5) * .14; });
  host.addEventListener('pointerleave', () => { want[0] = want[1] = 0; }); host.addEventListener('click', e => { if (!e.target.closest('a,button')) strike(); }); again?.addEventListener('click', strike);
  (async () => {
    await ready([back, post, down, up]); if (dead) return; stage = 1; size(); draw(); cv.style.opacity = ''; run(); await ready([shade, stone, chip, tail, boom, spark]); if (dead) return; await carve(); if (dead) return;
    stage = 2; dawn = seek ? -1 : T; if (!primed) { // 撞之前先在幕后把最费的那一刻画几遍，按这台机器挑好清晰度。头一遍还要准备程序，不算数；已经很慢就不多试
      if (await cost(full) > 400) set(steps.length - 1); const none = await cost(() => {}); let ms = 0;
      for (let i = 0; i < 2; i++) { ms = await cost(full) - none; if (ms > 9 && ms < 60) ms = Math.min(ms, await cost(full) - none); if (dead) return; if (ms <= 9 || step === steps.length - 1) break; let k = step + 1; while (k < steps.length - 1 && worth(k) / worth(step) * ms > 9) k++; set(k); }
      if (step === steps.length - 1) for (let i = 0; i < 2 && ms > 40; i++) { ms = Math.min(ms, await cost(full) - none); if (dead) return; } // 机器忙时偶尔会量出一个假的大数，多量两次再下结论
      if (ms > (veil ? 20 : 40) && step === steps.length - 1) return quit(); primed = true; // 静止图已经垫上了的，更没必要勉强揭开 meter.reset(6);
    }
    if (veil) { T = Math.max(T, born + 8); draw(); uncover(); setTimeout(strike, 1500); }
    if (location.hash.includes('lab')) { dead = true; cancelAnimationFrame(raf); dawn = -1; window.__draw = (t, o) => { dead = false; if (o) { words = o.words || words; look = { ...look, ...o }; lay(); } T = t; draw(); dead = true; }; window.__words = words; }
  })();
}
