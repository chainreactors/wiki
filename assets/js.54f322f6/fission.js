// 加入我们首屏：一颗粒子从画面外飞来，撞上一块陨石。裂纹先从撞击点爬开，停一下，再整个崩开，露出里面还烫着的核；崩出去的碎片再去撞旁边的，整片场逐级亮起，最后停在余温里。
// 陨石是真的网格（形状、表面和断面见 rock.js），碎块各有自己的断面，会互相遮挡、互相投影。一切都是（种子、时间）的函数，可以直接跳到任意时刻。
import { seek } from './arc.js';
import { quarry, TOOLS, GRID } from './rock.js';
import { pace, compiled, later } from './pace.js';

const REST = 15, PEAK = 6.3, Z0 = 9, HIT = 1.7, CORE = .47, BREAK = .42; // REST：余温稳定下来的时刻，静止画面取这一帧。BREAK：撞上之后裂纹爬多久才崩开。PEAK：最费显卡的时刻，附近的都裂开了
const PAL = `const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);
vec3 ramp(float h){ vec3 c=mix(WINE,RED,smoothstep(.0,.30,h)); c=mix(c,ORG,smoothstep(.26,.58,h)); c=mix(c,APR,smoothstep(.56,.84,h)); return mix(c,CRM,smoothstep(.82,1.05,h)); }`;
// 相机：Z0 是距离，F 是焦距，C 是构图中心，RO 是随指针的轻微平移。长度单位是画布高度
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; precision highp samplerCube; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec2 R,C,RO; uniform float D,T,F,Z0,LY; ${PAL}
vec2 proj(vec3 p){ return C+F*((p.xy-RO)/(Z0-p.z)+RO/Z0)+vec2(0,LY*(1.-smoothstep(-26.,-15.,p.z))); } // LY：竖屏时把远处那一排抬到主角上方，不然全被挡住
float zd(float z){ return 160./159.*(1.-1./max(Z0-z,1.)); }
uniform vec4 WD[4]; float away(vec2 s){ float k=1.; for(int i=0;i<4;i++){ vec4 w=WD[i]; if(w.z<=w.x) continue; vec2 d=max(max(w.xy-s,s-w.zw),0.); k=min(k,smoothstep(.0,.035,length(d))); } return k; } // 离文字多远
vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`;
// 主光从左上方斜着扫过来，把起伏刮出来
const KEY = [-.66, .72, .20], KEYS = `const vec3 KL=normalize(vec3(${KEY}));`;

/* ——— 石头 ——— kind：0 整颗，1 碎块，2 熔核 */
const RV = HEAD + `
layout(location=0) in vec4 a0; layout(location=1) in vec4 rq; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4; layout(location=5) in vec4 cq; layout(location=6) in vec4 a6; layout(location=7) in vec4 a7; layout(location=8) in vec4 a8;
uniform sampler2D AT; uniform samplerCube B; uniform mat4 SM; uniform float SH;
out vec3 p,P,N; out float w; flat out vec4 Q,st,lp,lc; flat out vec3 cc; flat out int kind;
vec4 mulq(vec4 a,vec4 b){ return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz)); }
vec3 face(int f,vec2 u){ return f==0?vec3(1,-u.y,-u.x):f==1?vec3(-1,-u.y,u.x):f==2?vec3(u.x,1,u.y):f==3?vec3(u.x,-1,-u.y):f==4?vec3(u.x,-u.y,1):vec3(-u.x,-u.y,-1); }
int n; vec4 at(int f,ivec2 i){ if(kind==0){ vec3 d=normalize(face(f,tan((vec2(i)/float(n-1)*2.-1.)*.7853982))); return vec4(d*(1.+textureLod(B,d,a3.x).r),1); } return texelFetch(AT,ivec2(a3.xy)+i+ivec2(f%3,f/3)*n,0); }
void main(){ n=int(a3.z); kind=int(a3.w); int f=gl_VertexID/(n*n); ivec2 i=ivec2(gl_VertexID%n,(gl_VertexID/n)%n),e=ivec2(1,0); vec4 v=at(f,i); p=v.xyz; w=v.w; N=vec3(0,0,1);
  if(kind>0&&SH==0.){ vec3 x=at(f,min(i+e,n-1)).xyz-at(f,max(i-e,0)).xyz,y=at(f,min(i+e.yx,n-1)).xyz-at(f,max(i-e.yx,0)).xyz; N=normalize(cross(y,x)); }
  P=a0.xyz+a0.w*rot(rq,(a2.xyz+a4.xyz+rot(cq,p-a2.xyz)*a2.w)*(1.+.24*sin(a6.w*vec3(12.9,7.3,3.7)))); Q=mulq(rq,cq); st=vec4(a4.w,a6.xyz); lp=a7; lc=a8; cc=a0.xyz;
  if(SH>0.){ gl_Position=SM*vec4(P,1); return; } float d=Z0-P.z; gl_Position=vec4(proj(P)*2.*vec2(R.y/R.x,1.)*d,(zd(P.z)*2.-1.)*d,d); }`;
const RF = HEAD + KEYS + `
in vec3 p,P,N; in float w; flat in vec4 Q,st,lp,lc; flat in vec3 cc; flat in int kind; out vec4 o;
uniform samplerCube A,B; uniform sampler3D L; uniform sampler2DShadow SD; uniform mat4 SM; uniform vec4 HD,HL; uniform vec3 IMP; uniform float KEYI;
vec3 alb; float rough,metal,gloss=1.; vec3 V,NN;
// 漫反射加一层粗糙的高光
vec3 lit(vec3 l,vec3 c,float wrap){ float nl=dot(NN,l),k=clamp((nl+wrap)/(1.+wrap),0.,1.); vec3 h=normalize(l+V); float nh=max(dot(NN,h),0.),a=rough*rough,a2=a*a,d=nh*nh*(a2-1.)+1.,nv=max(dot(NN,V),.05),sp=a2/(d*d)*.25/mix(max(nl,.05)+nv,1.,a)*clamp(nl*5.+.3,0.,1.)*gloss,fr=pow(1.-max(dot(l,h),0.),5.);
  return c*(alb*(1.-metal)*k+sp*k*mix(vec3(.045+.5*fr),vec3(.62,.55,.49),metal)); }
float shadow(vec3 n){ vec4 s=SM*vec4(P+n*.022,1); vec3 q=s.xyz*.5+.5; if(any(greaterThan(abs(q.xy-.5),vec2(.495)))) return 1.; float v=0.; for(int k=0;k<4;k++) v+=texture(SD,vec3(q.xy+(vec2(k&1,k>>1)*2.-1.)*.0009,q.z-.0014)); return v*.25; }
void main(){
  vec3 dir=normalize(p),em=vec3(0); float x=st.x*(kind==2?1.07:1.),u=st.y,ao=1.,own=st.w; V=normalize(vec3(RO,Z0)-P); vec4 b=texture(B,dir); float dep=max(1.+b.r-length(p),0.); bool skin=kind==0||(kind==1&&w>.5);
  vec4 g=texture(L,p*3.1),g2=texture(L,p.zxy*9.3+.37); vec3 n;
  if(skin){ vec4 a=texture(A,dir); n=normalize(a.xyz*2.-1.); ao=a.w; n=normalize(n+(vec3(g2.b,g2.w,g2.r)-vec3(.5,.45,.33))*vec3(.24)*(.5+b.w)); float cav=smoothstep(.35,1.,ao);
    metal=smoothstep(.55,.95,b.z)*smoothstep(.50,.32,g2.w)*.65; float bare=smoothstep(.50,.66,b.w*.75+g.b*.25+(g2.b-.5)*.12); alb=mix(vec3(.0100,.0090,.0087),vec3(.031,.0245,.0205),bare)*(.45+.55*cav)*(.7+.6*g2.b); rough=mix(mix(.70,.86,bare),.44,metal)+.10*(g2.b-.5); gloss=mix(.30+.34*smoothstep(.90,1.,ao)*(1.-bare),.55,metal);
    float ang=acos(clamp(dot(dir,IMP),-1.,1.))/3.1416+(g.b-.5)*.10,on=kind==0?smoothstep(0.,.10,st.z*1.25-ang):1.,line=exp(-b.y/mix(.0035,.0085,on))*on; alb*=1.-.85*line;
    if(kind==0) em+=ramp(.35+.75*line)*pow(line,1.5)*4.*smoothstep(0.,.25,st.z)*x+RED*exp(-b.y*26.)*on*.10*x; // 裂纹里透出来的光
    else em+=ramp(x*.50*exp(-b.y*20.))*pow(x,3.)*.34*exp(-b.y*26.)*(.4+1.2*g2.b); }
  else { // 从外到里：熔壳、烤红的石质、熔融的核
    vec3 fn=normalize(cross(dFdx(p),dFdy(p))),wv=vec3(texture(L,p*.9+.1).b,texture(L,p.yzx*.9+.4).b,texture(L,p.zxy*.9+.7).b)-.5; if(dot(rot(Q,fn),V)<0.) fn=-fn; n=normalize(mix(N,fn,.35)); if(kind==2){ dep=.42; }
    vec4 m=texture(L,p*1.55+wv*.35); vec3 e=vec3(.012,0,0); float crust=smoothstep(.030,.012,dep+(g.b-.5)*.02),melt=kind==2?1.:smoothstep(.24,.40,dep+(m.b-.5)*.12+wv.x*.12),bake=smoothstep(.02,.34,dep+(g.b-.5)*.10);
    vec3 q=p*4.2; float h0=texture(L,q).w,grain=smoothstep(.55,.15,h0); n=normalize(n+(vec3(texture(L,q+e.xyy).w,texture(L,q+e.yxy).w,texture(L,q+e.yyx).w)-h0)*-2.2*(1.-melt)+(vec3(g2.b,g.b,texture(L,p.yzx*19.).b)-.5)*.75);
    vec3 mq=p*1.55+wv*.35; n=normalize(n+melt*3.*(vec3(texture(L,mq+e.xyy).r,texture(L,mq+e.yxy).r,texture(L,mq+e.yyx).r)-m.r));
    metal=smoothstep(.66,.86,texture(L,p*2.7+.5).b+g2.b*.35)*smoothstep(.30,.16,g2.w)*(1.-melt)*.7; alb=mix(vec3(.026,.019,.016),vec3(.074,.050,.039),grain*smoothstep(.35,.62,g.b))*(.45+1.1*g2.b); alb=mix(alb,vec3(.013,.0105,.0095),max(crust,melt)); rough=mix(.74,.46,metal); gloss=mix(mix(.26,.60,metal),.28,melt); ao=.6+.4*smoothstep(.05,.4,m.r+1.-melt);
    // 熔融的部分：深处一直亮；表面先结一层暗壳，亮光只从壳缝里透出来，离缝越远越凉
    float cool=smoothstep(.1,5.5,u),zone=smoothstep(.36,.66,texture(L,p*.62+vec3(.23,.23+T*.0035,.23)).b*.75+m.b*.25+(dep-.36)*.7+(kind==2?.10:0.)),deep=smoothstep(.22,.46,dep+(m.b-.5)*.16),
      seam=max(exp(-m.r*mix(5.,mix(30.,11.,zone),cool)),.62*zone*exp(-m.g*mix(6.,17.,cool))),halo=exp(-m.r*mix(1.5,mix(6.5,3.2,zone),cool)),tq=x*(.62+.52*deep),h=tq*max(mix(.40+.26*zone,.10+.24*zone,cool)+mix(.34,.44,cool)*halo*(.55+.45*zone)+(m.b-.5)*mix(.55,.22,cool),seam*(.74+.26*zone));
    em+=ramp(h)*pow(max(h,0.),3.4)*mix(2.3,5.2,smoothstep(.3,7.,u))*melt;
    float gl=x*bake*(1.-crust); em+=(1.-melt)*ramp(gl*.52)*pow(gl,2.6)*(.62+.55*smoothstep(.35,.9,h0)+.5*(g.b-.5))*.80; }
  NN=normalize(rot(Q,n)); float nv=max(dot(NN,V),0.);
  vec3 c=lit(KL,vec3(1.,.90,.80)*KEYI*shadow(NN),.0)*mix(1.,ao,.6); // 主光
  c+=alb*ao*(vec3(.020,.018,.018)+vec3(.030,.026,.024)*max(NN.y*.5+.5,0.)); c+=lit(normalize(vec3(.86,-.12,-.50)),RED*.9+ORG*.12,.1)*ao*.9; // 背光勾边
  if(own>0.){ vec3 l=cc-P; float d2=dot(l,l),r=lp.w; c+=lit(l/sqrt(d2),ramp(min(.72,x*.8))*own/(d2/(r*r)+.12),.25)*mix(ao,1.,.3); } // 自己的核照亮碎块朝里的面
  if(HL.w>0.&&distance(HL.xyz,cc)>.01){ vec3 l=HL.xyz-P; float d2=dot(l,l); c+=lit(l/sqrt(d2),vec3(1.,.36,.10)*HL.w/(d2+.5),.3)*ao; }
  if(lc.w>0.){ vec3 l=lp.xyz-P; float d2=dot(l,l); c+=lit(normalize(l),lc.rgb,.3)*ao; }
  if(HD.w>0.){ vec3 l=HD.xyz-P; float d2=dot(l,l); c+=lit(l/sqrt(d2),vec3(1.,.45,.19)*HD.w/(d2+.03),.1)*ao; }
  float z=max(Z0-P.z-11.,0.),f=1.-exp(-z*.030); c=mix(c+INK*.55,INK,f)+em*(1.-f*.45)*(1.+1.2*smoothstep(4.,24.,z)); // 暗部沉到底色里；远处的石头被雾压暗，热光穿得过来
  o=vec4(c/(1.+max(c.r,max(c.g,c.b))),1); }`;

/* ——— 光点 ——— 都画成沿运动方向拉长的圆点 */
const DOT = `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; out vec2 q; out vec3 col; flat out vec2 lr;
void put(vec2 A,vec2 B,float rad,vec3 c,float z,float thin){ float px=R.y*D,al=1.; if(rad<.62){ al=rad*rad/.3844; rad=.62; } vec2 d=(A-B)*px; float len=length(d); vec2 u=len>1e-3?d/len:vec2(1,0),k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float e=rad*2.4;
  q=vec2(k.x*(len*.5+e),k.y*e); lr=vec2(len*.5,rad); col=c*al/(1.+thin*len/rad); gl_Position=vec4(((A+B)*.5*px+u*q.x+vec2(-u.y,u.x)*q.y)/(R*D*.5),zd(z)*2.-1.,1); }`;
const DF = `#version 300 es
precision highp float; in vec2 q; in vec3 col; flat in vec2 lr; out vec4 o;
void main(){ float x=max(abs(q.x)-lr.x,0.),k=smoothstep(4.,9.,lr.x/lr.y),h=mix(1.,clamp(q.x/lr.x*.5+.5,0.,1.),k),w=lr.y*mix(.35,1.,h); vec3 c=col*exp(-(x*x+q.y*q.y)/(w*w)*1.15)*h*h*h*mix(1.,3.,k); o=vec4(c/(1.+max(c.r,max(c.g,c.b))),0); }`;

/* ——— 辉光与色调 ——— 每张贴图可能只用到左下角一块：K 是用到的比例，E 是一个像素的大小。石头那一层先压进 0 到 1 再合并采样点，亮边才不会有锯齿；到这里再展开 */
const PV = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1); u=p*.5+.5; gl_Position=vec4(p,0,1); }`;
const OPEN = `vec3 open(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.03); }`;
const DOWN = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 E,K; uniform float first; in vec2 u; out vec4 o; ${OPEN} vec3 t(float x,float y){ vec3 c=texture(S,min(u*K+vec2(x,y)*E,K-.5*E)).rgb; return first>0.?open(c):c; }
void main(){ o=vec4((t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.)+t(0.,0.))*.125+(t(-2.,-2.)+t(2.,-2.)+t(-2.,2.)+t(2.,2.))*.03125+(t(0.,-2.)+t(0.,2.)+t(-2.,0.)+t(2.,0.))*.0625,1); }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 E,K; in vec2 u; out vec4 o; vec3 t(float x,float y){ return texture(S,min(u*K+vec2(x,y)*E,K-.5*E)).rgb; }
void main(){ o=vec4((t(0.,0.)*4.+(t(-1.,0.)+t(1.,0.)+t(0.,-1.)+t(0.,1.))*2.+t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))/16.,1); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D S,B; uniform vec2 E,K,KB; in vec2 u; out vec4 o; ${PAL}${OPEN}
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
vec3 film(vec3 c){ float m=max(c.r,max(c.g,c.b)),k=1.-exp(-m*.98); return mix(c/max(m,1e-4),vec3(1.,.82,.58),smoothstep(1.2,9.,m)*.62)*k; } // 越亮越往奶油色走，但不冲成一片白
void main(){ vec3 c=open(texture(S,min(u*K,K-.5*E)).rgb)+texture(B,min(u*KB,KB-.5/vec2(textureSize(B,0)))).rgb*vec3(1.,.56,.44)*.030; c=min(c,INK)+film(max(c-INK,0.)); float f=smoothstep(0.,.14,u.y)*smoothstep(1.,.93,u.y); c=mix(INK,c,f);
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); o=vec4(c+(h21(gl_FragCoord.xy)-.5)*.016*f,1); }`;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => add(a, b, -1), mul = (a, k) => a.map(v => v * k), norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const spin = (a, t) => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; }, qmul = (a, b) => [a[3] * b[0] + b[3] * a[0] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] + b[3] * a[1] + a[2] * b[0] - a[0] * b[2], a[3] * b[2] + b[3] * a[2] + a[0] * b[1] - a[1] * b[0], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], turn = (q, v) => { const u = q, c = cross(u, v), d = cross(u, c); return v.map((x, i) => x + 2 * (q[3] * c[i] + d[i])); };
const IMP = norm([-.70, -.36, .62]); // 撞击点，从石头中心看过去的方向

/* ——— 火星、碎片放出的粒子、来路 ——— */
const SV = HEAD + DOT + `
uniform sampler2D ND;
vec3 at(vec3 c,vec3 d,float v,float k,float u){ return c+d*v*(1.-exp(-k*u))/k+vec3(sin(a.x*40.+u*.11),sin(a.y*50.+u*.09)-(1.-exp(-u*.12)),0.)*.10*(1.-exp(-u*.35)); }
void main(){ gl_Position=vec4(2,2,2,1); int id=int(b.x); vec4 c=texelFetch(ND,ivec2(id,0),0),n=texelFetch(ND,ivec2(id,1),0);
  if(b.y>0.){ vec4 s=texelFetch(ND,ivec2(id,2),0); if(s.x<.02) return; vec2 e=proj(c.xyz); float pop=smoothstep(0.,.10,s.y)*exp(-s.y*1.5),g=s.x*s.x*(.045+.33*pop); if(g<.008) return; put(e,e,c.w*(1.+.25*pop)*F/(Z0-c.z)*R.y*D,ramp(.16+.26*s.x)*g*away(e),c.z-c.w*1.6,0.); return; } // 裂开时从石头背后透出来的一圈光
  float first=step(fract(a.x*53.7),.16),tau=T-n.w-(first>0.?0.:b.z+fract(a.y*71.)*.22); if(tau<=0.||tau>900.) return;
  float g=a.x*6.2832,z=a.y*2.-1.; vec3 r=vec3(sqrt(1.-z*z)*vec2(cos(g),sin(g)),z); r=first>0.?normalize(n.xyz*1.1+r):normalize(r*vec3(1.,1.,.8)+n.xyz*.35); float v=(1.2+8.*pow(a.z,3.))*c.w*(first>0.?.8:1.),k=mix(1.5,3.4,a.w); vec3 f=c.xyz+(first>0.?n.xyz*c.w:r*c.w*.75),p1=at(f,r,v,k,tau),p0=at(f,r,v,k,max(0.,tau-.024)); if(p1.z>Z0-1.2) return;
  float x=exp(-tau/mix(.35,2.4,pow(fract(a.w*7.7),2.))),keep=step(.80,fract(a.z*31.))*.30*(.6+.4*sin(T*.5+a.x*90.)),big=pow(fract(a.y*17.3),12.);
  put(proj(p1),proj(p0),min((.0028+.0070*big)*F/(Z0-p1.z)*R.y*D,2.6*D),ramp(.16+.95*x+keep*.6)*(x*2.6+keep*.55)*smoothstep(0.,.04,tau)*2.2*exp(-max(Z0-p1.z-9.,0.)*.03)*away(proj(p1)),p1.z,.12); }`;
const EV = HEAD + DOT + `
void main(){ gl_Position=vec4(2,2,2,1); float u=(T-a.w)/(b.w-a.w); if(u<=0.||u>=1.35) return; float h=min(u,1.),w=max(0.,u-min(.55,max(1.6,.030*(Z0-a.z))/length(b.xyz-a.xyz))); if(w>=h) return; vec3 p=mix(a.xyz,b.xyz,h),e=mix(a.xyz,b.xyz,w); if(max(p.z,e.z)>Z0-1.) return;
  put(proj(p),proj(e),max(.010*F/(Z0-p.z),.0011)*R.y*D,ramp(.95)*2.4*(1.-smoothstep(1.,1.35,u))*away(proj(p)),p.z,0.); }`;
const IV = HEAD + DOT + `
uniform vec3 P0,P1,P2; uniform vec2 TT; uniform float U;
void main(){ gl_Position=vec4(2,2,2,1); float u=pow(a.x,.8),tau=T-mix(TT.x,TT.y,u); if(tau<0.) return; float sp=(.006+.16*pow(a.y,7.)*(1.-exp(-tau*.8)))*(1.+1.2*(1.-exp(-tau*.25))),g=a.z*6.2832; vec3 p=mix(mix(P0,P1,u),mix(P1,P2,u),u)+vec3(-.1*u,cos(g),sin(g))*sp; if(p.z>Z0-.8) return;
  float x=exp(-tau/mix(.25,1.5,a.w*a.w)),k=.34*pow(fract(a.w*9.3),2.)*(.22+.78*u*u),big=pow(fract(a.y*23.),10.); vec2 s=proj(p); put(s,s,(.0030+.009*big)*F/(Z0-p.z)*R.y*D,ramp(.22+.85*x+k)*(x*2.2+k*1.2)*U*smoothstep(0.,.05,u),p.z,0.); }`;
// 尘：画在缩小的那一层上，被熔核从里面照亮。b.x=1 的那一张是撞上时的闪光
const MV = HEAD + `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec4 HC; uniform vec3 IMP; uniform float U,X,BR; out vec2 q; out vec3 col; flat out float sd;
void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; sd=a.w*7.; gl_Position=vec4(2,2,2,1); if(U<=0.) return; vec3 p; float s;
  if(b.x>0.){ p=HC.xyz+IMP*HC.w*1.03; s=1.05; col=ramp(.62+.3*exp(-U*18.))*1.5*exp(-U*9.)*smoothstep(0.,.02,U); sd=-1.; }
  else { float t=U-BR*(.25+.75*step(.25,a.w))-a.w*.25; if(t<=0.) return; float g=a.x*6.2832,z=a.y*2.-1.,k=1.-exp(-t*1.1); vec3 r=normalize(vec3(sqrt(1.-z*z)*vec2(cos(g),sin(g)),z)*vec3(1.,.85,.4)+IMP*.75); p=HC.xyz+r*HC.w*(.55+k*(.35+1.5*a.z))+vec3(sin(T*.07+a.x*30.),cos(T*.06+a.y*30.),0.)*.08; s=HC.w*(.26+.75*k*(.5+a.w)); float d=length(p-HC.xyz)/HC.w;
    col=ramp(clamp(X*1.05-d*.34,0.,.62))*X*X*.050/(1.+d*d*1.3)*smoothstep(0.,.25,t)*(.06+.94*exp(-t*.55)); }
  gl_Position=vec4((proj(p)+q*s*F/(Z0-p.z))*2.*vec2(R.y/R.x,1.),0,1); }`;
const MF = `#version 300 es
precision highp float; precision highp sampler3D; uniform sampler3D L; uniform float T; in vec2 q; in vec3 col; flat in float sd; out vec4 o;
void main(){ float r=dot(q,q); if(r>1.) discard; if(sd<0.){ o=vec4(col*(exp(-r*90.)*3.+exp(-r*13.)*.35+pow(1.-r,3.)*.035)*30.,0); return; } float n=texture(L,vec3(q*.30+sd,sd*.7+T*.006)).b*.65+texture(L,vec3(q*.8-sd,sd+T*.01)).b*.35; o=vec4(col*pow(1.-r,1.6)*smoothstep(.36,.72,n)*30.,0); }`;
// 光柱：把亮处朝核的方向拖开，被碎块挡住的地方就暗，尘里于是有了一道道光
const RAY = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 O,E,K; uniform float len; in vec2 u; out vec4 o; void main(){ vec3 c=vec3(0); float w=1.,s=0.; for(int i=0;i<12;i++){ c+=min(texture(S,clamp(mix(u,O,float(i)/12.*len)*K,vec2(0),K-.5*E)).rgb,vec3(9.))*w; s+=w; w*=.90; } o=vec4(c/s,1); }`;

// 断裂方式：每四个数是一块的中心和块头（百分之一半径），撞击点附近又小又密，背面又大又少。由 rock.js 的 shatter 算出后抄在这里
const cut = a => a.length ? [{ c: a.slice(0, 3).map(v => v / 100), size: a[3] / 100 }, ...cut(a.slice(4))] : [];
const FINE = [38,51,-14,66,-7,31,-59,65,35,-47,-30,62,63,-10,25,60,25,44,50,53,-46,58,2,51,-18,-33,-57,51,-28,42,52,45,13,-6,71,44,-64,9,-28,44,-62,-37,-32,40,24,-51,47,40,-7,-73,22,38,-29,-67,-15,35,-70,21,28,34,-53,6,60,32,-77,-16,6,31,-14,-50,58,30,-53,-50,5,30,-31,-13,75,28,-55,-9,26,27,-37,-18,48,26,-66,-40,29,25,-32,-45,30,24,-51,-54,43,24,-73,-17,43,24,-41,-39,65,21,-59,-30,57,21], ROUGH = [31,2,-54,92,35,31,46,80,-21,63,-2,79,42,-46,24,78,-42,-10,55,77,-30,-61,-1,72,-63,-1,-25,72];
const STYLE = { PITF: 3.1, PIT: .27, CRA: .13, GRAIN: .019, LUMP: .13 };

// 主角的大块单独摆：[序号, 往哪挪 x y z, 绕哪根轴 x y z, 转多少]。背面几块几乎不动，正面的让开，露出里面的核
const MOVE = [[0,.05,.07,-.04,0,0,1,-.04],[1,-.02,.06,-.10,1,0,0,.05],[2,.07,-.08,-.05,0,0,1,-.06],[3,.13,-.02,.04,0,1,0,.10],[4,.12,.13,.08,1,.4,0,-.16],[5,-.12,.17,.02,.3,0,1,.16],[6,-.04,-.06,-.12,1,0,0,-.05],[7,-.13,.33,.08,1,.5,.2,-.42],[8,.40,-.14,.22,-.15,1,.1,.58],[9,-.10,.03,-.08,0,1,0,-.10],[10,-.12,-.08,-.06,0,0,1,.10],[11,.16,-.22,.08,1,.2,0,.34],[12,-.02,-.28,.05,1,0,.4,.34],[13,-.13,-.24,-.05,1,0,-.4,.30],[14,-.34,.10,.10,.2,1,0,-.5]];

// 场：第一块是主角，几块陪衬摆好位置，其余往远处铺成一条地平线
function field(r) {
  const at = (x, y, z, R) => ({ c: [x, y, z], r: R }), all = [at(0, 0, 0, 1.3), at(4.25, 1.85, -4.8, .95), at(4.0, -2.05, -8.5, .8), at(2.5, 4.7, -14, .85), at(-.6, -4.1, -11, .75)];
  for (let k = 0; k < 24000 && all.length < 200; k++) {
    const z = -27 - 110 * r() ** 1.05, d = Z0 - z, x = (r() * 2 - 1.2) * d * .88, y = -1.1 - .052 * z + .095 * x + (r() + r() + r() - 1.5) * (.4 + d * .062), R = .6 + .55 * r();
    if (!all.some(o => Math.hypot(...sub(o.c, [x, y, z])) < (o.r + R) * 1.75)) all.push(at(x, y, z, R));
  }
  all.forEach((o, i) => { // 撞击面大致朝着主角，也朝着镜头，裂开时看得见
    const w = r(), v = norm(add(add(norm(mul(o.c, -1)), [0, 0, 1], .9), [r() - .5, r() - .5, r() - .5], .8)), q = [...cross(IMP, v), 1 + dot(IMP, v)], l = Math.hypot(...q);
    Object.assign(o, { q: i ? qmul(spin(v, r() * 6.28), q.map(x => x / l)) : [0, 0, 0, 1], axis: norm([r() - .5, r() - .5, r() - .5]), w: (r() - .5) * .10, set: i ? 1 : 0, open: i ? (.6 + .6 * r()) * (i < 5 ? 1 : 1.6) : 1, rest: i ? (i < 5 ? .52 + .14 * w : w > .74 ? .60 + .5 * (w - .74) : .20 + .24 * w) : .80, hit: 1e9, next: 1e9, mend: 1e9, brk: i ? .12 : BREAK, seed: i ? r() * 60 + 1 : 0 });
    o.imp = i ? turn(o.q, IMP) : IMP; o.near = all.map((p, j) => [p === o || !j ? 0 : p.r * p.r / Math.hypot(...sub(p.c, o.c)) ** 2, j]).sort((a, b) => b[0] - a[0]).slice(0, 12);
  });
  return all;
}
// 反应：从撞击点往外一颗颗传。近的先亮，远的后亮；每颗都由离它最近、已经裂开的那一颗飞出火星点着，画面上看得出是谁点的谁。有几颗没被点着
function react(all, first, t0, r) {
  const o0 = all[first], paths = [], lit = [o0], at = o => mul(o.c, 1.9 / (Z0 - o.c[2])), far = (a, b) => { const p = at(a), q = at(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); }, list = [];
  all.forEach((o, i) => { o.next = 1e9; const d = far(o, o0), t = t0 + o0.brk + .12 + .019 * Math.hypot(...sub(o.c, o0.c)) + (i < 5 ? .5 : 2.15) * d + .3 * r(), miss = i > 4 && r() < .09; if (o !== o0 && !miss) list.push([t, o]); });
  o0.next = t0; list.sort((a, b) => a[0] - b[0]);
  for (const [t, o] of list) {
    let by = o0, near = 9; for (const p of lit) { const d = far(p, o) + .002 * Math.abs(p.c[2] - o.c[2]); if (d < near && p.next + p.brk + .16 < t) { near = d; by = p; } }
    o.next = t; lit.push(o); paths.push(...by.c, Math.max(by.next + by.brk + .02, t - .22 - 1.1 * near), ...add(o.c, o.imp, o.r), t);
    if (r() < .5) { const g = r() * 6.28, d = 6 + 9 * r(); paths.push(...o.c, t + o.brk + .02, ...add(o.c, [Math.cos(g), Math.sin(g), .4], d), t + o.brk + .5 + .5 * r()); } // 也有飞空的
  }
  return new Float32Array(paths);
}

// 本页脚本入口：首屏，加上“有”字滚到时点亮、复制邮箱
export function join(host) {
  const have = document.querySelector('.jr-have'), copy = document.querySelector('[data-jr-copy]'), say = copy.querySelector('span'), rest = say.textContent; let timer;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { have.toggleAttribute('data-dim', true); new IntersectionObserver(([e], io) => { if (e.isIntersecting) { have.toggleAttribute('data-dim', false); io.disconnect(); } }, { threshold: .55 }).observe(have); }
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.jrCopy); say.textContent = copy.dataset.ok; } catch { say.textContent = copy.dataset.fail; } clearTimeout(timer); timer = setTimeout(() => { say.textContent = rest; }, 1800); });
  later(() => fission(host));
}

function fission(host) {
  const cv = host.querySelector('canvas'), again = host.querySelector('[data-again]'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 700; let dead = false, veil = null, raf = 0, busy = true;
  // 静止画面：动画来不及、显卡太慢时盖在画布上，渐渐显出来；动画好了再渐渐撤掉。中途出错就直接换过去
  const cover = () => { if (veil) return; const v = veil = new Image(); v.className = 'jr-still is-soft'; v.alt = ''; v.src = '/assets/covers/join.webp'; cv.after(v); v.decode().catch(() => {}).then(() => requestAnimationFrame(() => v.classList.toggle('on', v === veil))); };
  const uncover = () => { const v = veil; if (!v) return; veil = null; v.classList.remove('on'); setTimeout(() => v.remove(), 1000); };
  const fail = () => { dead = true; host.classList.add('no-gl'); }, quit = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); again?.removeAttribute('data-on'); cover(); setTimeout(() => { fail(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }, 1200); };
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return fail(); const khr = gl.getExtension('KHR_parallel_shader_compile');
  // A 是画布的清晰度（一个 CSS 像素画几个点），只随窗口变；q 是眼下用到画布的几成，慢了就降它，画布不用重建。D 是两者相乘，画石头用的是它。再大的窗口也不超过 450 万个点，不然光画布就要几百兆显存
  let W = 0, H = 0, A = 1, D = 1, q = 1;
  const fit = () => { const b = cv.getBoundingClientRect(), w = Math.round(b.width), h = Math.round(b.height), d = Math.min(devicePixelRatio || 1, small ? 2 : 1.5, Math.sqrt(4.5e6 / (w * h))); if (!w || !h || (w === W && h === H && d === A)) return false; W = w; H = h; A = d; cv.width = Math.round(W * A); cv.height = Math.round(H * A); return true; }; fit(); cv.style.opacity = 0; // 第一帧画好之前先不露面，不然是一块黑。改画布大小要等显卡，赶在提交编译之前做完
  // 编译交出去就走，不当场要结果：一要，主线程就得停下来等它编完。先等信号，再问“编完了吗”（这一句不用等），编完一个收一个。先只交来路和辉光，第一帧靠它们；石头的等第一帧画出来再分三批交，一起交的话第一帧得排在后面
  const make = (v, f) => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, u: {}, hs }; };
  const sign = () => gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), met = s => gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED, done = p => compiled(gl, khr, p.p);
  const take = ({ p, u, hs }) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const h of hs) if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); quit(); return; } for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } };
  // 量显卡做完手上的活用了多久。另开一条消息循环盯着，比等下一帧准；拖久了就盯得松一点。chain：烘焙时一帧拖得很长的话，做完一份不等下一帧，直接接着做，最多接三份，中间留空给页面
  let wait = 0, chain = -1, last = 0; const timed = function* () { const s = sign(), t0 = wait = performance.now(), ch = new MessageChannel(); let ms = 0; gl.flush(); const look = () => { const t = performance.now() - t0; if (dead || t > 5000 || met(s)) { ms = Math.max(t, .1); wait = 0; gl.deleteSync(s); if (chain >= 0 && chain < 3 && !dead && performance.now() - last > 34 && !document.hidden) { chain++; work(); } } else t < 24 ? ch.port2.postMessage(0) : (gl.flush(), setTimeout(look, 4)); }; ch.port1.onmessage = look; ch.port2.postMessage(0); while (!ms) yield 1; ch.port1.close(); return ms; };
  const trail = make(IV, DF), shard = make(EV, DF), down = make(PV, DOWN), up = make(PV, UP), post = make(PV, POST), tools = [], sent = sign(); gl.flush(); let rock, cast, spark, dust, ray;
  let z = 20260814; const r = () => { z = (Math.imul(z, 1664525) + 1013904223) >>> 0; return z / 4294967296; };

  // ——— 石料 ———
  const sets = [{ core: CORE, seeds: cut(FINE) }, { core: CORE, seeds: cut(ROUGH), grid: 2 }], stock = {};
  sets.forEach((s, k) => { s.seeds.forEach((o, i) => { // 每块往哪飞、飞多远、多快、翻多少：大块慢，小块快
    const n = norm(o.c), cos = dot(n, IMP), big = step(.20, .52, o.size), near = step(.35, .98, cos);
    o.dir = norm(add(add(mul(n, 1), IMP, .30 * near - .12 * (1 - near)), [r() - .5, r() - .5, r() - .5], .55 * (1 - big))); o.dir[2] *= .55; o.amp = k ? .16 + .30 * r() : (.10 + .07 * r()) * big + (1 - big) * (.40 + (.34 + .95 * r() ** 1.4) * near);
    o.wait = (1 - near) * .16 + .05 * r(); o.rate = .95 + 3.4 * (1 - big) * (.6 + .6 * r()); o.axis = norm([r() - .5, r() - .5, r() - .5]); o.ang = (.07 + 2.0 * (1 - big) * (.25 + .75 * r())) * (r() < .5 ? -1 : 1); o.ph = r() * 6.28; }); });
  for (const [i, x, y, z, a, b, c, t] of MOVE) { const o = sets[0].seeds[i]; o.amp = Math.hypot(x, y, z); o.dir = [x / o.amp, y / o.amp, z / o.amp]; o.axis = norm([a, b, c]); o.ang = t; }
  // 碎屑：拿小块的形状缩小了用，崩得最快，凉得也快
  const bits = [...Array(260)].map(() => { const first = r() < .22, s = sets[0].seeds[12 + Math.floor(r() * 16)], g = r() * 6.2832, y = r() * 2 - 1, d = [Math.sqrt(1 - y * y) * Math.cos(g), y, Math.sqrt(1 - y * y) * Math.sin(g)], k = first ? 1.2 : .9 * r(), v = norm(add(mul(d, first ? .9 : 1), IMP, k)), size = .035 + .22 * r() ** 4; v[2] *= .7; return { s, from: norm(add(d, IMP, first ? 5 : k * 1.4)), dir: v, amp: (.25 + 2.3 * r() ** 1.7) * (1.15 - size * 2), rate: 1.4 + 2.6 * r(), size, wait: first ? -BREAK : .02 + .16 * r(), axis: norm([r() - .5, r() - .5, r() - .5]), ang: (2 + 9 * r()) * (r() < .5 ? -1 : 1), ph: r() * 6.28 }; });
  const all = field(r), N = all.length, info = gl.createTexture(), data = new Float32Array(N * 12); gl.bindTexture(gl.TEXTURE_2D, info); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, N, 3); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.NEAREST);

  // ——— 网格 ——— 同一块石头有几档精度，离得远就隔几个顶点取一个。LAST：三种网格各能隔到第几档，远处几个点大的碎块只画几十个三角形
  const LAST = [5, 3, 4], mesh = [], tri = k => mesh[k] ??= (() => { const n = GRID[k / 6 | 0], s = 1 << k % 6, m = (n - 1) / s, a = new Uint32Array(m * m * 36); let i = 0; for (let f = 0; f < 6; f++) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const k = f * n * n + (y * n + x) * s, b = k + s, c = k + s * n, d = c + s, o = (x + y) & 1; a[i++] = k; a[i++] = c; a[i++] = o ? b : d; a[i++] = o ? b : k; a[i++] = o ? c : d; a[i++] = o ? d : b; } const e = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); return { e, count: a.length }; })();
  const SIZE = 36, inst = gl.createBuffer(), vao = gl.createVertexArray(), none = gl.createVertexArray(), bins = [...Array(18)].map(() => ({ a: new Float32Array(SIZE * 32), n: 0 })); let room = 0; gl.bindVertexArray(vao); for (let i = 0; i < 9; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  const WHOLE = { g: 0, n: GRID[0], x: 0, y: 0 }, NIL = [0, 0, 0], QI = [0, 0, 0, 1];
  // px 是这块石头在屏幕上的半径（像素），用来挑精度。lean：显卡吃力时三角形画粗一档
  let lean = 0;
  const stone = (o, s, kind, px, at, scale, off, x, q, u, crack, own) => { const k = s.g * 6 + clamp(Math.floor(Math.log2((lean ? 9.2 : 4.6) * (s.n - 1) / Math.max(px, 1))), 0, LAST[s.g]), b = bins[k]; if ((b.n + 1) * SIZE > b.a.length) { const a = new Float32Array(b.a.length * 2); a.set(b.a); b.a = a; } const a = b.a; let i = SIZE * b.n++;
    const c = o.pos, w = o.rot, l = o.lit; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = o.r; a[i + 4] = w[0]; a[i + 5] = w[1]; a[i + 6] = w[2]; a[i + 7] = w[3]; a[i + 8] = at[0]; a[i + 9] = at[1]; a[i + 10] = at[2]; a[i + 11] = scale; a[i + 12] = kind ? s.x : Math.max(0, 6.5 - Math.log2(Math.max(px, 4))); a[i + 13] = s.y; a[i + 14] = s.n; a[i + 15] = kind; a[i + 16] = off[0]; a[i + 17] = off[1]; a[i + 18] = off[2]; a[i + 19] = x; a[i + 20] = q[0]; a[i + 21] = q[1]; a[i + 22] = q[2]; a[i + 23] = q[3]; a[i + 24] = u; a[i + 25] = crack; a[i + 26] = own; a[i + 27] = o.seed || 0; a[i + 28] = l[0]; a[i + 29] = l[1]; a[i + 30] = l[2]; a[i + 31] = o.r; a[i + 32] = l[3]; a[i + 33] = l[4]; a[i + 34] = l[5]; a[i + 35] = l[3] > 1e-4 ? 1 : 0; };
  // 影子只算主角这一片
  const SHADE = 1536, shade = gl.createTexture(), sf = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, shade); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0); gl.drawBuffers([gl.NONE]);
  const kz = norm(KEY), kx = norm(cross([.65, .76, 0], kz)), ky = cross(kz, kx), SR = 2.6, SM = new Float32Array([0, 1, 2].flatMap(i => [kx[i] / SR, ky[i] / SR, -kz[i] / 6, 0]).concat(0, 0, 0, 1));
  // 光点
  const vaoOf = (list, usage = gl.STATIC_DRAW) => { const v = gl.createVertexArray(), bufs = []; gl.bindVertexArray(v); let loc = 0; for (const [arr, n] of list) { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, usage); for (let i = 0; i < n / 4; i++, loc++) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, n * 4, i * 16); gl.vertexAttribDivisor(loc, 1); } } return { v, bufs }; };
  const seeds = [], ids = []; all.forEach((o, i) => { for (let n = i ? Math.round(Math.max(8, 760 / (Z0 - o.c[2]))) : 1100; n--;) { seeds.push(r(), r(), r(), r()); ids.push(i, 0, o.brk, 0); } if (i > 4) { seeds.push(0, 0, 0, 0); ids.push(i, 1, 0, 0); } });
  const FOG = 44, sparks = vaoOf([[new Float32Array(seeds), 4], [new Float32Array(ids), 4]]), way = 5200, trails = vaoOf([[new Float32Array(way * 4).map(() => r()), 4]]), fog = vaoOf([[new Float32Array((FOG + 1) * 4).map(() => r()), 4], [new Float32Array((FOG + 1) * 4).map((_, i) => +(i === FOG * 4)), 4]]);
  let paths = react(all, 0, HIT, r); const flights = vaoOf([[paths, 8]], gl.DYNAMIC_DRAW);
  const from = { P0: [-7.5, -.5, 3.2], P1: [-2.9, -1.35, 1.9] }, goal = o => add(o.c, o.imp, o.r * .98); let runs = [{ ...from, P2: goal(all[0]), t0: HIT, end: 1e9, i: 0 }];

  // ——— 画布 ———
  let F = 1, C = [0, 0], LY = 0, main = null, mips = [], beam = null, T = still ? REST : seek || .86; const eye = [0, 0], want = [0, 0];
  const drop = m => { if (!m) return; gl.deleteTexture(m.t); gl.deleteFramebuffer(m.f); if (m.b) { gl.deleteFramebuffer(m.m); m.b.forEach(x => gl.deleteRenderbuffer(x)); } };
  const target = (w, h, deep) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const o = { t, f, w, h };
    if (deep) { o.m = gl.createFramebuffer(); o.b = [gl.createRenderbuffer(), gl.createRenderbuffer()]; gl.bindFramebuffer(gl.FRAMEBUFFER, o.m); [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([k, at], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, o.b[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, k, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, o.b[i]); }); } return o; };
  const crop = () => { D = A * q; let x = main.vw = Math.max(16, Math.round(main.w * q)), y = main.vh = Math.max(16, Math.round(main.h * q)); for (const m of mips) { x = m.vw = Math.ceil(x / 2); y = m.vh = Math.ceil(y / 2); } beam.vw = mips[1].vw; beam.vh = mips[1].vh; }; // 每一层实际用到左下角多大一块
  const shed = () => { [main, beam, ...mips].forEach(drop); main = beam = null; mips = []; }; // 没人看的时候把显存还回去，画布上留着最后一帧
  const size = () => {
    if (dead || !fit() && main || !W) return; const b = cv.getBoundingClientRect(), w = W, h = H;
    shed(); main = target(cv.width, cv.height, true); mips = []; for (let x = cv.width, y = cv.height; mips.length < 7 && Math.min(x, y) > 8;) mips.push(target(x = Math.ceil(x / 2), y = Math.ceil(y / 2))); beam = target(mips[1].w, mips[1].h); crop();
    const a = W / H; if (a > 1.05) { const k = Math.min(1, .55 + .45 * (a - 1.05) / .55); F = 1.95 * k; C = [a * .205, -.06 - (1 - k) * .30]; LY = 0; } else { F = Math.min(1.35, 2.05 * a); C = [a * .09, Math.max(-.22, -.5 + F * .255)]; LY = .19 * F; }
    words = [...host.querySelectorAll('h1, .wrap p, .btn, .jr-again')].map(e => { const t = document.createRange(); t.selectNodeContents(e); const q = (e.matches('.btn, .jr-again') ? e : t).getBoundingClientRect(); return [(q.left - b.left - w / 2) / h, (h / 2 - q.bottom + b.top) / h, (q.right - b.left - w / 2) / h, (h / 2 - q.top + b.top) / h]; }); plate.fill(0); words.slice(0, 4).forEach((w, i) => plate.set(w, i * 4)); all.forEach((o, i) => { o.off = i > 0 && clear(o.c, o.r * 1.25) < .4; });
    draw();
  };
  // 文字周围留空：按标题、说明和按钮的实际位置算，返回 0 到 1，0 是正好压在字上
  let words = []; const plate = new Float32Array(16); const room4 = (x, y, rad) => { let k = 1; for (const [a, b, c, d] of words) k = Math.min(k, (Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) - rad - .015) / .07); return clamp(k); }, rise = z => LY * (1 - step(-26, -15, z)), clear = (p, rad) => { const g = F / (Z0 - p[2]); return room4(C[0] + p[0] * g, C[1] + p[1] * g + rise(p[2]), rad * g); };
  // 每块石头这一刻的样子：x 多热，crack 裂纹爬到哪，out 崩开了多久，gap 张开的比例（再撞一次之前会先合拢）
  const pose = o => {
    if (T >= o.next) { o.hit = o.next; o.next = o.mend = 1e9; } const u = T - o.hit, e = u - o.brk, w = 1 - step(0, 1, T - o.mend); o.gap = w; o.on = u > 0 && w > 0;
    o.x = o.on ? (e < 0 ? .5 + .56 * step(0, o.brk, u) : o.rest + (1.06 - o.rest) * Math.exp(-e / 2.6)) * w : 0; o.crack = o.on ? w : 0; if (o.on && e < 0) { const k = u / o.brk * 3, i = Math.floor(k); o.crack = clamp((i + step(0, .55, k - i)) / 3 + .06); } o.out = o.on && w > 0 ? Math.max(0, e) : 0;
    const kick = u > 0 ? .055 * (1 - Math.exp(-u * 14)) * (1 + 1.2 * Math.exp(-u * 5)) * w : 0; o.pos = add(o.c, o.imp, -kick * o.r); o.rot = o.set ? qmul(spin(o.axis, o.w * T), o.q) : spin([.2, .96, .2], .05 * Math.sin((T - HIT) * .13)); // 主角只轻轻摇，撞击面一直朝着来路
    o.light = o.off ? 0 : 1.15 * o.x ** 3 * step(0, .25, o.out);
  };
  const draw = () => {
    if (!main || !post.on) return; for (const b of bins) b.n = b.own = 0; all.forEach(pose); const hero = all[0], stony = stock.atlas ? 2 : stock.L && T < HIT + BREAK ? 1 : 0;
    all.forEach((o, i) => { data.set([...o.pos, o.r], i * 4); data.set([...o.imp, o.on ? o.hit : 1e9], (N + i) * 4); data.set([o.off || !i ? 0 : o.x, o.out, 0, 0], (2 * N + i) * 4); }); gl.bindTexture(gl.TEXTURE_2D, info); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 3, gl.RGBA, gl.FLOAT, data);
    const wide = hero.r * F / (Z0 - hero.c[2]) * H * D * .71, crumbs = () => {
      if (hero.on && stony > 1) for (const b of bits) { const t = hero.out - b.wait + (b.wait < 0 ? Math.min(0, T - hero.hit - BREAK) : 0); if (t <= 0) continue; const k = 1 - Math.exp(-b.rate * t), d = b.amp * k, a = b.from, g = hero.gap * Math.min(1, t * 12) * clear(add(hero.pos, add(a, b.dir, d), hero.r), hero.r * b.size * .5), x = hero.x * (.25 + .75 * Math.exp(-t * (.9 - b.size * 2))), s = b.s; stone(hero, s, 1, s.size * b.size * wide, s.c, b.size * g, [a[0] * .92 - s.c[0] + b.dir[0] * d + .02 * Math.sin(T * .3 + b.ph), a[1] * .92 - s.c[1] + b.dir[1] * d + .02 * Math.sin(T * .26 + b.ph * 2), a[2] * .92 - s.c[2] + b.dir[2] * d], x, spin(b.axis, b.ang * (k + t * .012)), t + 2, 1, hero.light); }
      for (const b of bins) b.own = b.n; };
    if (stony) for (const o of all) { if (o.off) continue; if (o.set) { const g = F / (Z0 - o.c[2]), m = o.r * 1.7 * g; if (Math.abs(C[0] + (o.c[0] - eye[0]) * g) > W / H / 2 + m || Math.abs(C[1] + (o.c[1] - eye[1]) * g + rise(o.c[2])) > .5 + m) continue; }
      const px = o.r * F / (Z0 - o.c[2]) * H * D, l = o.lit = [0, 0, 0, 0, 0, 0]; let sum = 0; for (const [w, j] of o.near) { const p = all[j], k = w * p.light; if (k < 1e-5) continue; sum += k; for (let a = 0; a < 3; a++) l[a] += p.c[a] * k; } if (sum) { for (let a = 0; a < 3; a++) l[a] /= sum; const c = Math.min(sum * 9, 3); l[3] = c; l[4] = c * .30; l[5] = c * .07; }
      if (!o.out) { stone(o, WHOLE, 0, px, NIL, 1, NIL, o.x, QI, 0, o.crack, 0); if (o === hero) crumbs(); continue; }
      const S = sets[o.set], u = o.out, own = o.light * (o.set ? .8 : 1), life = Math.min(1, u / 6); stone(o, S.core, 2, px * .5, NIL, 1, NIL, o.x, QI, u, 1, 0);
      for (const s of S.seeds) { const t = Math.max(0, u - s.wait), k = (1 - Math.exp(-s.rate * t)) * o.gap, m = life * o.gap * .018, d = s.amp * k * o.open; stone(o, s, 1, px * s.size * .62, s.c, 1, [s.dir[0] * d + m * Math.sin(T * .31 + s.ph), s.dir[1] * d + m * Math.sin(T * .27 + s.ph * 2), s.dir[2] * d], o.x, spin(s.axis, s.ang * k * o.open + m * 2.2 * Math.sin(T * .23 + s.ph * 3)), u, 1, own); }
      if (o === hero) crumbs();
    }
    // 飞来的那一颗：一小块烧红的石头
    const w = runs.at(-1), k = clamp((T - w.t0 + 1.2) / 1.2), at = [0, 1, 2].map(j => (1 - k) ** 2 * w.P0[j] + 2 * k * (1 - k) * w.P1[j] + k * k * w.P2[j]), since = Math.max(0, T - w.t0); if (k > 0 && !since && stony > 1) { const s = sets[0].seeds[27]; stone({ pos: at, rot: QI, r: 1, lit: [0, 0, 0, 0, 0, 0] }, s, 1, 40, s.c, .20 * (.7 + .3 * k), mul(s.c, -1), 1.1, spin(s.axis, T * 9), 0, 1, 0); }
    let n = 0; const runsOf = []; bins.forEach((b, i) => { if (b.n) { runsOf.push([i, n, b.n]); n += b.n; } }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, inst); if (n * SIZE * 4 > room) gl.bufferData(gl.ARRAY_BUFFER, room = n * SIZE * 5, gl.DYNAMIC_DRAW); for (const [i, at, m] of runsOf) gl.bufferSubData(gl.ARRAY_BUFFER, at * SIZE * 4, bins[i].a.subarray(0, m * SIZE));
    // 撞上和崩开时镜头顺着撞击的方向被推一下，再回来。不来回抖，抖起来亮块会闪
    const hu = T - w.t0, jolt = e => e > 0 ? Math.exp(-e * 5.5) * Math.sin(e * 13) : 0, sh = still ? 0 : .010 * jolt(hu) + .016 * jolt(hu - all[w.i].brk), CC = [C[0] + sh, C[1] + sh * .5];
    const use = p => { const u = p.u; gl.useProgram(p.p); gl.uniform2f(u.R, W, H); gl.uniform1f(u.D, D); gl.uniform1f(u.T, T); gl.uniform1f(u.F, F); gl.uniform1f(u.Z0, Z0); gl.uniform1f(u.LY, LY); gl.uniform2f(u.C, ...CC); gl.uniform2f(u.RO, ...eye); if (u['WD[0]']) gl.uniform4fv(u['WD[0]'], plate); return u; };
    const stones = (u, own) => { gl.uniform1i(u.AT, 0); gl.uniform1i(u.A, 1); gl.uniform1i(u.B, 2); gl.uniform1i(u.L, 3); gl.uniform1i(u.SD, 4); gl.uniformMatrix4fv(u.SM, false, SM); for (const [i, at, all] of runsOf) { const m = own ? bins[i].own : all; if (!m) continue; const { e, count } = tri(i); gl.bindVertexArray(vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let a = 0; a < 9; a++) gl.vertexAttribPointer(a, 4, gl.FLOAT, false, SIZE * 4, (at * SIZE + a * 4) * 4); gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0, m); } };
    const quads = (o, n) => { gl.bindVertexArray(o.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }, bind = (i, k, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(k, t); };
    if (stony) { bind(0, gl.TEXTURE_2D, stock.atlas || null); bind(1, gl.TEXTURE_CUBE_MAP, stock.A); bind(2, gl.TEXTURE_CUBE_MAP, stock.B); bind(3, gl.TEXTURE_3D, stock.L); bind(4, gl.TEXTURE_2D, null); bind(5, gl.TEXTURE_2D, info); }
    gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.depthMask(true); // 石料分批做，歇手时可能还开着裁剪，不关掉这一帧只画出一小块，别处全黑
    let u; if (stony) { gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SHADE, SHADE); gl.clear(gl.DEPTH_BUFFER_BIT); u = use(cast); gl.uniform1f(u.SH, 1); stones(u, true); bind(4, gl.TEXTURE_2D, shade); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.m); gl.viewport(0, 0, main.vw, main.vh); gl.clearColor(.0056, .0061, .0070, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (stony) { u = use(rock); gl.uniform1f(u.SH, 0); gl.uniform1f(u.KEYI, 5 * step(0, .9, lit)); gl.uniform3f(u.IMP, ...IMP); gl.uniform4f(u.HD, ...(since ? w.P2 : at), k > 0 ? (since ? .5 * Math.exp(-since * 6) : .16 * Math.min(1, k * 4)) : 0); gl.uniform4f(u.HL, ...hero.pos, hero.light * 5); stones(u); } gl.disable(gl.CULL_FACE);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE); use(shard); quads(flights, paths.length / 8); if (stony) { u = use(spark); gl.uniform1i(u.ND, 5); quads(sparks, ids.length / 4); }
    for (const w of runs) { u = use(trail); for (const k of ['P0', 'P1', 'P2']) gl.uniform3f(u[k], ...w[k]); gl.uniform2f(u.TT, w.t0 - 1.2, w.t0); gl.uniform1f(u.U, Math.exp(-Math.max(0, T - w.end) * 1.6)); quads(trails, way); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, main.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main.f); gl.blitFramebuffer(0, 0, main.vw, main.vh, 0, 0, main.vw, main.vh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // 辉光：逐级缩小，再逐级叠回来；尘和光柱在四分之一大小的那一层上加进去
    gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0);
    const pass = (p, src, dst, set) => { gl.bindVertexArray(none); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.vw : cv.width, dst ? dst.vh : cv.height); gl.useProgram(p.p); gl.bindTexture(gl.TEXTURE_2D, src.t); if (p.u.first) gl.uniform1f(p.u.first, +(src === main)); if (p.u.E) gl.uniform2f(p.u.E, 1 / src.w, 1 / src.h); if (p.u.K) gl.uniform2f(p.u.K, src.vw / src.w, src.vh / src.h); set?.(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const add2 = v => { v ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); };
    pass(down, main, mips[0]); pass(down, mips[0], mips[1]); const g = F / (Z0 - hero.pos[2]), sun = [((CC[0] + hero.pos[0] * g) * H / W) + .5, CC[1] + hero.pos[1] * g + .5];
    if (stony && hero.light > .001) { pass(ray, mips[1], beam, u => { gl.uniform2f(u.O, ...sun); gl.uniform1f(u.len, .10); }); add2(1); gl.blendColor(0, 0, 0, 0); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.blendColor(0, 0, 0, .12 + .38 * Math.exp(-hero.out * .7)); pass(ray, beam, mips[1], u => { gl.uniform2f(u.O, ...sun); gl.uniform1f(u.len, .72); }); }
    if (stony && hero.on) { add2(1); u = use(dust); gl.uniform1i(u.L, 3); gl.uniform4f(u.HC, ...hero.pos, hero.r); gl.uniform3f(u.IMP, ...IMP); gl.uniform1f(u.U, T - hero.hit); gl.uniform1f(u.X, hero.x); gl.uniform1f(u.BR, BREAK); gl.bindFramebuffer(gl.FRAMEBUFFER, mips[1].f); gl.viewport(0, 0, mips[1].vw, mips[1].vh); quads(fog, FOG + 1); }
    add2(0); for (let i = 2; i < mips.length; i++) pass(down, mips[i - 1], mips[i]); add2(1); for (let i = mips.length - 1; i > 0; i--) pass(up, mips[i], mips[i - 1]); add2(0);
    bind(1, gl.TEXTURE_2D, mips[0].t); gl.activeTexture(gl.TEXTURE0); pass(post, main, null, u => { gl.uniform1i(u.S, 0); gl.uniform1i(u.B, 1); gl.uniform2f(u.KB, mips[0].vw / mips[0].w, mips[0].vh / mips[0].h); });
  };

  // ——— 时间 ——— 停下来以后余热还在慢慢起伏，所以一直在画，但减到每秒三十帧；滚出画面或切走标签就停
  let seen = true, lit = seek || still ? 1 : 0, spent = 0; const beats = [];
  // ——— 清晰度 ——— 慢了先降到七成五，再把三角形画粗，再降到六成；降到底还是每秒不到十五帧，就换成静止画面，不让人一直卡着。顺了几秒再一档一档升回去，升了又慢就等更久
  const meter = pace(); let ease = 0, need = 4000, rose = false, sunk = 0, calm = false, run0 = null, full = false;
  const set = (d, l) => { q = Math.min(1, Math.max(d, .6) / A); lean = l; crop(); meter.reset(); };
  const tune = m => {
    const beat = meter.beat;
    if (calm) { if (full) return; if (m > beat * 1.32) { full = true; set(...run0); } else if (q < 1 || lean) set(D * 1.2, 0); return; } // 停下来以后每帧时间宽裕一倍，能升就升
    if (m > beat * 1.32) {
      if (rose) need = Math.min(need * 2, 64000); rose = false; ease = 0;
      if (meter.thrift(m)) return set(A, 0);
      const low = D < .61 || q === 1 && A < .61; if (low && lean) { sunk = m > 66 ? sunk + meter.span : 0; if (sunk > 2500) quit(); return; }
      if (m > 110) set(.6, 1); else if (D > .76) set(Math.max(.75, D * clamp(Math.sqrt(beat * .92 / m), .6, .86)), lean); else if (!lean) set(D, 1); else set(.6, 1);
    } else { sunk = 0; meter.smooth(); ease = m < beat * 1.07 ? ease + meter.span : 0; if (ease > need && (q < 1 || lean)) { ease = 0; rose = true; if (D < .74) set(.75, 1); else set(lean ? D : D * 1.2, 0); } }
  };
  // 开场分步：yield 1 表示交给显卡一份活，这一帧就到此为止；yield 0 表示有空可以接着做
  const boot = (function* () {
    const t0 = performance.now(); while (!met(sent) && performance.now() - t0 < 1000) { gl.flush(); yield 1; }
    for (const p of [trail, shard, down, up, post]) { while (!done(p)) yield 1; take(p); if (dead) return; if (!khr) yield 1; } post.on = true; cv.style.opacity = ''; yield 1;
    rock = make(RV, RF); gl.flush(); yield 1; for (const [v, f] of TOOLS(STYLE)) tools.push(make(v, f)); gl.flush(); yield 1; cast = make(RV, '#version 300 es\nprecision lowp float; void main(){}'); spark = make(SV, DF); dust = make(MV, MF); ray = make(PV, RAY); gl.flush(); yield 1;
    for (const p of [...tools, spark, dust, ray, cast, rock]) { while (!done(p)) yield 1; take(p); if (dead) return; yield +!khr; } spent = 0; rock.on = true; // 等编译不占显卡，页面是顺的，慢一点也值得等；从这里开始才算显卡的账
    const px = 1.3 * F / Z0 * H * A; for (const s of quarry(gl, tools, sets, clamp(Math.ceil(px * 2.8 / 256) * 256, 512, 1024), stock, timed)) { chain = Math.max(chain, 0); yield 1; } chain = -1; if (stock.slow) return quit();
    sets.forEach((s, k) => { s.core = stock.slot(k, -1); s.seeds.forEach((o, i) => Object.assign(o, stock.slot(k, i))); }); for (let i = 0; i < 18; i++) if (i % 6 <= LAST[i / 6 | 0]) { tri(i); yield 0; }
    // 最费显卡的是崩开以后那几秒。撞上之前先在幕后把那一刻画几遍，量出要多久，挑好清晰度再放；不然崩到一半才发现慢，正好卡在最好看的那一下。头一遍还要准备程序，不算数
    if (!seek && !still) {
      const kept = all.map(o => [o.hit, o.next, o.mend]), peek = at => { const t = T; T = at; draw(); T = t; all.forEach((o, i) => { [o.hit, o.next, o.mend] = kept[i]; }); }; for (const t of [HIT + BREAK + .3, PEAK]) { peek(t); gl.flush(); for (let i = 0; i < 6; i++) yield 1; }
      let idle = 1e9; for (let i = 0; i < 3; i++) idle = Math.min(idle, yield* timed()); // 什么都不画也要等这么久，扣掉
      for (let i = 0; i < 4; i++) { let ms = 1e9; for (let k = 0; k < 3 && ms > 14; k++) { peek(PEAK); ms = Math.min(ms, (yield* timed()) - idle); } if (dead) return; if (ms < 14) { const b = beats.sort((x, y) => x - y)[beats.length >> 1]; if (b > 28 && b < 38) meter.beat = b; break; } if (D < .61 && lean) { if (ms > 66) return quit(); break; } if (ms > 45) set(.6, 1); else set(D * Math.sqrt(clamp((13 / ms - .4) / .6, .2, .9)), ms > 28 ? 1 : lean); }
    }
    if (veil) { T = REST; lit = 1; draw(); uncover(); if (!still) setTimeout(() => strike(0), 1800); } yield 1; // 已经换成静止画面了，就从那一刻接上，再从头撞一次
  })();
  const work = () => { const t = performance.now(); while (busy && performance.now() - t < 5) { let s; try { s = boot.next(); } catch (e) { console.error(e); return quit(); } if (s.done || dead) { busy = false; meter.reset(8); } if (s.done || s.value) break; } };
  const tick = now => {
    raf = 0; if (dead || !seen || document.hidden) return; if (!main) { size(); meter.reset(6); } if (calm && now - last < 30) { raf = requestAnimationFrame(tick); return; }
    const ms = now - last, dt = Math.min(.1, ms / 1000 || .016), hit = T - runs.at(-1).t0; last = now; if (busy) { beats.push(ms); if ((spent += Math.min(ms, 500)) > (!rock?.on ? 40000 : stock.L ? 12000 : 7000)) return quit(); if (chain > 0) chain = 0; work(); if (dead) return; } if (still) { if (busy) raf = requestAnimationFrame(tick); else draw(); return; }
    if (stock.L) lit += dt; T = Math.min(T + dt * (hit > 0 && hit < .03 ? .28 : stock.L || seek ? 1 : .4), busy ? seek || HIT - .05 : 1e9); again?.toggleAttribute('data-on', hit > 7); // 撞上的那一瞬顿一下
    if (!busy) { const m = meter.frame(calm ? ms / 2 : ms); if (m) tune(m); if (dead) return; const c = hit > 9 && Math.hypot(want[0] - eye[0], want[1] - eye[1]) < .004; if (c !== calm) { calm = c; ease = 0; if (c) { run0 = [D, lean]; meter.reset(); } else set(...run0); } }
    for (const i of [0, 1]) eye[i] += (want[i] - eye[i]) * Math.min(1, dt * 2.2);
    if (!(busy && wait && now - wait > 40)) draw(); raf = requestAnimationFrame(tick); // 显卡还在忙开场的活，来路就少画几帧，别再往上堆
  };
  const run = () => { if (raf || dead || still && !busy || !seen || document.hidden) return; last = performance.now(); meter.reset(); raf = requestAnimationFrame(tick); };
  // 再撞一次：碎块先合拢，再从画面外飞向选中的那一块
  const strike = i => {
    const w = runs.at(-1); if (still || dead || T < w.t0 + 3) return; full = false; const o = all[i], t0 = T + 1.25; w.end = T; for (const p of all) if (p.hit < 1e8) p.mend = Math.min(p.mend, T); runs = [w, { P0: from.P0, P1: from.P1.map((v, k) => k === 2 ? Math.min(1.9, (o.c[2] + from.P0[2]) / 2 + .3) : v + o.c[k] * .5), P2: goal(o), t0, end: 1e9, i }];
    paths = react(all, i, t0, r); gl.bindBuffer(gl.ARRAY_BUFFER, flights.bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, paths, gl.DYNAMIC_DRAW); again?.removeAttribute('data-on'); run();
  };
  new ResizeObserver(() => { meter.reset(6); size(); }).observe(cv); new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }).observe(host);
  let idle; document.addEventListener('visibilitychange', () => { clearTimeout(idle); if (document.hidden) idle = setTimeout(shed, 5000); else run(); }); // 切走一会儿就还显存，切回来再要（见 tick）
  addEventListener('pagehide', shed); addEventListener('pageshow', e => { if (e.persisted) { size(); run(); } }); cv.addEventListener('webglcontextlost', fail);
  // 编译好以后，七秒还没做出石头的表面、十二秒还没全好（见 tick），就留在静止画面上，把显卡让出来
  if (still) cover(); else for (const [ms, late] of [[1200, () => !post.on], [2500, () => !stock.L], [5000, () => busy]]) setTimeout(() => { if (!dead && late()) cover(); }, ms); // 第一帧、石头、开撞，哪一样迟迟不来，都先给静止画面，不让人对着空场景等
  if (!still) {
    host.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const b = cv.getBoundingClientRect(); want[0] = ((e.clientX - b.left) / b.width - .5) * .7; want[1] = (.5 - (e.clientY - b.top) / b.height) * .4; });
    host.addEventListener('pointerleave', () => { want[0] = want[1] = 0; });
    host.addEventListener('click', e => { if (e.target.closest('a,button')) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left - W / 2) / H, y = (H / 2 - e.clientY + b.top) / H; let hit = 0, best = 1e9; all.forEach((o, i) => { const k = F / (Z0 - o.c[2]), d = Math.hypot(C[0] + o.c[0] * k - x, C[1] + o.c[1] * k + rise(o.c[2]) - y) / Math.max(o.r * k, .03); if (d < best) { best = d; hit = i; } }); strike(hit); });
    again?.addEventListener('click', () => strike(0));
  }
  size(); run();
  if (location.hash.includes('lab')) (function wait() { if (busy) return setTimeout(wait, 30); seen = false; lit = 1; window.__draw = t => { T = t; draw(); }; })();
}
