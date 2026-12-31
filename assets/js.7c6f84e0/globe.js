// 地球：每个爆点是 data/intel 里真实的一起事件，位置只精确到国家。
// 画面分五层：行星本体（逐像素光照，坑和地形一起参与，爆炸会照亮周围的陆地和云）→ 余温 → 贴着球面的冲击波 → 体积火球 → 泛光和调色。
// 选中日期之前的每一起都留着一个坑，选中的那几天最热，往前越来越凉。坑画进一张经纬度贴图（坡度、明暗、覆盖），还有多热另存一张小的，所以有多少坑都不影响每帧的开销，换日子或炸出新坑时才重画。
// 爆炸的一切都是（引爆时刻、种子、时间）的函数，可以直接跳到任意时刻。
import { LAND, WATER, EDGE, rings } from './land.js';

const rad = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
export const LIFE = 9; // 一次爆炸从闪光到完全沉下去的秒数
// 按等级从重到轻：火球半径、火球烧几秒、冲击波走多远、坑的半径、坑挤在一起时最多缩到几成（缩完轻的也不会比重的大）、照亮周围的强度。长度的单位是弧度
const SIZE = { fire: [.112, .066, .040, .026], burn: [7.5, 5, 3.6, 2.8], ring: [.70, .40, .23, .14], pit: [.0260, .0165, .0110, .0078], tight: [.70, .67, .71, .60], light: [2.1, .78, .34, .15] };

const PAL = `const vec3 INK=vec3(.0056,.0061,.0070),WINE=vec3(.156,.0060,.0176),RED=vec3(.672,.0075,.0343),ORG=vec3(1.,.2747,.0212),APR=vec3(1.,.6445,.4233),CRM=vec3(1.,.8714,.7157);
vec3 ramp(float h){ vec3 c=mix(WINE,RED,smoothstep(.0,.30,h)); c=mix(c,ORG,smoothstep(.22,.55,h)); c=mix(c,APR,smoothstep(.55,.86,h)); return mix(c,CRM,smoothstep(.84,1.1,h)); }`;
// 相机固定在原点朝 -z 看，球心在 K，M 把地面坐标转到相机坐标。屏幕坐标以画布高度为 1
const HEAD = `#version 300 es
precision highp float; precision highp sampler3D;
uniform vec2 R,C; uniform float D,F,T,NOW; uniform vec3 K; uniform mat3 M; ${PAL}
const float FIRE[4]=float[](${SIZE.fire}),RING[4]=float[](${SIZE.ring});
vec2 proj(vec3 c){ return C+F*c.xy/-c.z; } vec4 clip(vec2 s){ return vec4(s*2.*vec2(R.y/R.x,1.),0,1); }
vec3 ray(vec2 s){ return normalize(vec3((s-C)/F,-1.)); }`;
const TRI = `#version 300 es
void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1); }`;
const NOISE = `float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec3 p,int n){ float a=.5,s=0.,w=0.; for(int i=0;i<n;i++){ s+=a*vn(p); w+=a; p=mat3(.0,1.6,1.2,-1.6,.72,-.96,-1.2,-.96,1.28)*p+7.3; a*=.5; } return s/w; }`;

/* ——— 地表底图，开场算一次 ——— R 海陆，G 地形，B 云，A 细纹 */
const BAKE = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 R; uniform float E; out vec4 o; ${NOISE}
vec2 eq(vec3 n){ return vec2(atan(n.x,n.z)/6.2831853+.5,.5-asin(clamp(n.y,-1.,1.))/3.1415927); }
float mask(vec3 n){ vec2 u=eq(n),p=1./vec2(textureSize(S,0)); return (texture(S,u).r*2.+texture(S,u+p*vec2(1,.4)).r+texture(S,u+p*vec2(-1,-.4)).r+texture(S,u+p*vec2(.4,-1)).r+texture(S,u+p*vec2(-.4,1)).r)/6.; }
void main(){ vec2 u=gl_FragCoord.xy/R; float lon=(u.x-.5)*6.2831853,lat=(.5-u.y)*3.1415927; vec3 n=vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon));
  vec3 w=vec3(fbm(n*26.,4),fbm(n*26.+19.,4),fbm(n*26.+43.,4))-.5,w2=vec3(vn(n*150.),vn(n*150.+9.),vn(n*150.+27.))-.5;
  float m=mask(normalize(n+(w*.034+w2*.006)*E));
  float a=fbm(n*5.+3.,5),b=1.-abs(fbm(n*13.+vec3(a*2.),6)*2.-1.),h=pow(b,2.6)*smoothstep(.32,.68,a)*1.1+.35*fbm(n*46.,4)*a;
  vec3 q=n*vec3(2.3,4.2,2.3); vec3 v=vec3(fbm(q+11.,4),fbm(q+31.,4),fbm(q+53.,4)); float c=fbm(q*1.5+v*3.4,7);
  o=vec4(m,clamp(h,0.,1.),c,fbm(n*90.,4)); }`;

/* ——— 坑 ——— 一个坑一小片，画进经纬度贴图。R、G 是向东、向北的坡度，B 明暗（0 焦黑，1 翻起来的灰白边），A 盖住多少地面。
   新坑轮廓分明；放得越久越平、边越软，形状也越歪。裂纹按地面位置算，不是每个坑一套，所以挨着的老坑连成一片焦土，数不出一个个圆洞 */
const REACH = 2.9; // 炸出来的灰和焦痕铺到坑半径的几倍
const PITV = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec2 e; uniform float HOT; flat out vec4 c,v; flat out vec2 z; out vec2 u; // a：方向和半径；b：种子、等级、成形了几成、经度错开几圈；e：凉了几成、还有多热
void main(){ if(HOT>.5&&e.y<=0.){ gl_Position=vec4(9,9,9,1); return; } float R=a.w*${REACH},lat=asin(clamp(a.y,-1.,1.)),lon=atan(a.x,a.z); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; u=vec2((lon+q.x*min(R/max(cos(abs(lat)+R),.05),3.1))/6.2831853+.5,.5-(lat+q.y*R)/3.1415927); c=a; v=b; z=e; gl_Position=vec4((u+vec2(b.w,0))*2.-1.,0,1); }`;
// 落在坑的哪儿：x 是离坑心几个半径。越凉越歪：先按种子拉长，再按地面上的噪声推，挨着的坑被推向同一边
const PITQ = `precision highp float; precision highp sampler3D; uniform sampler3D N3; flat in vec4 c,v; flat in vec2 z; in vec2 u; out vec4 o; ${NOISE}
float tn(vec3 p){ p=p*1.9+.5; vec3 i=floor(p),f=p-i; return texture(N3,(i+f*f*(3.-2.*f))/32.).r; } // 查表的噪声，比现算的 vn 便宜得多
vec3 at(){ float lon=(u.x-.5)*6.2831853,lat=(.5-u.y)*3.1415927; return vec3(cos(lat)*sin(lon),sin(lat),cos(lat)*cos(lon)); }
float bent(vec2 q,vec3 n){ float a=v.x*19.; mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 p=m*q*mix(vec2(1),vec2(.72,1.18),z.x); return length(p)+z.x*((tn(n*31.)-.5)*1.9+(tn(n*83.+5.)-.5)*1.2); }`;
const PITF = `#version 300 es
${PITQ}
// 坑的截面，长度都以坑的半径为 1：平底、陡壁、翻起来的边，外面是一圈堆土
float H(vec2 q,float dig){ vec3 s=vec3(q*1.5,v.x*61.); float n=vn(s)-.5,m=vn(s*2.7+9.)-.5,x=length(q)*(1.+n*.34+m*.16),lip=.22+n*.24; float in_=smoothstep(.20,1.,x);
  float h=x<1.?mix(-dig,lip,in_*in_*(1.6-.6*in_)):lip*exp(-(x-1.)*3.1); return h+(m*.12+(vn(s*6.1)-.5)*.07)*smoothstep(1.9,.9,x); }
float net(vec3 n){ const mat3 A=mat3(.0,.8,.6,-.8,.36,-.48,-.6,-.48,.64),B=mat3(.36,.48,-.8,-.8,.6,.0,.48,.64,.6); vec3 p=A*n*25.; p+=(vec3(tn(p*.9+3.),tn(p*.9+17.),tn(p*.9+31.))-.5)*2.4; float a=tn(B*p)*.62+tn(A*p*1.9+7.)*.38,b=tn(A*p*2.6+5.)*.6+tn(B*p*4.7)*.4; return max(smoothstep(.86,1.,1.-abs(a*2.-1.)),smoothstep(.86,1.,1.-abs(b*2.-1.))*.6); } // 焦土上的裂纹
void main(){ vec3 n=at(),e=normalize(cross(vec3(0,1,0),c.xyz)),t=cross(c.xyz,e); if(dot(n,c.xyz)<.5) discard; vec2 q=vec2(dot(n,e),dot(n,t))/c.w; float x=length(q); if(x>${REACH}) discard;
  float s_=v.y,keep=mix(1.,s_<.5?.50:s_<1.5?.17:.0,z.x); // 凉透以后还剩几成坑的样子：最重的留着轮廓，轻的只剩焦痕
  float d=max(fwidth(q.x),.05),ang=atan(q.y,q.x),tone=0.,al=0.; vec2 g=vec2(0);
  if(keep>0.){ float dig=mix(.78,.46,s_/3.),h=H(q,dig); g=vec2(H(q+vec2(d,0),dig)-h,H(q+vec2(0,d),dig)-h)/d;
    vec3 s=vec3(q*1.5,v.x*61.); float w=x*(1.+(vn(s)-.5)*.34+(vn(s*2.7+9.)-.5)*.16),ray=vn(vec3(cos(ang)*4.2,sin(ang)*4.2,v.x*31.+x*.35)),grit=vn(vec3(q*5.,v.x*17.));
    float rim=exp(-pow((w-1.04)/.17,2.)),floor_=smoothstep(.95,.45,w); tone=mix(.20,.80,rim)*(.55+.7*grit); tone=mix(tone,.02+.05*grit,floor_); tone=mix(tone,.07,smoothstep(1.12,1.5,w)); // 坑底焦黑，边上翻出灰白的土，再往外是熏黑的一圈
    al=smoothstep(1.32,1.06,w)*.93; al=max(al,pow(smoothstep(${REACH},.9,x),1.5)*(.42+.75*smoothstep(.36,.72,ray))*.80); }
  if(keep<1.){ float b=bent(q,n),arm=smoothstep(.40,.78,vn(vec3(cos(ang)*2.6,sin(ang)*2.6,v.x*47.))),soot=max(smoothstep(2.3,.75,b),smoothstep(2.8,1.,b)*arm*.8)*mix(.97,.84,s_/3.),old=0.; vec2 gc=vec2(0); // 焦土：越靠中间越黑，边上化进地面里，还往外甩出几道
    if(soot>0.){ float k=c.w*.09,cr=net(n); gc=-vec2(net(n+e*k)-cr,net(n+t*k)-cr)*1.05*smoothstep(2.2,.9,b); old=mix(.10,.006,smoothstep(1.8,.3,b))*(.6+.8*vn(n*170.))*(1.-.75*cr); }
    g=mix(gc,g,keep); tone=mix(old,tone,keep); al=mix(soot,al,keep); }
  al*=v.z; o=vec4((clamp(g*.36,-.5,.5)+.5)*al,tone*al,al); }`;
// 余热：坑里还有多热，单独一张小贴图。挨着的取最热的，所以连着的几个坑是一整片热，不是一排亮点
const HOTF = `#version 300 es
${PITQ}
void main(){ vec3 n=at(),e=normalize(cross(vec3(0,1,0),c.xyz)),t=cross(c.xyz,e); if(dot(n,c.xyz)<.5) discard; vec2 q=vec2(dot(n,e),dot(n,t))/c.w; o=vec4(z.y*v.z*smoothstep(1.75,.25,bent(q,n)+(tn(n*70.)-.5)*.5)); }`;

/* ——— 行星 ——— L 是正在亮着的爆炸，xyz 方向，w 光源高度；LC 是颜色乘强度 */
const NB = 10, NL = NB + 4; // 最后四个留给升空的
const PLANET = HEAD + NOISE + `
uniform sampler2D B,CR,HT; uniform sampler3D N3; uniform vec3 SUN; uniform float LAND; uniform vec4 L[${NL}],LC[${NL}]; out vec4 o;
vec2 eq(vec3 n){ return vec2(atan(n.x,n.z)/6.2831853+.5,.5-asin(clamp(n.y,-1.,1.))/3.1415927); }
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
void main(){
  vec2 s=(gl_FragCoord.xy/D-R*.5)/R.y; vec3 d=ray(s); float b=dot(d,K),q=max(dot(K,K)-b*b,1e-5),px=1./(F*R.y*D)*b; float edge=(1.-sqrt(q))/px; vec3 c=vec3(0);
  vec3 near=(d*b-K)/sqrt(q); float up=max(sqrt(q)-1.,0.),day=dot(near,SUN); // near：视线离球心最近处的方向
  // 大气：背光一侧几乎看不见，朝着太阳的那一段烧成一道细边
  float lit=smoothstep(-.42,1.,day),hot=smoothstep(.50,1.,day);
  vec3 air=(mix(RED,ORG,.35)*exp(-up/.046)*.15+ORG*exp(-up/.016)*.50+APR*exp(-up/.0055)*1.4)*pow(lit,3.6)+CRM*exp(-up/.0030)*pow(hot,2.2)*6.5+vec3(.020,.0105,.0075)*exp(-up/.012);
  float cov=clamp(edge+.5,0.,1.);
  if(cov<1.){ c=air; // 星星很少，也很暗
    vec2 g=s*R.y/17.,gi=floor(g); float r=h21(gi+3.7); if(r>.984){ vec2 z=g-gi-.2-.6*vec2(h21(gi+9.1),h21(gi+5.3)); c+=mix(APR,CRM,h21(gi))*exp(-dot(z,z)*420./(D*.7))*(r-.984)*22.*smoothstep(.0,.1,up)*(.75+.25*sin(T*(.4+r)+gi.x)); } }
  if(cov>0.){
    vec3 pc=d*(b-sqrt(max(1.-q,0.)))-K,n=transpose(M)*pc; float ndv=clamp(-dot(pc,d),0.,1.); vec2 u=eq(n),dx=dFdx(u),dy=dFdy(u); dx.x=fract(dx.x+.5)-.5; dy.x=fract(dy.x+.5)-.5; dx*=.8; dy*=.8;
    vec4 t=textureGrad(B,u,dx,dy); float cl=cos(asin(clamp(n.y,-.999,.999))),e=1.6/float(textureSize(B,0).x);
    float hx=textureGrad(B,u+vec2(e/max(cl,.1),0),dx,dy).g-t.g,hy=textureGrad(B,u+vec2(0,e*2.),dx,dy).g-t.g,aw=fwidth(t.r)+.03,land=smoothstep(.5-aw,.5+aw,t.r);
    vec4 cr=textureGrad(CR,u,dx,dy); vec2 dig=(cr.rg*255.-128.)/127.*1.4; float pit=cr.a,ash=cr.b/max(pit,.02); // 坑：dig 坡度，pit 盖住多少，ash 从焦黑到灰白
    vec3 E=normalize(vec3(n.z,0,-n.x)),N=cross(n,E),nb=normalize(n-(E*hx-N*hy)*land*4.2*(1.-pit*.8)-(E*dig.x+N*dig.y)),nc=M*nb;
    float cloud=smoothstep(.50,.78,textureGrad(B,u+vec2(T*.00022,0),dx,dy).b)*.92, shore=exp(-pow((t.r-.5)/.26,2.))*(1.-land*.5);
    float al=mix(mix(.10,.42+.85*t.g+.35*(t.a-.5),land),.04+.80*ash,pit); // 反照率：海暗，陆地按地形起伏
    // 夜面：从左上方来的一点冷却后的余光，只够看出陆地和球的体积
    float moon=max(dot(nc,normalize(vec3(-.42,.56,.72))),0.); vec3 night=mix(vec3(.0010,.0010,.0012),vec3(.0215,.0160,.0136)*(.20+1.9*t.g+.6*(t.a-.4)),land*LAND);
    // 坑里的明暗按贴着地面从左上方来的光算，球转到哪儿都看得出凹下去；整体亮度仍跟着那点余光走
    float rake=dot(dig,normalize(vec2(-.72,.62)+1e-4)),lift=max(.36-1.10*rake,0.)/sqrt(1.+dot(dig,dig)); night=mix(night,mix(vec3(.0016,.0013,.0013),vec3(.084,.066,.056),ash)*lift*2.4*mix(.42,1.,land),pit*mix(.8,1.,land)); // 落在海里的那一半压暗，海岸线还看得见
    c=night*(.25+1.15*pow(moon,1.5))+vec3(.0150,.0108,.0092)*shore*(.3+moon)*LAND+vec3(.016,.0135,.0125)*cloud*moon*moon*.55;
    // 晨昏线：太阳在球背后，只有靠边的一段被照到。地形起伏压得很轻，免得山脊亮得像余烬：会发光的点只能是真实事件
    float sd=dot(normalize(mix(pc,nc,.30+.12*pit)),SUN),g=smoothstep(-.06,.62,sd); vec3 sun=mix(RED*.62+ORG*.10,mix(ORG,APR,.45),smoothstep(.0,.55,sd))*g*g*1.1; c+=sun*(al*.55+cloud*.75)*.95;
    // 余热：越热的地方缝越宽、越亮，凉下来只剩几道暗红的细缝。整张用同一个时间慢慢起伏，不分坑
    float ho=textureGrad(HT,u,dx,dy).r,warm=textureGrad(HT,u,dx*9.,dy*9.).r; if(warm>.004||ho>.004){ float n1=texture(N3,n*5.).r,n2=texture(N3,n*11.+n1*.35).r,n3=texture(N3,n*23.+n2*.25).r,vein=max(1.-abs(n2*2.-1.),(1.-abs(n3*2.-1.))*.95),h=clamp(ho*(.82+n1*.36),0.,1.),crack=smoothstep(mix(.98,.70,h),1.02,vein),beat=.88+.12*sin(T*.42+n1*9.+dot(n,vec3(7.,11.,5.)));
      c+=(ramp(h*.80)*crack*ho*(.22+h*h*1.15)+ramp(.10+.30*warm)*warm*(.030+.075*warm)*(.6+.8*n1))*beat*smoothstep(.0,.25,ndv); }
    c+=air*pow(1.-ndv,3.)*.9*lit+vec3(.030,.0165,.0115)*pow(1.-ndv,5.)*.55;
    // 爆炸照亮周围：陆地看得见地形，云被从下面点亮，海面只留一点反光
    for(int i=0;i<${NL};i++){ float I=LC[i].w; if(I<=0.) continue; float h=L[i].w; vec3 v=L[i].xyz*(1.+h)-n; float d2=dot(v,v),far=exp(-d2*3.4); if(d2>1.4) continue; vec3 l=v/sqrt(d2);
      float lam=max(dot(nb,l),0.)*.85+.15*max(dot(n,l),0.); vec3 hv=normalize(l-transpose(M)*d); float nh=max(dot(n,hv),0.),sp=(i<${NB}?pow(nh,90.):pow(nh,5.)*.13)*(1.-land);
      vec3 z=LC[i].rgb*I*h*h/(d2+h*h*.35)*far; c+=z*(al*lam*2.1+cloud*(.42+.5*lam)*1.25+sp*.7); }
    }
  o=vec4(c,cov); }`;

/* ——— 事件实例 ——— a：地面方向和等级；b：披露日、种子、引爆时刻、亮度（照亮周围的是 1，其余压暗） */
const INST = HEAD + `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; const float TAU=6.2831853;
vec2 quad(){ return vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; } const vec4 GONE=vec4(9,9,9,1);`;
// 刚炸完的那一阵：坑底的火光，只有选中的这几天（SPAN 天）有。平时的余热在行星那一层按热度贴图画。选中的那一起外面加一圈细线，多老的坑都能标
const EV = INST + `layout(location=2) in float w; uniform float HI,SPAN; out vec2 q,g; flat out vec4 v; flat out float wide;
void main(){ int k=int(a.w); float age=NOW-b.x,t=T-b.z,hi=float(gl_InstanceID)==HI?1.:0.; vec3 n=M*a.xyz,p=n+K; float face=dot(n,normalize(-p)); if(age<-.5||age>=SPAN+.5&&hi<.5||t<0.||face<.02){ gl_Position=GONE; return; }
  float cool=smoothstep(SPAN+.5,SPAN-.4,age),fresh=exp(-max(t-1.2,0.)*.55)*smoothstep(.1,1.4,t),heat=mix(.2,.74,cool)+fresh*.40; // 刚炸完最热
  float br=(.84+.16*sin(T*(.5+b.y*.9)+b.y*40.))*1.59*cool*smoothstep(0.,.4,t)*smoothstep(.02,.22,face)*(1.+fresh*1.5);
  wide=max(1.9,.0125/w); q=quad()*mix(1.5,wide+.3,hi); v=vec4(heat,br,b.y*50.,hi*(.8+.2*sin(T*2.2))*smoothstep(.02,.22,face)); float r=max(w,1.05/(F/-p.z*R.y)); vec3 e=normalize(cross(vec3(0,1,0),a.xyz)),u=cross(a.xyz,e),z=normalize(a.xyz+(e*q.x+u*q.y)*r);
  g=vec2(atan(a.x,a.z)/6.2831853+.5+q.x*r/max(length(a.xz),.05)/6.2831853,.5-asin(clamp(z.y,-1.,1.))/3.1415927); gl_Position=clip(proj(M*(z*1.0004)+K)); }`;
const EF = HEAD + `in vec2 q,g; flat in vec4 v; flat in float wide; out vec4 o; uniform sampler3D N3; uniform sampler2D CR;
void main(){ float d=length(q); float n=texture(N3,vec3(q*.30+v.z,v.z)).r,n2=texture(N3,vec3(q*.85+v.z*1.7,T*.02+v.z)).r; vec4 cr=texture(CR,g); vec2 dig=(cr.rg*255.-128.)/127.*1.4;
  float ash=cr.b/max(cr.a,.02),e=d*1.25+(n-.5)*1.1,vein=1.-abs(n2*2.-1.),crack=smoothstep(mix(.90,.55,v.x),1.,vein)*1.25+smoothstep(.50,.95,v.x)*.90,floor_=smoothstep(.92,.10,e)*smoothstep(.62,.20,ash); // 坑底裂开的缝最亮，越凉缝越细；翻起来的边挡住光
  float wall=max(dot(dig,q)/max(d,.2),0.)*smoothstep(1.2,.6,d),halo=exp(-d*d*2.4)*smoothstep(1.5,.8,d),h=v.x+(n2-.5)*.22-e*.20,px=fwidth(d),ring=(1.-smoothstep(px*.7,px*1.7,abs(d-wide)))*v.w; // 坑壁朝里的一面被映红
  o=vec4((ramp(h)*floor_*crack*(.22+h*h*1.25)+ramp(v.x*.60)*(halo*.10+wall*.09)*smoothstep(.12,.70,v.x))*v.y+CRM*ring*.9,0); }`;
// 冲击波：视线和球面求交，按到爆心的球面距离画，所以永远贴着地球
const RV = INST + `out vec2 s; flat out vec3 p; flat out vec4 v; flat out float dim;
void main(){ int k=int(a.w); float t=T-b.z,life=mix(2.6,5.2,smoothstep(3.,0.,a.w)); if(t<.05||t>life){ gl_Position=GONE; return; }
  float r=RING[k]*(1.-exp(-t*mix(1.5,.85,smoothstep(3.,0.,a.w)))),far=min(r*1.12+.01,1.5); dim=b.w; vec3 c=M*a.xyz*cos(far)+K; float w=sin(far); s=proj(c)+quad()*F*w/max(-c.z-w,.05)*1.04; p=a.xyz; v=vec4(r,t/life,b.y*31.,a.w); gl_Position=clip(s); }`;
const RF = HEAD + `in vec2 s; flat in vec3 p; flat in vec4 v; flat in float dim; out vec4 o; uniform sampler3D N3; uniform sampler2D B;
void main(){ vec3 d=ray(s); float b=dot(d,K),h=b*b-dot(K,K)+1.; if(h<=0.) discard; vec3 pc=d*(b-sqrt(h))-K,n=transpose(M)*pc; float g=acos(clamp(dot(n,p),-1.,1.)),r=v.x; if(g>r*1.12+.01) discard;
  float w=texture(N3,n*3.1+v.z).r,w2=texture(N3,n*9.7+v.z).r; float x=g-r*(1.+(w-.5)*.05),th=.0032+.010*r,tail=.035+.20*r; vec2 u=vec2(atan(n.x,n.z)/6.2831853+.5,.5-asin(clamp(n.y,-1.,1.))/3.1415927); vec4 t=textureLod(B,u,1.);
  float land=smoothstep(.4,.6,t.r),front=exp(-pow(max(x,0.)/(th*.45),2.))*exp(min(x,0.)/th),wake=x<0.?exp(x/tail)*.11*(.3+1.4*w2):0.,cloud=smoothstep(.46,.74,t.b);
  float k=pow(1.-v.y,1.7),ndv=clamp(-dot(pc,d),0.,1.); vec3 c=mix(ORG,CRM,clamp(front*k*1.4,0.,1.))*front*(.35+.65*w2+.7*cloud)*1.05+mix(RED,ORG,k)*wake*(.45+land*(.4+1.5*t.g)+cloud*.9);
  o=vec4(c*k*dim*mix(1.45,.62,v.w/3.)*(1.+.8*(1.-ndv)),0); }`;
// 火球：在包围球里步进的一团体积，里面热、外面冷，被地面截住一部分
const FV = INST + `out vec2 s; flat out vec3 cc,up; flat out vec4 v,w; const float LEN[4]=float[](${SIZE.burn.map(x => x.toFixed(1))});
void main(){ int k=int(a.w); float t=T-b.z,L=LEN[k],f=FIRE[k]; if(t<=0.||t>L){ gl_Position=GONE; return; }
  float r=f*(1.-exp(-t*6.))*(.72+.38*(1.-exp(-t*.9))),h=f*(.10+.95*(1.-exp(-t*.75))); up=normalize(M*a.xyz); cc=up*(1.+h)+K; float face=smoothstep(-.10,.10,dot(up,normalize(-cc))); if(face<=0.){ gl_Position=GONE; return; }
  float x=t/L; v=vec4(r,exp(-t*4.6)*1.6+1.02*exp(-t*3.4/L),smoothstep(1.,.45,x),b.y*17.); w=vec4(t,f,smoothstep(0.,.08,t)*(exp(-t*5.)+.10*exp(-t*1.4))*face*b.w,h); v.z*=face;
  s=proj(cc)+quad()*F*max(r*1.35,f*4.*step(.004,w.z))/max(-cc.z-r,.05); gl_Position=clip(s); }`;
const FF = HEAD + `in vec2 s; flat in vec3 cc,up; flat in vec4 v,w; out vec4 o; uniform sampler3D N3; uniform float Q;
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
void main(){ vec3 d=ray(s); float r=v.x,b=dot(d,cc),q2=dot(cc,cc)-b*b,R2=r*r*1.5; float bg=dot(d,K),hg=bg*bg-dot(K,K)+1.,tg=hg>0.?bg-sqrt(hg):1e3;
  float gl=sqrt(max(q2,0.))/w.y; vec3 glow=(CRM*exp(-gl*gl*2.6)*2.2+APR*exp(-gl*1.9)*.8+ORG*exp(-gl*1.05)*.28)*w.z*smoothstep(4.,2.4,gl)*(tg<b-w.y*1.4?0.:1.); vec3 acc=vec3(0); float tr=1.;
  if(q2<R2){ float h=sqrt(max(R2-q2,0.)),a=b-h,e=min(b+h,tg); if(e>a){ float n=Q,dt=(e-a)/n; a+=dt*h21(gl_FragCoord.xy+fract(T)*17.); mat3 I=transpose(M); vec3 lu=I*up;
    for(float i=0.;i<n;i++){ vec3 q=(d*(a+dt*i)-cc)/r; float y=dot(q,up),R1=length(q-up*y); vec3 z=I*q; z+=lu*(R1*R1*.5-w.x*.16); // 边缘往下翻，中间往上涌
        float n1=texture(N3,z*.34+v.w).r,n2=texture(N3,z*.83+v.w*1.3-lu*w.x*.03).r,n3=texture(N3,z*2.1+v.w).r,nn=n1*.52+n2*.32+n3*.16,rr=length(q*vec3(1.));
        float den=smoothstep(.02,.24,1.12-rr-nn*.78*(.72+.3*min(w.x,1.5))); if(den<=0.) continue; float tp=v.y*(1.42-rr*.62-(nn-.5)*2.3); float al=1.-exp(-den*dt/r*mix(5.5,3.2,clamp(v.y,0.,1.)));
        vec3 em=ramp(tp)*(.02+pow(max(tp,0.),2.6)*3.3)+vec3(.012,.0078,.0066)*(1.+y); acc+=tr*al*em; tr*=1.-al; if(tr<.02) break; } } }
  o=vec4(acc*v.z+glow,(1.-tr)*v.z*.99); }`;

/* ——— 升空 ——— 每一枚是 CISA 在野利用目录里真实的一个漏洞。目录不说谁在用、打了谁，所以只从远离陆地的大洋里出来，穿出大气层飞走，不落到任何地方。
   和爆炸一样，全是（点火时刻、种子、时间）的函数。海面先从底下亮起来，弹体破水而出，尾烟留在原地慢慢散，越高散得越开，冲出地球的影子就被太阳照亮 */
export const RISE = { wait: .5, up: .050, burn: 4.2, life: 11 }; // 点火后几秒出水；高度 up·u²，往旁边偏出去 lean·u^2.3（每一枚不一样），u 是出水后的秒数；烧几秒；烟几秒散完
const SKY = HEAD + `
layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec3 SUN; const vec4 GONE=vec4(9,9,9,1); // a：海面上的方向、往哪边偏；b：点火时刻、种子、个头、偏多少
vec2 climb(float u){ return vec2(${RISE.up}*u*u,b.w*pow(u,2.3)); }
vec3 path(float u,vec2 blow){ vec2 h=climb(u); vec3 n=a.xyz,e=normalize(cross(vec3(0,1,0),n)),t=cross(n,e),q=e*sin(a.w)+t*cos(a.w),s=e*cos(a.w)-t*sin(a.w); return M*((n*cos(h.y+blow.x)+q*sin(h.y+blow.x)+s*blow.y)*(1.+h.x)); }
float sunny(vec3 p){ float s=dot(p,SUN),r=sqrt(max(dot(p,p)-s*s,0.)); return max(smoothstep(.985,1.05,r),smoothstep(-.04,.16,s)); } // 出没出地球的影子
float hash(float x){ return fract(sin(x*127.1)*43758.5453); }`;
const HIDE = `float behind(vec3 p,float slack){ float l=length(p),b=dot(p/l,K),h=b*b-dot(K,K)+1.; return h>0.&&b-sqrt(h)<l-slack?1.:0.; }`; // 被地球挡住
// 尾烟：沿着飞过的路铺一条带子，按圆柱体打光。低处是一团团的浓烟，高处空气稀薄，喷出来的气一下子散成透亮的大钟形
const PV = SKY + `const float N=71.; out vec3 pc,sd; out vec4 z; out vec2 g; flat out vec3 hd; flat out vec4 f;
void main(){ float t=T-b.x,u=t-${RISE.wait}; if(b.z<=0.||u<=.02||t>${RISE.life.toFixed(1)}){ gl_Position=GONE; return; } float side=float(gl_VertexID&1)*2.-1.,q=float(gl_VertexID>>1)/N,end=min(u,${RISE.burn}),te=end*(1.-pow(1.-q,1.7)),age=u-te,h=climb(te).x,hi=smoothstep(.05,.30,h);
  vec2 blow=vec2(sin(h*31.+b.y*40.)+.6*sin(h*73.+b.y*90.),cos(h*27.+b.y*60.)+.6*cos(h*61.+b.y*20.))*(.0010+.0010*hi)*age*min(1.,h*40.); // 各层的风不一样，烟柱慢慢扭起来
  vec3 p=path(te,blow),p2=path(te+.03,blow); pc=p+K; vec3 c2=p2+K; vec2 dirn=normalize(proj(c2)-proj(pc)+1e-6),n=vec2(-dirn.y,dirn.x);
  float lo=.0024+.0085*(1.-exp(-age*1.1))+.0016*age,up=.0032+.050*sqrt(age)*(1.-exp(-age*2.4))*smoothstep(0.,.5,te); float w=mix(lo,up,hi)*b.z;
  w=max(w,.7/(F/-pc.z*R.y)); sd=normalize(cross(p2-p,pc)); if(dot(sd.xy,n)<0.) sd=-sd; z=vec4(side,climb(te).x+climb(te).y,age,h); g=vec2(w,sunny(p)); hd=path(end,vec2(0))+K; f=vec4(u,b.y*37.,step(u,${RISE.burn}),b.z);
  gl_Position=clip(proj(pc)+n*side*w*F/-pc.z); }`;
const PF = HEAD + HIDE + `in vec3 pc,sd; in vec4 z; in vec2 g; flat in vec3 hd; flat in vec4 f; out vec4 o; uniform vec3 SUN; uniform float X; uniform sampler3D N3;
void main(){ if(behind(pc,.012)>.5) discard; vec3 d=normalize(pc); float x=z.x,e=abs(x),age=z.z,h=z.w,hi=smoothstep(.05,.30,h),sun=g.y; vec3 q=vec3(z.y,x*g.x,0.)*3.4+f.y;
  float n1=texture(N3,q+vec3(0,0,age*.02)).r,n2=texture(N3,q*2.9+n1*.25).r,n3=texture(N3,q*7.7+n2*.2).r,n=n1*.44+n2*.34+n3*.22;
  vec3 N=normalize(sd*(x+(n2-.5)*1.1)-d*sqrt(max(1.-x*x,.05))+vec3(0,(n3-.5)*.8,0)); float lam=pow(clamp(dot(N,SUN)*.55+.5,0.,1.),1.6);
  // 刚喷出来的是火，往后迅速变暗成烟
  float heat=exp(-age*4.2)*f.z,fire=smoothstep(1.,.0,e/mix(.75,.30,hi)); vec3 c=(CRM*heat*heat*3.2+ramp(heat*1.05)*heat*2.)*fire*fire;
  float near=exp(-length(pc-hd)/.055)*f.z; vec3 day=mix(mix(ORG,APR,.6),vec3(1.,.93,.86),smoothstep(.02,.22,h)); // 越高的烟照到的太阳越白
  float den=smoothstep(.02,.40,1.-e-(n-.40)*1.7*min(1.,.30+age*.45)),thin=exp(-age*.10)*smoothstep(11.,5.,age),al=den*thin*mix(.93,.0,hi)*smoothstep(.0,.006,z.y);
  vec3 smoke=vec3(.62,.585,.56)*(day*sun*(.10+1.25*lam)+mix(CRM,APR,.4)*near*(1.3+1.2*n2)+vec3(.050,.045,.043)*(.4+1.2*lam)*(.5+n)); 
  // 高处：散开的气，边上亮、中间透，被太阳照得发白
  float wob=e+(n1-.5)*.34+(n2-.5)*.16,shell=pow(smoothstep(1.02,.30,wob),1.5)*(.42+.95*smoothstep(.10,.70,wob)),streak=.25+1.5*pow(texture(N3,vec3(x*.42+f.y,age*.05,f.y)).r,1.6)*(.5+1.*n2); vec3 gas=mix(vec3(.80,.88,1.),CRM,exp(-age*1.6))*shell*streak*exp(-age*.55)*(.09+1.05*sun)*.72+CRM*exp(-e*e*26.)*exp(-age*1.5)*.55*(.3+.7*sun);
  float tip=mix(1.,smoothstep(${RISE.burn.toFixed(1)},${(RISE.burn - 1.5).toFixed(1)},f.x-age),smoothstep(${RISE.burn.toFixed(1)},${(RISE.burn + .8).toFixed(1)},f.x)); // 熄火以后，最前头那一截慢慢淡掉，不留一刀切的断口
  o=vec4(c+(smoke*al+gas*hi*min(1.,age*5.+.2))*tip,al*tip)*X; }`;
// 弹体：尖头圆柱，底下喷着火。飞出大气层以后越来越小，最后剩一颗星
const HV = SKY + `out vec2 q; flat out vec3 pc; flat out vec4 v; flat out vec3 lit_;
void main(){ float u=T-b.x-${RISE.wait}; if(b.z<=0.||u<=0.||u>${(RISE.burn + 1.6).toFixed(1)}){ gl_Position=GONE; return; } vec3 p=path(u,vec2(0)),p2=path(u+.05,vec2(0)); pc=p+K; vec3 c2=p2+K; vec2 y=normalize(proj(c2)-proj(pc)+1e-6),x=vec2(y.y,-y.x); vec3 sd=normalize(cross(p2-p,pc)); if(dot(sd.xy,x)<0.) sd=-sd;
  float h=climb(u).x,far=exp(-max(h-.16,0.)*2.6),len=max(.058*b.z,19./(F/-pc.z*R.y))*far; q=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*vec2(9.,9.); v=vec4(u,h,b.y*29.,far); lit_=vec3(dot(sd,SUN),sunny(p),(h+.35*b.w*pow(u,2.3))/len); gl_Position=clip(proj(pc)+(x*q.x+y*(q.y+.30))*len*F/-pc.z); }`;
const HF = HEAD + HIDE + `in vec2 q; flat in vec3 pc; flat in vec4 v; flat in vec3 lit_; out vec4 o; uniform float X;
void main(){ if(behind(pc,.02)>.5) discard; float on=smoothstep(0.,.15,v.x)*smoothstep(${(RISE.burn + 1.4).toFixed(1)},${RISE.burn.toFixed(1)},v.x),hi=smoothstep(.05,.30,v.y),r=length(q-vec2(0,-.75)); // 原点在弹体中间，底在 -.5
  float w=.098*(q.y>.10?pow(max(1.-pow((q.y-.10)/.40,2.),0.),.72):q.y<-.12?1.:.94),fin=.098+.12*smoothstep(-.28,-.50,q.y),px=fwidth(q.x),body=smoothstep(px,-px,abs(q.x)-w)*step(-.5,q.y)*step(q.y,.5),wing=smoothstep(px,-px,abs(q.x)-fin)*step(-.54,q.y)*step(q.y,-.28); body=max(body,wing);
  float nx=clamp(q.x/max(w,.01),-1.,1.),rim=clamp(nx*lit_.x*1.5+.55*sqrt(1.-nx*nx),0.,1.); vec3 skin=vec3(.78,.75,.72)*(vec3(.055,.050,.048)+vec3(1.,.92,.84)*rim*(.16+1.1*lit_.y)+CRM*1.5*smoothstep(.1,-.5,q.y)*on); skin*=1.-.6*smoothstep(px*1.5,0.,abs(q.y+.13)-.012);
  float y=-.5-q.y,fl=.86+.14*sin(T*61.+v.z)*sin(T*37.),wide=mix(.085+.11*y*exp(-y*.7),.10+.42*sqrt(max(y,0.)),hi),jet=y>0.?exp(-pow(q.x/max(wide,.01),2.)*1.6)*exp(-y*mix(.95,1.4,hi))*smoothstep(lit_.z+.15,lit_.z-.35,y):0.; vec3 c=(mix(ORG,CRM,exp(-y*.55))*jet*1.9+CRM*jet*jet*4.2)*fl;
  float glow=smoothstep(9.,3.,r); vec3 halo=(CRM*exp(-r*r*4.2)*.62+APR*exp(-r*1.45)*.15+ORG*exp(-r*.55)*.040)*glow*fl*(1.+1.1*smoothstep(.05,.13,v.y)*smoothstep(.40,.16,v.y)); // 冲出大气层那一下最亮
  float star=mix(1.,.45,1.-v.w); o=vec4((c+halo*(1.-body*.75))*on*star+skin*body*mix(.4,1.,on),body*.98)*X; }`;
// 出水处：一大团蒸汽贴着海面翻开，被尾焰从里面照亮
const BV = SKY + `out vec2 s; flat out vec3 cc,up; flat out vec4 v,w;
void main(){ float t=T-b.x,u=t-${RISE.wait}; if(b.z<=0.||t<=0.||t>9.5){ gl_Position=GONE; return; } up=normalize(M*a.xyz); float g=max(u+.35,0.),r=(.014+.046*(1.-exp(-g*.8))+.0045*g)*b.z,h=climb(max(u,0.)).x; cc=up*(1.+r*.10)+K; v=vec4(r,t,b.y*17.,h); w=vec4(smoothstep(0.,.7,t),u>0.?exp(-h/.045)*smoothstep(0.,.12,u):0.,smoothstep(8.5,1.6,t),sunny(up*1.01)); s=proj(cc)+(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*F*r*2.3/max(-cc.z-r,.05); gl_Position=clip(s); }`;
const BF = HEAD + `in vec2 s; flat in vec3 cc,up; flat in vec4 v,w; out vec4 o; uniform sampler3D N3; uniform vec3 SUN; uniform float X; float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
void main(){ vec3 d=ray(s),L=vec3(0); float r=v.x,tr=1.,bg=dot(d,K),hg=bg*bg-dot(K,K)+1.,tg=hg>0.?bg-sqrt(hg):1e3; float b=dot(d,cc),q2=dot(cc,cc)-b*b,R2=r*r*2.6;
  if(tg<1e3){ vec3 g=d*tg-K-up,gz=transpose(M)*g/r; float x=length(g)/r,rip=texture(N3,gz*.21+vec3(v.y*.05)+v.z).r,rip2=texture(N3,gz*.62-vec3(v.y*.07)+v.z).r,e2=x+(rip-.5)*1.1; L+=mix(CRM,APR,.5)*(exp(-e2*e2*1.5)*(.25+2.2*rip2*rip2)*w.x*(1.-smoothstep(.0,.9,v.y-${RISE.wait}))*1.1+exp(-e2*e2*.60)*w.y*(.10+.55*rip2))*smoothstep(2.15,1.1,x); } // 水底下先亮起来
  if(q2<R2&&v.y>${(RISE.wait - .35).toFixed(2)}){ float h=sqrt(R2-q2),a=b-h,e=min(b+h,tg),dt=(e-a)/12.; a+=dt*h21(gl_FragCoord.xy+fract(T)*17.); mat3 I=transpose(M);
    for(float i=0.;i<12.&&a<e;i++,a+=dt){ vec3 q=(d*a-cc)/r; float y=dot(q,up); vec3 f=q-up*y; float x=length(f); vec3 z=I*q; z+=I*(f/max(x,.35))*-v.y*.07; float n1=texture(N3,z*.085+v.z).r,n2=texture(N3,z*.24+v.z*1.3).r,n3=texture(N3,z*.66+v.z).r,n=n1*.42+n2*.36+n3*.22;
      float top=.34*exp(-x*x*4.)+.20*exp(-pow((x-.70-(n1-.5)*.5)/.36,2.))+.07,den=smoothstep(.0,.26,top*mix(.55,1.,w.z)-max(y,0.)-(n-.42)*mix(1.9,1.0,w.z))*smoothstep(1.55,.80,x+(n1-.5)*1.5); if(den<=0.) continue; float al=(1.-exp(-den*dt/r*9.))*w.z; float lam=clamp(dot(normalize(f*.6+up*(y+.25)+(n2-.5)*.5),SUN)*.5+.5,0.,1.);
      vec3 em=vec3(.60,.565,.54)*(mix(CRM,APR,smoothstep(.0,1.1,x))*w.y*3.4*exp(-x*1.7)*pow(n2+.35,3.)+mix(APR,CRM,.4)*w.w*lam*.55+vec3(.040,.036,.034)*(.5+1.4*max(y,0.)+n)); L+=tr*al*em; tr*=1.-al; if(tr<.03) break; } }
  o=vec4(L,1.-tr)*X; }`;

const POSTH = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 P; out vec4 o;`;
const DOWN = POSTH + `void main(){ vec2 u=gl_FragCoord.xy*P,e=P*.5; o=vec4(min((texture(S,u).rgb*4.+texture(S,u+e).rgb+texture(S,u-e).rgb+texture(S,u+vec2(e.x,-e.y)).rgb+texture(S,u+vec2(-e.x,e.y)).rgb)/8.,vec3(24.)),1); }`;
const UP = POSTH + `void main(){ vec2 u=gl_FragCoord.xy*P,e=P; vec3 c=texture(S,u).rgb*4.; c+=(texture(S,u+vec2(e.x,0)).rgb+texture(S,u-vec2(e.x,0)).rgb+texture(S,u+vec2(0,e.y)).rgb+texture(S,u-vec2(0,e.y)).rgb)*2.; c+=texture(S,u+e).rgb+texture(S,u-e).rgb+texture(S,u+vec2(e.x,-e.y)).rgb+texture(S,u+vec2(-e.x,e.y)).rgb; o=vec4(c/16.,1); }`;
const POST = `#version 300 es
precision highp float; uniform sampler2D S,BL; uniform vec2 R; uniform float D,T; uniform vec4 V; out vec4 o; ${PAL}
float h21(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
void main(){ vec2 u=gl_FragCoord.xy/(R*D); vec4 s=texture(S,u); vec3 c=s.rgb+texture(BL,u).rgb*vec3(1.,.66,.55)*.085; c=1.-exp(-c*1.9); float k=smoothstep(V.x,V.x+V.y,u.y)*smoothstep(1.,1.-V.z,u.y)*mix(.26,1.,smoothstep(V.w-.11,V.w+.09,u.x)); c*=k; // 上下两端没入底色，和导航栏、下面的内容无接缝；左边文字后面压暗
  vec3 bg=INK*mix(1.,.36,s.a*k); c=bg+(1.-bg)*c; c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(T)*61.)-.5)*(.005+.010*smoothstep(.07,.2,c.r)); o=vec4(c,1); }`;

/* ——— 数学 ——— */
export const dir = (lat, lon) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
// 把经纬度转到画面正中，返回按列存的矩阵
const turn = (lat, lon) => { const a = Math.cos(lat * rad), b = Math.sin(lat * rad), c = Math.cos(lon * rad), d = Math.sin(lon * rad); return [c, -b * d, a * d, 0, a, b, -d, -b * c, a * c]; };
const apply = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const wrap = x => ((x + 180) % 360 + 360) % 360 - 180;

// 机位：C 是球心在画面里的位置，r 是球的半径，都以画面高度为 1。宽屏球在右边，上沿露出来；窄屏球在标题下面，左右出画。样式里 .in-dots 的位置和它一致
const Z = 4.4;
export function camera(W, H) {
  const wide = W > 860, r = wide ? Math.min(H * .56, W * .40) : W * .56, x = wide ? Math.min(W / 2 - r * .66, W * .165) : 0, y = H / 2 - (wide ? 44 : 214) - r;
  return { K: [0, 0, -Z], r: r / H, F: r / H * Math.sqrt(Z * Z - 1), C: [x / H, y / H], sun: [.60, .66, -.45], fade: wide ? [.13, .24, .05, 470 / W] : [0, .24, .05, -1] };
}
// 升空的路线：从 p 起，朝 d 那边偏，u 是出水后的秒数
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const compass = p => { const l = Math.hypot(p[0], p[2]), e = [p[2] / l, 0, -p[0] / l]; return [e, cross(p, e)]; }, bend = (p, d, lean, u) => { const g = lean * u ** 2.3, k = 1 + RISE.up * u * u, a = Math.cos(g) * k, b = Math.sin(g) * k; return [p[0] * a + d[0] * b, p[1] * a + d[1] * b, p[2] * a + d[2] * b]; };
const heading = (p, az) => { const [e, t] = compass(p), a = Math.sin(az), b = Math.cos(az); return e.map((x, i) => x * a + t[i] * b); }, track = (r, u) => bend(r.p, heading(r.p, r.az), r.lean, u);
// 镜头追着目标走：临界阻尼，转速有上限，纵向走得快时横向让一让，两个方向加起来也不超。画面和排时间用同一个
const glide = (o, v, a, k, max, dt) => { v.lat += ((a.lat - o.lat) * k * k - 2 * k * v.lat) * dt; if (max) v.lat = clamp(v.lat, -TILT, TILT); v.lon += (wrap(a.lon - o.lon) * k * k - 2 * k * v.lon) * dt; if (max) { const top = max * (1 - .55 * Math.abs(v.lat) / TILT); v.lon = clamp(v.lon, -top, top); } o.lon = wrap(o.lon + v.lon * dt); o.lat = clamp(o.lat + v.lat * dt, -62, 72); };

/* ——— 一轮怎么排 ———
   当天的攻击一起不少，全都炸。重的（list 里 lead 的那几级）自东向西一起一起来，镜头跟着走；轻的不单独占时间，趁镜头在路上、停着的时候，在画面里看得见的地方炸。
   先把镜头照真的走法推一遍，才知道哪一刻看得见谁。放不进 best 秒：先把间隔压紧，再放宽到 most 秒；还不行就只有特别重大的一起一起来，重大的也叠着炸，开场也少停一秒。再不行就超一点时间，不减数量。
   on、from：开场停在哪儿、镜头现在在哪儿；open：重的最早几秒开始；early：轻的最早几秒开始；stop(e)：看 e 时镜头对着哪儿；sees(镜头, 几秒)(e)：这一刻看不看得见 e
   返回 { list: [[序号, 几秒后, 要不要照亮周围, 镜头追不追, 镜头几秒动身], …], where(几秒) 镜头在哪儿, hold 镜头几秒离开海上, end } */
export const PAN = 22, DASH = 40, TILT = 17; // 镜头每秒最多转几度。开场从海上赶去第一处，底下是夜里的海，可以快一些
const FR = 1 / 30, west = lon => (190 - lon + 360) % 360; // 从日界线往西数，和天亮的顺序一样
export function agenda(events, { on = null, wait = 0, from, open = .5, early = .5, stop, sees, best = 20, most = 25 }) {
  const base = Math.min(4, Math.max(2, 1 + Math.min(...events.map(e => e.s)))), rank = l => l.sort((x, y) => west(x.lon) - west(y.lon));
  const attempt = (all, level) => {
    const tight = Math.min(1, level), few = level > 1 ? 1 : base, hold = on && level > 2 ? open - .9 : open, clear = level > 1 ? [.4, all.length > 28 ? 1.05 : .7] : [.12, .16], crits = all.filter(e => !e.s).length, rest = Math.min(1, 2 / Math.max(1, crits)) * mix(1, .7, tight), gap = mix(.6, .36, tight), near = mix(20, 34, tight), extra = new Set();
    for (let round = 0; round < 24; round++) {
      const lead = rank(all.filter(e => e.s < few || extra.has(e))), at = { lat: from.lat, lon: from.lon }, v = { lat: from.v?.lat ?? 0, lon: from.v?.lon ?? 0 }, path = [], out = []; let ready = hold, leave = 0;
      // 重的：镜头转到跟前、看得见了才炸
      for (let t = 0, i = 0; i < lead.length && t < 90 || t < (out.at(-1)?.[1] ?? 0) + 3; t += FR) {
        const e = lead[i], to = e && (t >= leave || !i) ? e : lead[i - 1], goal = on && t < hold ? on : to ? stop(to) : on ?? from; glide(at, v, goal, on && t < hold ? 1.6 : 1.15, on && t < hold ? t < wait + .3 ? 45 : PAN : on && !i ? DASH : PAN, FR); path.push([at.lat, at.lon]);
        if (e && (t > ready + 12 || t >= ready + (e.s ? 0 : .7 * rest) && Math.abs(wrap(stop(e).lon - at.lon)) < (e.s >= few ? 60 : e.s ? near : near * .7) && (sees([at.lat, at.lon], t)(e) || Math.hypot(wrap(goal.lon - at.lon), goal.lat - at.lat) < 5))) { out.push([e.i, t, true, true, i ? leave : hold]); leave = t + (e.s ? .1 : .3 + .5 * rest); ready = t + (e.s < few ? gap : .25) + (e.s ? 0 : .6 * rest); i++; }
      }
      // 轻的：每个空档里，先排马上要转出画面的
      const rush = all.filter(e => !lead.includes(e)), last = out.at(-1)?.[1] ?? hold, N = path.length, seen = rush.map(() => new Uint8Array(N)), until = new Int32Array(rush.length).fill(-1); for (let f = 0; f < N; f += 3) { const eye = sees(path[f], f * FR); rush.forEach((e, j) => { if (eye(e)) { seen[j].fill(1, f, Math.min(N, f + 3)); until[j] = Math.min(N, f + 3); } }); }
      const lost = until.findIndex(x => x < early / FR); if (lost >= 0) { extra.add(rush[lost]); continue; }
      let done = null, left = null; for (const tail of [.8, 1.6, 2.4]) { for (const step of [.9, .7, .55, .45, .36, .3, .25, .2]) { if (step < (level > 1 ? .3 : mix(.36, .2, tight))) break;
        const todo = new Set(rush.keys()), got = []; for (let t = early; t < last + tail && todo.size;) { const hit = out.find(o => t > o[1] - clear[0] && t < o[1] + clear[1]); if (hit) { t = hit[1] + clear[1] + .001; continue; } const f = Math.floor(t / FR), h = Math.min(N - 1, f + 12); let pick = -1; for (const j of todo) if (seen[j][f] && seen[j][Math.max(0, f - 3)] && seen[j][h] && (pick < 0 || until[j] < until[pick])) pick = j; if (pick >= 0) { todo.delete(pick); got.push([rush[pick].i, t, false, false, 0]); } t += step; }
        left = todo; if (!todo.size) { done = got; break; } } if (done) break; }
      if (!done) { extra.add(rush[[...left].sort((x, y) => until[x] - until[y])[0]]); continue; }
      const l = [...out, ...done].sort((x, y) => x[1] - y[1]); return { list: l, path, end: l.at(-1)[1] + 2.6, hold };
    }
    return null;
  };
  let top = [...events], got = null; if (!top.length) return { list: [], where: () => from, end: 0 };
  for (; ;) { for (const level of [0, .35, .7, 1, 2, 3]) { if (level > 1 && got?.end <= most) break; const x = attempt(top, level); if (x && (!got || x.end < got.end)) got = x; if (got?.end <= best) break; } if (got || top.length < 4) break; top.sort((x, y) => x.s - y.s || x.i - y.i).pop(); }
  // 照亮周围的那几下隔开 0.75 秒以上，多的时候隔开 1 秒：先给重的，轻的里较大的有空才给
  const lit = [], sev = new Map(events.map(e => [e.i, e.s])); for (const s of [0, 1, 2]) for (const o of got.list) if (sev.get(o[0]) === s) { o[2] = lit.every(t => Math.abs(t - o[1]) >= (s && got.list.length > 28 ? 1.05 : s < 2 ? .76 : 1)); if (o[2]) lit.push(o[1]); }
  const { path } = got; return { ...got, where: t => { const [lat, lon] = path[clamp(Math.round(t / FR), 0, path.length - 1)]; return { lat, lon }; } };
}
// 这一刻看不看得见：朝着镜头、在画面里、不在文字和卡片底下。shy 是那几块的位置
export const gaze = (view, W, H, shy) => ([lat, lon]) => { const m = turn(lat, lon); return p => { const v = apply(m, p); if (v[2] < .42) return false; const c = Z - v[2], x = W / 2 + (view.C[0] + view.F * v[0] / c) * H, y = H / 2 - (view.C[1] + view.F * v[1] / c) * H; return x > 8 && x < W - 8 && y > 8 && y < H * (W > 860 ? .79 : .84) && !shy.some(o => x > o.l && x < o.r && y > o.t && y < o.b); }; };
// 升空用的大洋中间的点：离最近的陆地都在一千公里以上，附近也没有岛
const SEAS = [[46, -150], [42, -139], [43, 172], [37, 162], [38, -176], [31, -150], [20, -131], [25, 156], [31, 163], [15, 161], [2, 168], [6, -178], [8, -126], [46, -36], [38, -43], [25, -42], [12, -38], [-28, -14], [-45, -20], [1, 61], [-24, 80], [-42, 98], [-18, -118], [-40, -134], [-46, -156]];
export const REST = [16, 134]; // 静止画面和开场时正对的纬度、经度
// 没有 WebGL 或没有脚本时，把真实事件的位置画在静止的地球上，坑一个不少。坐标以球半径为 1。同一等级的坑写成一条折线，每个折点放一个坑的图样，所以上千个坑也只多几 KB。靠近球边的坑本该压扁，这里缩小、整组调淡，免得叠成黑块
export function dots(events, a, b, [lat, lon] = REST, up = []) {
  const m = turn(lat, lon), f = Math.sqrt(Z * Z - 1), seenAt = e => { const v = apply(m, dir(e.lat, e.lon)), d = Z - v[2]; return v[2] * Z > 1.05 ? [v[0] * f / d, -v[1] * f / d, v[2]] : null; }, n = x => +x.toFixed(3), four = () => [[], [], [], []], side = [0, 1].map(() => [four(), four(), four()]); let hot = ''; // 先分靠边和正面，再分冷透的、一周多的、几天内的
  for (const e of events) { if (e.day > b) continue; const p = seenAt(e); if (!p) continue; const xy = `${n(p[0])} ${n(p[1])}`; side[+(p[2] > .55)][e.day > a - 5 ? 2 : e.day > a - 12 ? 1 : 0][e.s].push(xy); if (e.day >= a) { const R = SIZE.fire[e.s]; hot += `<a href="?e=${e.id}#ledger" data-dot="${e.id}" tabindex="-1"><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(R * 2.4)}" fill="url(#in-g)"/><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(SIZE.ring[e.s] * .5)}" fill="none" stroke="#FFD2AE" stroke-width=".004" opacity=".45"/><circle cx="${n(p[0])}" cy="${n(p[1])}" r="${n(R * .34)}" fill="#FFF0DC"/></a>`; } }
  // 升空：昨天的头几组，定在冲出大气层那一刻。三片海都在右上方，离卡片和标题远
  const sail = up.length ? `<g class="in-fly">${[[43, 172, .5, .020], [37, 162, .15, .016], [38, -176, .9, .024]].slice(0, up.length).flatMap(([la, lo, az, lean], g) => Array.from({ length: Math.min(3, up[g]) }, (_, i) => { const p0 = dir(la, lo), w = cross(p0, heading(p0, az)), a = [0, .06, -.06][i], p = unit(p0.map((x, k) => x * Math.cos(a) + w[k] * Math.sin(a))), top = 2.45 - g * .3 - i * .42, r = { p, az: az + a, lean }, pts = Array.from({ length: 11 }, (_, k) => { const u = top * k / 10, v = apply(m, track(r, u)), d = Z - v[2], age = Math.min(1, (top - u) * 1.4); return [v[0] * f / d, -v[1] * f / d, .003 + .009 * age + RISE.up * u * u * .06 * age]; });
    const side = k => pts.map(([x, y, w], i) => { const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(10, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return `${n(x - (b[1] - a[1]) / l * w * k)} ${n(y + (b[0] - a[0]) / l * w * k)}`; }), [hx, hy] = pts[10], [bx, by] = pts[0]; return `<ellipse cx="${n(bx)}" cy="${n(by)}" rx=".05" ry=".026" fill="url(#in-s)"/><path d="M${side(1).join(' ')} ${side(-1).reverse().join(' ')}z" fill="url(#in-v)" filter="url(#in-b)"/><circle cx="${n(hx)}" cy="${n(hy)}" r=".062" fill="url(#in-s)"/><path d="M${pts.slice(8).map(q => `${n(q[0])} ${n(q[1])}`).join(' ')}" fill="none" stroke="#FFF6EA" stroke-width=".009" stroke-linecap="round"/>`; })).join('')}</g>` : '';
  // 焦痕是不圆的软边斑，标记跟着折线的方向转，所以一个图样看着各不相同。凉透的只剩黑痕，一周多的还有一点暗红，几天内的还烧着
  const blob = 'M-1.6.3C-1.9-.8-.7-1.1-.3-1.7.6-1.8.8-1 1.5-.8 2-.1 1.2.4 1.2 1.1.5 1.8-.1 1.2-.8 1.5-1.5 1.4-1.3.9-1.6.3z', shade = l => l.map(([k, color, o]) => `<path d="${blob}" transform="scale(${k})" fill="${color}" fill-opacity="${o}"/>`).join(''), scar = shade([[1, '#0D0B0A', .13], [.82, '#0D0B0A', .16], [.63, '#0D0B0A', .2], [.43, '#0D0B0A', .24]]), glow = k => shade([[.62, '#8E1A2C', .3 * k], [.44, '#D61534', .4 * k], [.2, '#FF8F28', .5 * k]].map(x => [x[0], x[1], +x[2].toFixed(2)])); // 软边用几层半透明的叠出来：换成渐变好看不了多少，可是上千个渐变画一遍要几十毫秒
  const mark = (id, art, k) => SIZE.pit.map((r, i) => `<marker id="in-${id}${i}" viewBox="-2 -2 4 4" markerWidth="${n(r * k * 4)}" markerHeight="${n(r * k * 4)}" orient="auto">${i ? `<use href="#in-${id}"/>` : `<g id="in-${id}">${art}</g>`}</marker>`).join(''), line = (id, l) => l.map((p, i) => p.length ? `<path marker-start="url(#in-${id}${i})" marker-mid="url(#in-${id}${i})" marker-end="url(#in-${id}${i})" d="M${p.join(' ')}${p.length > 1 ? '' : 'z'}"/>` : '').join('');
  return `<defs><radialGradient id="in-g"><stop offset="0" stop-color="#FFF0DC" stop-opacity=".95"/><stop offset=".22" stop-color="#FF8F28" stop-opacity=".62"/><stop offset=".55" stop-color="#D61534" stop-opacity=".2"/><stop offset="1" stop-color="#D61534" stop-opacity="0"/></radialGradient>${up.length ? '<radialGradient id="in-s"><stop offset="0" stop-color="#FFE9D2" stop-opacity=".7"/><stop offset="1" stop-color="#C9B8A8" stop-opacity="0"/></radialGradient><linearGradient id="in-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0DC" stop-opacity=".95"/><stop offset=".45" stop-color="#EFE6DC" stop-opacity=".62"/><stop offset="1" stop-color="#CDBFB2" stop-opacity=".22"/></linearGradient><filter id="in-b" x="-.5" y="-.2" width="2" height="1.4"><feGaussianBlur stdDeviation=".004"/></filter>' : ''}${mark('o', scar, 1.25)}${mark('q', `${scar}${glow(.42)}`, 1.15)}${mark('p', `${scar}${glow(.95)}`, 1.05)}<clipPath id="in-c"><circle r=".995"/></clipPath></defs><g fill="none" clip-path="url(#in-c)">${side.map((l, i) => `<g${i ? '' : ' stroke-width=".5" opacity=".4"'}>${l.map((pit, k) => line('oqp'[k], pit)).join('')}</g>`).join('')}</g>${hot}${sail}`;
}

function landmask(w) {
  const cv = document.createElement('canvas'), h = w / 2; cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: false }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const fill = (text, color) => { g.fillStyle = color; for (const p of rings(text)) { for (const o of [-360, 0, 360]) { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + o + 180) / 360 * w, (90 - y) / 180 * h)); g.fill(); } } };
  fill(LAND, '#fff'); fill(WATER, '#000'); return cv;
}

// events：[{ id, lat, lon, s 等级序号, day 披露日 }]，按披露日排好
export function globe(cv, { events, day, cam = camera, still = false, onframe, onready, onfail }) {
  const small = Math.min(innerWidth, innerHeight) < 700; let W = 0, H = 0, D = 1, cap = small ? 1.5 : 1.75;
  const fit = () => { const r = cv.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), d = Math.min(devicePixelRatio || 1, cap, 2); if (!w || !h || (w === W && h === H && d === D)) return false; W = w; H = h; D = d; const x = Math.round(W * D), y = Math.round(H * D); if (cv.width !== x) cv.width = x; if (cv.height !== y) cv.height = y; return true; };
  fit(); // 改画布大小、要扩展都得停下来等显卡回话，所以都赶在提交编译之前做完
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const later = gl.getExtension('KHR_parallel_shader_compile');
  // 编译全部交出去，不当场等：一查结果主线程就得停下来等显卡，显卡忙时能等几秒。先看信号（gate）到没到，查信号不用等，到了再查。画底图之前一帧收一个（build）
  const make = (vs, fs) => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, u: {}, hs }; };
  const P = { bake: make(TRI, BAKE), pit: make(PITV, PITF), hot: make(PITV, HOTF), planet: make(TRI, PLANET), ember: make(EV, EF), ring: make(RV, RF), fire: make(FV, FF), plume: make(PV, PF), rocket: make(HV, HF), steam: make(BV, BF), down: make(TRI, DOWN), up: make(TRI, UP), post: make(TRI, POST) };
  const todo = Object.values(P), gate = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), born = performance.now(); gl.flush();
  const pending = () => performance.now() - born < 4000 && (gl.getSyncParameter(gate, gl.SYNC_STATUS) !== gl.SIGNALED || later && todo.some(({ p }) => !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR))); let dead = false;
  const build = ({ p, u, hs }) => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const h of hs) if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); dead = true; onfail?.(); return; } for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } };

  // 底图
  const tex2 = (w, h, ifmt, fmt, type, data, min, wrapS = 'CLAMP_TO_EDGE') => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, fmt, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data); for (const [k, v] of [['MIN_FILTER', min], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', wrapS], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); return t; };
  const big = small || cv.clientWidth * Math.min(devicePixelRatio || 1, 2) < 1700 ? 2048 : 4096, baseT = tex2(big, big / 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, 'LINEAR_MIPMAP_LINEAR', 'REPEAT');
  const pitT = tex2(big, big / 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, 'LINEAR_MIPMAP_LINEAR', 'REPEAT'), pitF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, pitF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pitT, 0);
  const hotT = tex2(big / 2, big / 4, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null, 'LINEAR_MIPMAP_LINEAR', 'REPEAT'), hotF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, hotF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, hotT, 0);
  const fb = gl.createFramebuffer(), none = gl.createVertexArray(), STRIPS = 16; let baked = 0, maskT;
  const bake = () => { // 底图分成横条，一帧算一条，差一点的显卡也不会卡住
    if (dead) return; if (todo.length) return build(todo.pop()); if (!maskT) return void (maskT = tex2(0, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, landmask(big), 'LINEAR', 'REPEAT')); if (!N3) return cloudy(); // 海陆图、噪声各占一帧
    gl.bindVertexArray(none); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); if (!baked) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, baseT, 0); gl.viewport(0, 0, big, big / 2); const h = big / 2 / STRIPS; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, baked * h, big, h);
    gl.useProgram(P.bake.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maskT); gl.uniform2f(P.bake.u.R, big, big / 2); gl.uniform1f(P.bake.u.E, EDGE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (++baked === STRIPS) { gl.bindTexture(gl.TEXTURE_2D, baseT); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(fb); gl.deleteTexture(maskT); }
  };
  // 可平铺的三维噪声
  let N3; const cloudy = () => { const NS = 32, nd = new Uint8Array(NS ** 3); { let s = 7, w = Float64Array.from({ length: NS ** 3 }, () => Math.fround((s = s * 16807 % 2147483647) / 2147483647)); for (const step of [1, NS, NS * NS]) { const o = new Float64Array(NS ** 3); for (let i = 0; i < o.length; i++) { const c = (i / step | 0) % NS; o[i] = w[i + (c ? -step : (NS - 1) * step)] + 2 * w[i] + w[i + (c < NS - 1 ? step : (1 - NS) * step)]; } w = o; } for (let i = 0; i < nd.length; i++) nd[i] = clamp((w[i] / 64 - .5) * 2.4 + .5) * 255; } // 三个方向各糊一次，等于 27 个邻居加权平均
    N3 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, N3); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, NS, NS, NS, 0, gl.RED, gl.UNSIGNED_BYTE, nd); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'REPEAT'], ['WRAP_T', 'REPEAT'], ['WRAP_R', 'REPEAT']]) gl.texParameteri(gl.TEXTURE_3D, gl['TEXTURE_' + k], gl[v]);
  };

  // 事件
  const n = events.length, inst = new Float32Array(n * 8), OLD = -1e4; events.forEach((e, i) => { e.p = dir(e.lat, e.lon); inst.set([...e.p, e.s, e.day, (Math.sin(i * 78.233 + 1) * 43758.5453 % 1 + 1) % 1, OLD, 0], i * 8); });
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.DYNAMIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); }

  // 坑的大小：周围越挤缩得越多，按全部事件算一次，所以换日子时同一个坑大小不变
  { const crowd = new Float64Array(n).fill(1), pos = Float64Array.from(events.flatMap(e => e.p)); const row = events.map((e, i) => i).sort((a, b) => pos[a * 3] - pos[b * 3]); for (let g = 0; g < n; g++) for (let h = g + 1; h < n; h++) { const i = row[g], j = row[h], a = i * 3, b = j * 3, x = pos[a] - pos[b]; if (x < -.053) break; const y = pos[a + 1] - pos[b + 1], z = pos[a + 2] - pos[b + 2], q = x * x + y * y + z * z; if (q > .0028) continue; const r = SIZE.pit[events[i].s] + SIZE.pit[events[j].s], d = Math.sqrt(q); if (d < r) { crowd[i] += 1 - d / r; crowd[j] += 1 - d / r; } } events.forEach((e, i) => { e.w = SIZE.pit[e.s] * Math.max(SIZE.tight[e.s], (1 + (crowd[i] - 1) * .16) ** -.4); }); } // .0028 比最大的两个坑半径之和的平方大一点，.053 是它的平方根；按横坐标排好，超出就不用往后比了
  { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(events, e => e.w), gl.STATIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 4, 0); gl.vertexAttribDivisor(2, 1); }
  // 先画重的再画轻的，小坑压在大坑上，谁也不会被整个盖掉；同一等级按日期先后。每个坑记着画到了几成
  const line = events.map((e, i) => i).sort((x, y) => events[x].s - events[y].s || events[x].day - events[y].day || x - y), have = new Float32Array(n).fill(-1), redo = new Set(), pits = new Float32Array(n * 30), pitVao = gl.createVertexArray(), pitBuf = gl.createBuffer();
  gl.bindVertexArray(pitVao); gl.bindBuffer(gl.ARRAY_BUFFER, pitBuf); gl.bufferData(gl.ARRAY_BUFFER, pits.byteLength, gl.DYNAMIC_DRAW); for (const k of [0, 1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1); }
  events.forEach(e => { const lat = Math.asin(e.p[1]), R = e.w * REACH; e.u = Math.atan2(e.p[0], e.p[2]) / (2 * Math.PI) + .5; e.v = .5 - lat / Math.PI; e.ru = Math.min(R / Math.max(Math.cos(Math.abs(lat) + R), .05), 3.1) / (2 * Math.PI); e.rv = R / Math.PI; });
  // 冷热只看离选中的日子隔了几天：选中的那几天最热，一周左右只剩暗红的缝，两三周凉透。凉了几成管样子，还有多热管亮度
  const aged = e => { const d = now - e.day - span + 1; return [ease(clamp((d - .5) / 9)), [1, .97, .88, .80][e.s] * (d <= 0 ? 1 : d < 1 ? 1 - .24 * d : Math.max(0, .78 * Math.exp((1 - d) / 5) - .02))]; };
  // 重画贴图上的几块（或整张）：清掉，再把碰得到这一块的坑按次序全画一遍，坑一张、热度一张。所以画面只由日期和时刻决定，拖回去再播过来是一样的。几块的数据拼在一起只上传一次
  const dig = boxes => {
    const at = []; let m = 0; for (const box of boxes) { at.push(m); for (const i of line) { const w = have[i]; if (w <= 0) continue; const e = events[i]; for (const o of [0, -1, 1]) { const u = e.u + o; if (u + e.ru < box[0] || u - e.ru > box[1] || e.v + e.rv < box[2] || e.v - e.rv > box[3]) continue; if (m === n * 3) return dig([[0, 1, 0, 1]]); pits.set([...e.p, e.w, inst[i * 8 + 5], e.s, w, o, ...aged(e)], m++ * 10); } } } at.push(m);
    gl.bindVertexArray(pitVao); gl.bindBuffer(gl.ARRAY_BUFFER, pitBuf); if (m) gl.bufferSubData(gl.ARRAY_BUFFER, 0, pits, 0, m * 10); gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST);
    for (const [f, wide, prog, hot] of [[pitF, big, P.pit, 0], [hotF, big / 2, P.hot, 1]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, wide, wide / 2); gl.useProgram(prog.p); gl.uniform1f(prog.u.HOT, hot); gl.uniform1i(prog.u.N3, 1); bind(1, N3, gl.TEXTURE_3D); if (hot) { gl.blendEquation(gl.MAX); gl.clearColor(0, 0, 0, 0); } else { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(128 / 255, 128 / 255, 0, 0); }
      boxes.forEach((box, k) => { const x = Math.floor(box[0] * wide) - 1, y = Math.floor(box[2] * wide / 2) - 1; gl.scissor(Math.max(0, x), Math.max(0, y), Math.ceil(box[1] * wide) + 1 - Math.max(0, x), Math.ceil(box[3] * wide / 2) + 1 - Math.max(0, y)); gl.clear(gl.COLOR_BUFFER_BIT); if (at[k + 1] > at[k]) { [4, 4, 2].forEach((c, j) => gl.vertexAttribPointer(j, c, gl.FLOAT, false, 40, at[k] * 40 + j * 16)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, at[k + 1] - at[k]); } });
    }
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  };
  let wait = 0, owed = false, blank = true, inked = NaN, wide = 0; const scar = () => {
    owed = !still && wait-- > 0; if (owed) return; const cut = now + .5, dirty = [...redo]; redo.clear(); // 重画要连带重建缩小层级，比画一帧还贵，所以最多每 8 帧一次；这段时间坑都在火球底下，看不出来
    for (let i = 0; i < n; i++) { const e = events[i]; let w = e.day > cut ? 0 : 1; if (w && !still && e.t0 > OLD && have[i] < 1) w = Math.max(have[i], 0, Math.floor(ease(clamp((T - e.t0 - .12) / 1.1)) * 10 + .001) / 10); if (w !== have[i]) { if (w > 0 || have[i] > 0) dirty.push(e); have[i] = w; } } // 坑在火球底下成形
    if (span !== wide || !(Math.abs(now - inked) < .34) || now === goal && inked !== goal) { blank = true; wide = span; inked = now; } // 换了日子，每个坑都凉了一点或者热了一点
    if (!dirty.length && !blank) return;
    dig(dirty.length > 24 || blank ? [[0, 1, 0, 1]] : dirty.flatMap(e => [0, -1, 1].filter(o => e.u + o + e.ru > 0 && e.u + o - e.ru < 1).map(o => [Math.max(0, e.u + o - e.ru), Math.min(1, e.u + o + e.ru), Math.max(0, e.v - e.rv), Math.min(1, e.v + e.rv)])));
    gl.activeTexture(gl.TEXTURE0); for (const t of [hotT, pitT]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } blank = false; wait = 7;
  };

  const hdr = (w, h) => { const t = tex2(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, 'LINEAR'), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w, h }; }, to = l => { gl.bindFramebuffer(gl.FRAMEBUFFER, l.f); gl.viewport(0, 0, l.w, l.h); };
  const bind = (i, t, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kind, t); };

  let lv = [], view = {}, T = 0, now = day, goal = day, raf = 0, seen = true, last = 0, slow = 12, cost = 0, hi = -1;
  const at = { lat: 20, lon: 120, z: 1 }, vel = { lat: 0, lon: 0 }, aim = { lat: 20, lon: 120, z: 1, k: 1.6 }; let hold = false, drift = 0, frozen = false;
  const size = () => {
    if (!fit() && (lv.length || !W)) return;
    for (const l of lv) { gl.deleteTexture(l.t); gl.deleteFramebuffer(l.f); } lv = [hdr(cv.width, cv.height)]; let a = cv.width, b = cv.height; for (let i = Math.round(Math.log2(b / 9)); i > 0; i--) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); lv.push(hdr(a, b)); } view = cam(W, H); draw();
  };
  let mat = turn(at.lat, at.lon), focal = 1;
  const project = p => { const v = apply(mat, p), c = [v[0] + view.K[0], v[1] + view.K[1], v[2] + view.K[2]], l = Math.hypot(...c); return { x: W / 2 + (view.C[0] + focal * c[0] / -c[2]) * H, y: H / 2 - (view.C[1] + focal * c[1] / -c[2]) * H, face: -(v[0] * c[0] + v[1] * c[1] + v[2] * c[2]) / l }; };
  // 正在亮着的爆炸，挑最亮的几个当光源
  const lights = new Float32Array(NL * 4), tint = new Float32Array(NL * 4), lit = () => {
    lights.fill(0); tint.fill(0); salvo.map(r => { const t = T - r.t0, u = Math.max(0, t - RISE.wait); return [r.p && t > 0 && t < 6 ? dusk * r.lum * ease(clamp(t / RISE.wait)) * mix(.55, 1, clamp(u / .3)) * Math.exp(-RISE.up * u * u / .075) - .01 : 0, r, u]; }).filter(([I]) => I > 0).sort((a, b) => b[0] - a[0]).slice(0, NL - NB).forEach(([I, r, u], k) => { lights.set([...unit(track(r, u)), mix(.018, .11, clamp(RISE.up * u * u / .12))], (NB + k) * 4); tint.set([1, .80, .60, I * 1.9], (NB + k) * 4); });
    const on = []; for (const e of live) { const t = T - e.t0; if (t <= 0 || t > LIFE) continue; const I = SIZE.light[e.s] * e.dim * ease(clamp(t / .09)) * (Math.exp(-t * 4.2) * 1.0 + .30 * Math.exp(-t * .95)) - .003; if (I > 0) on.push([I, e, t]); } // 减去一点，暗到零再关掉，不会突然灭
    // 挤在一起炸时按总量压低，免得叠成一片白
    on.sort((a, b) => b[0] - a[0]); const sum = on.slice(0, NB).reduce((n, [I]) => n + I, 0), k = Math.min(1, 1.5 / (sum + .001) + .12); on.slice(0, NB).forEach(([I, e, t], i) => { const f = SIZE.fire[e.s], hot = Math.exp(-t * 1.5); lights.set([...e.p, f * (1.1 + .9 * (1 - Math.exp(-t * .75)))], i * 4); tint.set([1, mix(.26, .74, hot), mix(.05, .52, hot), I * k * 9], i * 4); });
  };
  // 升空：同一天同一产品的几个漏洞是一组，从同一片海面错开升起来。从哪片海出来，只看镜头和版面，和漏洞、厂商、攻击都没有关系
  const SALVO = 10, sky = new Float32Array(SALVO * 8), skyVao = gl.createVertexArray(), skyBuf = gl.createBuffer(); gl.bindVertexArray(skyVao); gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.bufferData(gl.ARRAY_BUFFER, sky.byteLength, gl.DYNAMIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); }
  const LEANS = [.006, .016, .028, .042], gapOf = () => W > 860 ? .055 : .078; // gapOf：一组里相邻两枚隔多远。约 350 公里，窄屏上球小，约 500 公里
  // 一条航线好不好看，在画面里打分。v 是起点，d 是往哪边偏，都在镜头坐标里。起点要在夜里、火光才照得亮海面和云；要冲出球的边缘，背后是黑天；一整条都不穿过文字和卡片（shy 里的几块，由页面给），做不到就不要
  // 版面和起点每条航线都一样，先算好；起点不行的直接跳过，不用每个方向都试
  const lay = n => { const wide = W > 860, f = view.F, Rr = view.r * H, more = (n - 1) * gapOf() * Rr * .5; return { wide, Rr, more, L: wide ? W * .39 : 12, cx: W / 2 + view.C[0] * H, cy: H / 2 - view.C[1] * H, S: unit(view.sun), see: q => { const c = Z - q[2]; return [W / 2 + (view.C[0] + f * q[0] / c) * H, H / 2 - (view.C[1] + f * q[1] / c) * H]; }, hid: (x, y, m) => { for (const o of shy) if (x > o.l - m && x < o.r + m && y > o.t - m && y < o.b + m) return true; return false; } }; };
  const from0 = (v, { wide, more, L, see, hid }) => { if (v[2] < .30) return null; const s = see(v); return s[0] < L + 10 + more || s[0] > W - 26 - more || s[1] < 60 || s[1] > H * (wide ? .66 : .62) || hid(s[0], s[1], (wide ? 40 : 22) + more) ? null : s; };
  const rate = (v, d, lean, y, s0) => {
    const { wide, more, L, Rr, cx, cy, S, see, hid } = y, c = see(bend(v, d, lean, 2.85)), tilt = Math.abs(Math.atan2(c[0] - s0[0], s0[1] - c[1])); if (tilt > 1.05) return -9; // 横着飞看着像打向谁，不许
    for (const u of [.7, 1.2, 1.7, 2.2, 2.7, 3.3]) { const q = see(bend(v, d, lean, u)); if (!wide && u > 2 && q[0] > W - 14 - more * .7) break; if (q[0] < L + more * .7 || q[0] > W - 14 - more * .7 || q[1] > 6 && hid(q[0], q[1], (wide ? 16 + 10 * u : 9 + 3 * u) + more * .8)) return -9; } // 窄屏上，冲出大气层以后可以从右边出画
    const b = see(bend(v, d, lean, 2)), out = Math.hypot(c[0] - cx, c[1] - cy) / Rr, glow = clamp(((c[0] - cx) * S[0] + (cy - c[1]) * S[1]) / Rr / out + .1), day = dot3(v, S);
    return 1.5 * clamp((s0[1] - c[1]) / (H * .5)) + 1.1 * clamp((out - .85) / .3) + .5 * clamp((Math.hypot(b[0] - cx, b[1] - cy) / Rr - .9) / .2) - 1.1 * glow - 2.2 * clamp((day + .10) / .4) - 2 * clamp((26 - c[1]) / 120) - .45 * tilt - .6 * clamp((.55 - v[2]) / .25);
  };
  // 镜头转走以后，烟还要挂好一阵：那时候也不能压到文字上（9 是不要），也不能变成横着飞；滑到卡片底下能不要就不要
  const slip = (p, d, lean, n, { lat, lon }) => { const m = turn(lat, lon), f = view.F, a = apply(m, p), b = apply(m, d), r = (W > 860 ? 20 : 12) + (n - 1) * gapOf() * view.r * H * .4; let bad = 0, s0; for (const u of [0, .6, 1.2, 2, 2.8, 3.5, RISE.burn]) { const q = bend(a, b, lean, u), c = Z - q[2], x = W / 2 + (view.C[0] + f * q[0] / c) * H, y = H / 2 - (view.C[1] + f * q[1] / c) * H; s0 ??= [x, y]; if (u > 2 && Math.abs(Math.atan2(x - s0[0], s0[1] - y)) > 1.2) return 9; for (const o of shy) if (x > o.l - r && x < o.r + r && y > o.t - r && y < o.b + r) bad = Math.max(bad, o.soft ? .6 : 9); } return bad; };
  const aside = (p, d, k) => { const w = cross(p, d), a = k * gapOf(); return unit(p.map((x, i) => x * Math.cos(a) + w[i] * Math.sin(a))); };
  const over = (p, d, lean, when = T) => { const near = live.filter(e => e.t0 > when - 5 && e.t0 < when + 4.5); return [0, 2.2, 3.1].some(u => { const q = unit(bend(p, d, lean, u)); return near.some(e => dot3(q, e.p) > .94); }); }; // 从正在炸的地方上空飞过，看着像打过去的，不许
  // 开场的构图：先在画面里找出一批好看的航线，再反推镜头该对着哪儿，哪片海正好在那个起点上。next 是镜头接下来要去的地方，from 是现在的经度，挑顺路的
  let staged = '', scenes = []; const stage = (n, next, from) => {
    const key = [W, H, n, JSON.stringify(shy)].join(); if (key !== staged) { staged = key; scenes = []; const y = lay(n); for (let a = 0; a < 36; a++) for (const ro of [.30, .42, .54, .66, .78, .88]) { const v = [ro * Math.cos(a * Math.PI / 18), ro * Math.sin(a * Math.PI / 18), Math.sqrt(1 - ro * ro)], s0 = from0(v, y); if (!s0) continue; const [e, t] = compass(v); for (let k = 0; k < 16; k++) for (const lean of LEANS) { const d = e.map((x, i) => x * Math.sin(k * Math.PI / 8) + t[i] * Math.cos(k * Math.PI / 8)), s = rate(v, d, lean, y, s0); if (s > (W > 860 ? .6 : .2)) scenes.push({ v, d, lean, s }); } } scenes = scenes.sort((x, y) => y.s - x.s).slice(0, 160); }
    let best = null, high = -9;
    for (const { v, d, lean, s } of scenes) { if (s - .1 < high) break; for (const [la, lo] of SEAS) { const cp = Math.cos(la * rad), k = v[0] / cp; if (Math.abs(k) > .98) continue; const rel = Math.asin(k), lat = (Math.atan2(Math.sin(la * rad), cp * Math.cos(rel)) - Math.atan2(v[1], v[2])) / rad, lon = wrap(lo - rel / rad); if (lat < -40 || lat > 52) continue;
      const cost = Math.max(0, wrap(lon - next.lon)) / 90 + Math.max(0, wrap(next.lon - lon)) / 40 + Math.abs(lat - 14) / 90 + (from == null ? 0 : Math.abs(wrap(lon - from)) / 40); if (s - cost < high) continue;
      const m = turn(lat, lon), p = dir(la, lo), g = [m[0] * d[0] + m[1] * d[1] + m[2] * d[2], m[3] * d[0] + m[4] * d[1] + m[5] * d[2], m[6] * d[0] + m[7] * d[1] + m[8] * d[2]]; const own = s - cost - slip(p, g, lean, n, next); if (own < high || over(p, g, lean)) continue; high = own; const [e, t] = compass(p); best = { lat, lon, p, az: Math.atan2(dot3(g, e), dot3(g, t)), lean, s }; } }
    return best; };
  // 之后的几组不为它转镜头：镜头在 see 那儿的时候，看得见哪片海就从哪片海出来。then 是镜头接着要去的地方，used 是刚用过的几片海
  const fan = (v, d, lean) => { const w = cross(v, d), e = bend(v, d, lean, 2.2), x = e[0] - v[0], y = e[1] - v[1]; return Math.abs(w[0] * y - w[1] * x) / (Math.hypot(x, y) + 1e-6); }; // 一组几枚在画面里分得开（1）还是叠成一根（0）
  const berth = (n, see = at, then = see, used = salvo.filter(r => T - r.t0 < 7).map(r => r.p), when = T) => {
    const m = turn(see.lat, see.lon), y = lay(n); let best = null;
    for (const [la, lo] of SEAS) { const p = dir(la, lo), v = apply(m, p), s0 = from0(v, y); if (!s0) continue; const near = used.reduce((x, o) => Math.max(x, clamp((dot3(o, p) - .93) / .06)), 0) * .9; for (let k = 0; k < 16; k++) { const az = k * Math.PI / 8, d = heading(p, az), c = apply(m, d); for (const lean of LEANS) { let s = rate(v, c, lean, y, s0) - near - (n > 1 ? .5 * clamp((.65 - fan(v, c, lean)) / .5) : 0); if (s < -3 || best && s < best.s) continue; s -= slip(p, d, lean, n, then); if ((!best || s > best.s) && s > -3 && !over(p, d, lean, when)) best = { p, az, lean, s, lat: see.lat, lon: see.lon }; } } }
    return best; };
  const stock = () => { sky.fill(0); salvo.forEach((r, i) => { if (r.p) sky.set([...r.p, r.az, r.t0, r.seed, r.k, r.lean], i * 8); }); gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sky); };
  // 一组起飞：最前面那一枚定下来，其余的在它两边排开，前后错开半秒多，往外略微张开
  const place = (q, b, t) => { const d = heading(b.p, b.az), l = Array.from({ length: q.n }, (_, i) => { const k = [0, 1, -1, 2, -2][i] - (q.n % 2 ? 0 : .5), p = aside(b.p, d, k), [e, n] = compass(p), g = d.map((x, j) => x - p[j] * dot3(d, p)), z = (Math.sin((i + 1) * 12.9898 + t) * 43758.5453 % 1 + 1) % 1; return { id: q.id, i, p, az: Math.atan2(dot3(g, e), dot3(g, n)) + k * .10 * (b.lean > .01 ? 1 : 0), lean: b.lean * (1 + (z - .5) * .12), t0: t + i * GAP + z * .08, seed: z, k: q.n > 1 ? .92 : 1, lum: q.n > 2 ? .62 : q.n > 1 ? .75 : 1 }; }); salvo = salvo.concat(l).slice(-SALVO); quiet = Math.max(quiet, t + (q.n - 1) * GAP + RISE.life); };
  // 升完的烟跟着球转，快碰到标题和数字就先淡掉。还有在升的就等它升完；卡片有自己的底色，不算；转到球背后的看不见，也不算
  const smudge = () => salvo.every(r => T > r.t0 + RISE.burn + .2) && salvo.some(r => { for (let u = 0; u <= RISE.burn; u += .3) { const q = apply(mat, track(r, u)), c = Z - q[2]; if (q[2] < 0 && Math.hypot(q[0], q[1]) < 1) continue; const x = W / 2 + (view.C[0] + view.F * q[0] / c) * H, y = H / 2 - (view.C[1] + view.F * q[1] / c) * H; if (shy.some(o => !o.soft && x > o.l - 6 && x < o.r + 6 && y > o.t - 6 && y < o.b + 6)) return true; } return false; });
  let peek = 0; const GAP = .56, loft = dt => { let some = false; if (salvo.length && dusk === 1 && T > peek) { peek = T + .15; if (smudge()) dusk = .999; } if (dusk < 1 && (dusk -= dt / .4) <= 0) { salvo = []; dusk = 1; some = true; } queue = queue.filter(q => { if (T < q.t0 || T < q.ask) return true; q.ask = T + .2; const b = q.on && Math.abs(wrap(q.on.lon - at.lon)) < 28 ? q.on : berth(q.n, { lat: at.lat, lon: at.lon + clamp(wrap(aim.lon - at.lon), -30, 30) * (aim.on ? .6 : 0) }, aim.on ? aim : at); if (b && (b === q.on || b.s > (T > q.t0 + 1 ? .1 : .6))) { if (dusk < 1) { salvo = []; dusk = 1; } place(q, b, T); some = true; return false; } return T < q.t0 + 5; }); const n = salvo.length; salvo = salvo.filter(r => T < r.t0 + RISE.life); if (some || n !== salvo.length) stock(); }; // 眼前没有合适的海就等一等，等镜头转过去；一直没有就算了，数字里照样有它
  let dusk = 1, shy = [], salvo = [], queue = [], live = [], span = 1, quiet = 0, lastGlow = -9, shown = -9;
  const common = p => { gl.useProgram(p.p); const u = p.u; gl.uniform2f(u.R, W, H); gl.uniform2f(u.C, ...view.C); gl.uniform1f(u.D, D); gl.uniform1f(u.F, focal); gl.uniform1f(u.T, T); gl.uniform1f(u.NOW, now); gl.uniform3f(u.K, ...view.K); gl.uniformMatrix3fv(u.M, false, mat); if (u.B) gl.uniform1i(u.B, 0); if (u.N3) gl.uniform1i(u.N3, 1); if (u.CR) gl.uniform1i(u.CR, 2); if (u.HT) gl.uniform1i(u.HT, 3); };
  // 亮起来之前把每个着色器先用一次，一帧一个，只画一个点：头一次用到时显卡要现配，全挤在亮起那一帧或者第一炸那一帧就是一顿
  const dot = f => { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); f(); gl.disable(gl.SCISSOR_TEST); }, spots = (p, a) => dot(() => { to(lv[0]); gl.enable(gl.BLEND); gl.bindVertexArray(vao); gl.blendFuncSeparate(gl.ONE, a, gl.ZERO, gl.ONE); common(p); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); });
  const prime = [() => scar(), () => dot(() => { to(lv[0]); gl.bindVertexArray(none); common(P.planet); gl.drawArrays(gl.TRIANGLES, 0, 3); }), () => spots(P.ember, gl.ONE), () => spots(P.ring, gl.ONE), () => spots(P.fire, gl.ONE_MINUS_SRC_ALPHA), ...[[P.steam, 4], [P.plume, 144], [P.rocket, 4]].map(([p, k]) => () => dot(() => { to(lv[0]); gl.enable(gl.BLEND); gl.bindVertexArray(skyVao); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); common(p); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, k, 1); gl.disable(gl.BLEND); })), () => dot(() => { gl.bindVertexArray(none); bind(0, lv[0].t); to(lv[1]); gl.useProgram(P.down.p); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.up.p); bind(0, lv[2].t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); })];
  const draw = () => {
    if (!lv.length || baked < STRIPS) return; mat = turn(at.lat, at.lon); focal = view.F * at.z; lit(); scar(); gl.disable(gl.BLEND); gl.bindVertexArray(none); bind(0, baseT); bind(1, N3, gl.TEXTURE_3D); bind(2, pitT); bind(3, hotT); to(lv[0]);
    common(P.planet); const L = Math.hypot(...view.sun); gl.uniform3f(P.planet.u.SUN, ...view.sun.map(v => v / L)); gl.uniform1f(P.planet.u.LAND, view.land ?? 1); gl.uniform4fv(P.planet.u.L, lights); gl.uniform4fv(P.planet.u.LC, tint); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.bindVertexArray(vao); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    common(P.ember); gl.uniform1f(P.ember.u.HI, hi); gl.uniform1f(P.ember.u.SPAN, span); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    if (live.some(e => T > e.t0 && T < e.t0 + LIFE)) { common(P.ring); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); common(P.fire); gl.uniform1f(P.fire.u.Q, small ? 9 : 14); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    if (salvo.length) { gl.bindVertexArray(skyVao); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); for (const [p, k] of [[P.steam, 4], [P.plume, 144], [P.rocket, 4]]) { common(p); if (p.u.SUN) gl.uniform3f(p.u.SUN, ...view.sun.map(v => v / L)); gl.uniform1f(p.u.X, dusk); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, k, salvo.length); } }
    gl.disable(gl.BLEND); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0);
    for (let i = 1; i < lv.length; i++) { to(lv[i]); gl.useProgram(P.down.p); gl.bindTexture(gl.TEXTURE_2D, lv[i - 1].t); gl.uniform2f(P.down.u.P, 1 / lv[i].w, 1 / lv[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = lv.length - 1; i > 1; i--) { to(lv[i - 1]); gl.useProgram(P.up.p); gl.bindTexture(gl.TEXTURE_2D, lv[i].t); gl.uniform2f(P.up.u.P, 1 / lv[i - 1].w, 1 / lv[i - 1].h); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.post.p); bind(0, lv[0].t); bind(1, lv[1].t); gl.uniform1i(P.post.u.S, 0); gl.uniform1i(P.post.u.BL, 1); gl.uniform2f(P.post.u.R, W, H); gl.uniform1f(P.post.u.D, D); gl.uniform1f(P.post.u.T, still ? 0 : T); gl.uniform4f(P.post.u.V, ...view.fade); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  };
  const move = dt => {
    if (!frozen) { T += dt; loft(dt); let some = false; for (const e of live) { if (e.rush > 1 && T < e.t0 + LIFE) { e.t0 -= dt * (e.rush - 1); inst[e.i * 8 + 6] = e.t0; some = true; } if (e.due && T >= e.t0) { inst[e.i * 8 + 6] = e.t0; inst[e.i * 8 + 7] = e.dim; e.due = false; some = true; } } if (some) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst); } } now += (goal - now) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - now) < .01) now = goal;
    if (!hold) { if (aim.on) glide(at, vel, aim, aim.k, aim.max, dt); else { const s = Math.exp(-dt * 1.8); vel.lon = vel.lon * s - (frozen ? 0 : drift) * .9 * (1 - s); vel.lat = vel.lat * s + (18 - at.lat) * .05 * (1 - s); at.lon = wrap(at.lon + vel.lon * dt); at.lat = clamp(at.lat + vel.lat * dt, -62, 72); } }
    at.z += (aim.z - at.z) * (1 - Math.exp(-dt * 1.7));
  };
  // 分辨率跟着帧率走，每 45 帧看一次平均：连着两次跟不上就降一档。降完没有明显变快，说明慢的不是这张画面（窗口被别的盖住、机器在忙别的），升回去，过一分钟再说。顺了一阵、又没有东西在炸，再升回来；升完很快又跟不上，下次就多等几倍时间
  const top = cap; let level = 0, skip = 30, sum = 0, count = 0, bad = 0, before = 0, rest = 0, again = 10e3, raised = -1e9, changed = 0;
  const step = (d, t) => { level += d; cap = Math.max(.66, Math.min(top, devicePixelRatio || 1) * .78 ** level); skip = 12; bad = 0; changed = t; size(); };
  const pace = (ms, t) => {
    if (ms > 200 || skip-- > 0) return; sum += Math.min(ms, 90); if (++count < 45) return; slow = sum / count; sum = count = 0;
    if (before) { const same = slow > before * .88; before = 0; if (same) { rest = t + 6e4; return step(-1, t); } }
    bad = slow > 25 ? bad + 1 : 0;
    if (bad > 1 && cap > .7 && t > rest) { before = slow; if (t - raised < 3e4) again *= 4; step(1, t); }
    else if (slow < 18 && level && T > quiet && t - changed > again) { raised = t; step(-1, t); }
  };
  const tick = t => {
    if (dead) return; if (baked === STRIPS && prime.length) { if (lv.length > 2) { mat = turn(at.lat, at.lon); focal = view.F * at.z; bind(0, baseT); bind(1, N3, gl.TEXTURE_3D); bind(2, pitT); bind(3, hotT); prime.shift()(); } if (!prime.length) { draw(); onready?.(); onframe?.(api); } last = t; raf = requestAnimationFrame(tick); return; }
    if (baked < STRIPS) { raf = 0; if (!pending()) bake(); last = t; raf = requestAnimationFrame(tick); return; }
    raf = 0; if (!seen || document.hidden) return; const ms = t - last, calm = !hold && !aim.busy && T > quiet && Math.abs(vel.lon) < 3 && now === goal; if (calm && ms < 12) { raf = requestAnimationFrame(tick); return; } last = t; raf = -1; // -1：这一帧还没画完，里面再叫 run() 不重复排队
    pace(ms, t);
    const dt = Math.min(.05, ms / 1000 || .016); api.step?.(T, dt); move(dt); const c0 = performance.now(); draw(); cost = cost * .9 + (performance.now() - c0) * .1; onframe?.(api); raf = !frozen || hold || owed || now !== goal || aim.on && (Math.abs(wrap(aim.lon - at.lon)) > .05 || Math.abs(aim.lat - at.lat) > .05) || Math.abs(vel.lon) > .02 ? requestAnimationFrame(tick) : 0;
  };
  const run = () => { if (!raf && !still && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  const api = {
    project, at, aim, vel, events, run, draw, gl, get T() { return T; }, get view() { return { W, H, D, cost, slow, pits: have.reduce((m, w) => m + (w > 0), 0) }; }, get now() { return now; }, get focal() { return focal * H; },
    // 换到某一天，days 是从这天往前数几天算热的。plan：[[事件序号, 几秒后引爆, 要不要照亮周围]]；没列进来的当天事件直接是余烬。同一天再来一轮时，还没轮到的坑保持原样（due），到点才重新炸
    show(d, plan = [], days = 1) {
      span = days; const back = d < goal, fresh = new Set(plan.map(([i]) => events[i])); goal = d; if (still) now = d;
      for (const e of live) if (e.glow && e.at <= T) lastGlow = Math.max(lastGlow, e.at); let glowAt = lastGlow; const pace = clamp((T - shown) / 1.5, .3); shown = T;
      const times = plan.map(([, dt]) => dt), rate = plan.reduce((m, [i]) => m + SIZE.light[events[i].s], 0) / Math.max(1, Math.max(...times) - Math.min(...times)), soft = .32 * pace * Math.min(1, 2 / (rate + .01)); // 换得越快、一秒里炸得越多，没轮到照亮周围的就越暗，任何一秒的大面积闪光不超过 3 次
      const rest = live.filter(e => { if (!fresh.has(e) && !back && !still && e.t0 > T && e.t0 < T + .6) { if (e.glow) glowAt = Math.max(glowAt, e.at); return true; } if (!fresh.has(e) && !back && !still && T > e.t0 && T < e.t0 + LIFE) { e.rush = Math.max(1, (SIZE.burn[e.s] - T + e.t0) / (e.s ? .45 : .8)); return true; } e.t0 = OLD; e.due = false; inst[e.i * 8 + 6] = OLD; return false; }); // 往后播时，上一批已经炸开的加快烧完，马上要炸的照样炸，不硬切，也不会越积越多
      live = plan.map(([i, dt, glow]) => { const e = events[i]; if (back && have[i] > 0) { have[i] = 0; redo.add(e); } // 拖回这一天再炸一遍，坑先收起来
         e.i = i; e.t0 = T + dt; e.rush = 1; e.at = e.t0; e.glow = glow && (still || e.at - glowAt >= (pace < .95 ? 1 : .75)); if (e.glow) glowAt = e.at; e.dim = e.glow ? 1 : soft; e.due = !still && have[i] >= 1; if (!e.due) { inst[i * 8 + 6] = e.t0; inst[i * 8 + 7] = e.dim; } return e; }).concat(rest);
      quiet = Math.max(T, ...live.map(e => e.t0)) + LIFE; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst); if (still) draw(); run(); },
    snap() { now = goal; at.lat = aim.lat; at.lon = aim.lon; at.z = aim.z; vel.lat = vel.lon = 0; if (still) { draw(); onframe?.(api); } },
    spin(v) { drift = v; }, freeze(v) { frozen = v; run(); }, wake: run,
    look(lat, lon, k = 1.6, z = 1, max = 0) { aim.on = true; aim.max = max; aim.lat = clamp(lat, -50, 60); aim.lon = lon; aim.k = k; aim.z = z; run(); }, free() { aim.on = false; aim.z = 1; },
    hold(v) { hold = v; }, mark(i) { hi = i; if (still) draw(); else run(); }, jump(dt) { while (baked < STRIPS && !dead) bake(); for (let i = 0; i < dt * 60; i++) { api.step?.(T, 1 / 60); move(1 / 60); } if (dt > .1) wait = 0; draw(); },
    // 升空：[{ id, n 几枚, dt 几秒后点火, on 开场构图 }, …]。stage(几枚, 接下来看哪儿, 现在的经度) 给开场构图和镜头位置。flying() 是每一枚现在在画面里的位置
    eye: cam => gaze(view, W, H, shy)(cam), trail: ({ p, az, lean }) => [0, 1.2, 2.2, 3.1].map(u => unit(bend(p, heading(p, az), lean, u))), stage, berth, fly(list, hurry) { if (hurry && salvo.length && dusk === 1) dusk = .999; queue = list.map(q => ({ ...q, t0: T + q.dt })); if (still) { mat = turn(at.lat, at.lon); salvo = []; for (const q of queue) { const b = q.on ?? berth(q.n); if (b && !salvo.some(r => dot3(r.p, b.p) > .92)) place(q, b, T + q.dt); } queue = []; stock(); draw(); } run(); },
    shy(l) { shy = l; }, waft() { if (salvo.length && dusk === 1) dusk = .999; }, // waft：镜头要大转了，天上的旧烟先淡掉，不跟着扫过文字
    flying: () => salvo.filter(r => T > r.t0).map(r => { const u = T - r.t0 - RISE.wait; return { r, id: r.id, i: r.i, u, ...project(track(r, clamp(u, 0, RISE.burn))) }; }), along: (r, u) => project(track(r, u)),
    burning: () => live.filter(e => T > e.t0 && T < e.t0 + LIFE),
  };
  new ResizeObserver(() => { size(); onframe?.(api); }).observe(cv); new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cv); document.addEventListener('visibilitychange', run);
  cv.addEventListener('webglcontextlost', () => { seen = false; onfail?.(); });
  size(); if (still) { while (baked < STRIPS && !dead) bake(); draw(); if (!dead) onready?.(); } return dead ? null : api;
}
