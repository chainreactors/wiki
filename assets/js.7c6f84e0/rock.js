// 陨石的外形、表面和断裂，启动时由显卡算好存进贴图，之后每帧只取样。
// 表面：两张立方体贴图，A 是法线和遮蔽，B 是半径、离裂缝多远、金属、颜色深浅。
// 碎块：每块从自己的中心向四周探出去，碰到外壳、断面或熔核为止，顶点存进一张图（ATLAS），画的时候按编号取。相邻两块用的是同一道断面，所以合得上。
const PCG = `uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
int PER=0; vec3 h3(ivec3 p){ if(PER>0) p=((p%PER)+PER)%PER; return vec3(pcg(uvec3(p+32768)))/4294967295.; }
vec3 vn(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); ivec2 o=ivec2(0,1);
  return mix(mix(mix(h3(i),h3(i+o.yxx),f.x),mix(h3(i+o.xyx),h3(i+o.yyx),f.x),f.y),mix(mix(h3(i+o.xxy),h3(i+o.yxy),f.x),mix(h3(i+o.xyy),h3(i+o.yyy),f.x),f.y),f.z); }
float gn(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); float s=0.; for(int k=0;k<8;k++){ ivec3 o=ivec3(k&1,(k>>1)&1,k>>2); vec3 w=mix(1.-u,u,vec3(o)); s+=dot(h3(i+o)*2.-1.,f-vec3(o))*w.x*w.y*w.z; } return s; }
vec3 wor(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); float a=9.,b=9.,id=0.; for(int z=-1;z<2;z++) for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec3 o=ivec3(x,y,z); vec3 h=h3(i+o),d=vec3(o)+h-f; float e=dot(d,d); if(e<a){ b=a; a=e; id=fract(h.x*7.+h.y*13.); } else b=min(b,e); } return vec3(sqrt(a),sqrt(b),id); }`;
const TRI = `#version 300 es
void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1); }`;
const TOP = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler3D; ${PCG}
vec3 face(int f,vec2 u){ return f==0?vec3(1,-u.y,-u.x):f==1?vec3(-1,-u.y,u.x):f==2?vec3(u.x,1,u.y):f==3?vec3(u.x,-1,-u.y):f==4?vec3(u.x,-u.y,1):vec3(-u.x,-u.y,-1); }`;
// 断裂前的坐标先扭一下，平的切面就成了粗糙的断面
const WARP = `vec3 warp(vec3 p){ vec3 w=(vn(p*1.9+7.)-.5)*.26+(vn(p*4.6+31.)-.5)*.115+(vn(p*11.+3.)-.5)*.050; vec3 r=abs(vn(p*7.3+17.)-.5); return p+w+(r-.25)*.085+(vn(p*27.)-.5)*.016; }`;

/* 高度：先定大形，再压出气印和撞击坑，最后是裂纹和颗粒。长度单位是陨石半径 */
const HEIGHT = TOP + `
uniform int f; uniform float n,b; uniform vec4 facet[10]; out float o;
float bowl(vec3 a){ float t=max(.22-a.y+a.x,0.); return min(a.x*a.x,.75)-t*t*1.8-.30; } // 气印：圆底的浅坑，坑与坑之间留一道圆钝的棱
float crater(vec3 p,float fr,float pick,float deep){ vec3 g=p*fr; ivec3 i=ivec3(floor(g)); vec3 q=fract(g); float s=0.; for(int z=-1;z<2;z++) for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec3 c=ivec3(x,y,z); vec3 h=h3(i+c+77),k=h3(i+c+991); if(k.x>pick) continue; float r=mix(.28,.72,k.y*k.y),d=length(vec3(c)+h-q)/r; if(d>1.7) continue;
    float dip=d<1.?-(1.-d*d)*(1.-.25*smoothstep(.45,.0,d)):0.,rim=exp(-pow((d-1.02)/.17,2.))*.30*(.55+.9*k.z); s+=(dip*.46+rim)*r*deep; } return s/fr; }
void main(){ vec2 u=(gl_FragCoord.xy-b)/n*2.-1.; vec3 d=normalize(face(f,u)); vec3 ax=d*vec3(.86,1.08,.98)+d.yzx*vec3(.10,-.06,0.); float r=.97/length(ax)+.22*gn(d*1.1+11.3)+.16*gn(d*2.3+3.7);
  for(int i=0;i<10;i++){ float c=dot(d,facet[i].xyz); if(c>.2){ float k=facet[i].w/c,e=clamp(.5+.5*(k-r)/.035,0.,1.); r=mix(k,r,e)-.035*e*(1.-e); } } // 几处被削平的大面，让它有棱角
  vec3 p=d*r,w=p+(vn(p*3.1+5.)-.5)*.22; r+=STY_LUMP*gn(p*3.6+9.);
  float pit=smoothstep(.30,.62,vn(p*1.5+21.).x); vec3 a=wor(w*STY_PITF+4.); r+=STY_PIT*mix(.45,1.,pit)*bowl(a);
  a=wor(w*STY_PITF*2.3+14.); r+=STY_PIT*.28*(1.-.6*pit)*bowl(a);
  r+=crater(w,1.9,STY_CRA,1.)+crater(p+(w-p)*.4,4.6,STY_CRA*.8,.85); p=d*r; r+=crater(p,11.,STY_CRA*.7,.7)+crater(p,24.,STY_CRA*.5,.6); p=d*r; // 之后的小起伏按压完坑的位置算，陡壁上才不会拉丝
  vec3 e=wor(p*2.3+(vn(p*5.)-.5)*.16+(vn(p*31.)-.5)*.05+40.); float crk=smoothstep(.022,.0,e.y-e.x)*smoothstep(.50,.62,vn(p*1.7+60.).y); r-=.014*crk; e=wor(p*6.1+(vn(p*15.)-.5)*.22+70.); r-=.0045*smoothstep(.04,.0,e.y-e.x)*smoothstep(.52,.62,vn(p*2.6+80.).z);
  float gr=0.,m=1.; vec3 q=p*13.; for(int i=0;i<6;i++){ float g=gn(q); gr+=(i<3?.16-abs(g):g*.8)*m; q=q*2.03+17.1; m*=.56; } r+=STY_GRAIN*gr*(.55+.9*vn(p*2.6+90.).x); o=r-1.; }`;
// 法线从高度的差分来；凹处压暗，凸处的棱稍亮
const NORMAL = TOP + `
uniform int f; uniform float n,b; uniform sampler2D S; out vec4 o; float R(ivec2 p){ return 1.+texelFetch(S,p,0).r; } vec3 P(ivec2 p){ return normalize(face(f,(vec2(p)+.5-b)/n*2.-1.))*R(p); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy+b),e=ivec2(1,0); vec3 c=P(p),N=normalize(cross(P(p+e.yx)-P(p-e.yx),P(p+e)-P(p-e))); float occ=0.,q=0.; if(dot(N,c)<0.) N=-N; int B=int(b)-1;
  for(int k=0;k<24;k++){ float a=float(k)*2.399963,l=pow((float(k)+.7)/24.,1.35)*float(B); ivec2 t=ivec2(round(vec2(cos(a),sin(a))*l)); if(t==ivec2(0)) continue; vec3 v=P(p+t)-c; float w=1./(1.+l*.02); occ+=max(dot(v,N)/length(v)-.02,0.)*w; q+=w; } o=vec4(N*.5+.5,exp(-occ/q*5.5)); }`;
const FIELD = TOP + WARP + `
uniform int f,K; uniform float n,b,m; uniform sampler2D S; uniform vec4 seed[40]; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy/m; ivec2 t=ivec2(u*n+b); float h=.25*(texelFetch(S,t,0).r+texelFetch(S,t-ivec2(1,0),0).r+texelFetch(S,t-ivec2(0,1),0).r+texelFetch(S,t-ivec2(1),0).r); vec3 p=normalize(face(f,u*2.-1.))*(1.+h),q=warp(p); float a=9.,c=9.;
  int j=0; for(int i=0;i<K;i++){ float e=dot(q-seed[i].xyz,q-seed[i].xyz); if(e<a){ a=e; j=i; } } for(int i=0;i<K;i++) if(i!=j){ vec3 g=seed[i].xyz-seed[j].xyz; c=min(c,(dot(q-seed[i].xyz,q-seed[i].xyz)-a)/(2.*length(g))); }
  o=vec4(h,c,smoothstep(.60,.78,vn(p*5.+110.).x*.6+vn(p*17.+120.).x*.4),vn(p*3.3+130.).x*.6+vn(p*13.+140.).y*.4); }`;
/* 碎块的顶点：w=1 是外壳，0 是断面，.5 是正好落在棱上 */
const SHARD = TOP + WARP + `
uniform samplerCube B; uniform vec4 seed[40]; uniform int K,me; uniform float n,core; uniform vec2 at; out vec4 o; int A; float fa,fb; vec3 na,nb;
void con(float v,vec3 g,int id){ if(v<fa){ fb=fa; nb=na; fa=v; na=g; A=id; } else if(v<fb){ fb=v; nb=g; } }
void eval(vec3 p){ fa=fb=9.; vec3 q=warp(p); float l=length(p); if(me<0){ con(core-length(q),q/length(q),99); return; } con(1.+textureLod(B,p,0.).r-l,p/l,-1); vec3 s=seed[me].xyz; float e=dot(q-s,q-s); for(int i=0;i<K;i++) if(i!=me){ vec3 g=seed[i].xyz-s; float m=length(g); con((dot(q-seed[i].xyz,q-seed[i].xyz)-e)/(2.*m),g/m,i); } l=length(q); con(l-core,-q/l,98); }
void main(){ ivec2 i=ivec2(gl_FragCoord.xy-at),t=i/int(n); vec2 u=vec2(i-t*int(n))/(n-1.)*2.-1.; u=tan(u*.7853982); vec3 d=normalize(face(t.x+t.y*3,u)),c=me<0?vec3(0):seed[me].xyz; if(me>=0) for(int k=0;k<9;k++) c-=(warp(c)-seed[me].xyz)*.8;
  float s=0.; for(int k=0;k<56;k++){ eval(c+d*s); if(fa<.0004) break; s+=fa*.62; } vec3 p=c+d*s; float gap=s*1.5708/(n-1.)*.72; eval(p); float w=A==-1?1.:0.;
  if(fb<gap){ bool rim=A==-1||false; for(int k=0;k<7;k++){ float x=fa,y=fb; vec3 g=na,h=nb; p+=g*x*.8; p+=h*y*.8*sqrt(max(0.,1.-dot(g,h)*dot(g,h)))+h*0.; eval(p); } float R=1.+textureLod(B,p,0.).r-length(p); if(abs(R)<.006) w=.5; }
  o=vec4(p,w); }`;
// 熔岩用的立体纹理：大小两层硬壳的缝、云状起伏、颗粒
const LAVA = TOP + `uniform float z; out vec4 o; void main(){ vec3 p=vec3(gl_FragCoord.xy,z+.5)/64.; PER=5; vec3 w=(vn(p*5.)-.5)*.55; PER=4; vec3 a=wor(p*4.+w); PER=10; vec3 b=wor(p*10.+w*1.6); float g=0.,m=.5; for(int i=0;i<4;i++){ PER=4<<i; g+=gn(p*float(PER)+0.)*m*1.5; m*=.55; } PER=16; vec3 c=wor(p*16.); o=vec4(min(1.,(a.y-a.x)*1.6),min(1.,(b.y-b.x)*1.6),clamp(g+.5,0.,1.),min(c.x,1.)); }`;

const PAD = 24;
export const GRID = [97, 57, 33];
// 五个只在开场用一次的程序。交给调用的人去编译，编译好了再传进 quarry
export const TOOLS = style => { const sub = s => Object.entries(style).reduce((a, [k, v]) => a.replaceAll('STY_' + k, Number(v).toFixed(4)), s); return [HEIGHT, NORMAL, FIELD, SHARD, LAVA].map(s => [TRI, sub(s)]); };
// 分步算，每个 yield 之间是一小份活，调用的人一帧做一份，不会卡住页面。sets：几套断裂方式，每套 { seeds, core }
// 'skin' 之后整颗的石头就能画了，全部做完才有碎块。out 里是贴图，和每块碎石在 ATLAS 里的位置
export function* quarry(gl, tools, sets, side, out) {
  const T2 = gl.TEXTURE_2D, CM = gl.TEXTURE_CUBE_MAP, X = gl.TEXTURE_CUBE_MAP_POSITIVE_X, fine = gl.getExtension('EXT_color_buffer_float'), half = side >> 1, [hp, np, fp, sp, lp] = tools;
  const par = (t, min, mag, wrap = gl.CLAMP_TO_EDGE) => { gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, mag); for (const k of ['S', 'T', 'R']) gl.texParameteri(t, gl['TEXTURE_WRAP_' + k], wrap); };
  const tex = (t, f) => { const x = gl.createTexture(); gl.bindTexture(t, x); f(); return x; }, fb = gl.createFramebuffer(), vao = gl.createVertexArray(), lv = s => Math.log2(s) + 1 | 0;
  const on = () => { gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); }; on(); // 中间插着画别的，每次接着做之前先把状态摆好
  const full = side + PAD * 2, tmp = tex(T2, () => { gl.texStorage2D(T2, 1, fine ? gl.R32F : gl.R16F, full, full); par(T2, gl.NEAREST, gl.NEAREST); });
  const A = tex(CM, () => { gl.texStorage2D(CM, lv(side), gl.RGBA8, side, side); par(CM, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); }), B = tex(CM, () => { gl.texStorage2D(CM, lv(half), gl.RGBA16F, half, half); par(CM, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); });
  const L = tex(gl.TEXTURE_3D, () => { gl.texStorage3D(gl.TEXTURE_3D, 7, gl.RGBA8, 64, 64, 64); par(gl.TEXTURE_3D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT); });
  const go = (p, x, y, w, h, set) => { gl.useProgram(p.p); gl.viewport(x, y, w, h); set(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const seeds = s => { const a = new Float32Array(160); s.seeds.forEach((o, i) => a.set(o.c, i * 4)); return a; }, first = seeds(sets[0]);
  for (let f = 0; f < 6; f++) {
    gl.bindTexture(T2, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tmp, 0); for (const k of [0, 1]) { if (k) { yield; on(); gl.bindTexture(T2, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, tmp, 0); } gl.enable(gl.SCISSOR_TEST); gl.scissor(0, k * full / 2, full, full / 2); go(hp, 0, 0, full, full, u => { gl.uniform1i(u.f, f); gl.uniform1f(u.n, side); gl.uniform1f(u.b, PAD); gl.uniform4fv(u['facet[0]'], FACETS); }); } gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(T2, tmp); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, X + f, A, 0); go(np, 0, 0, side, side, u => { gl.uniform1i(u.f, f); gl.uniform1f(u.n, side); gl.uniform1f(u.b, PAD); gl.uniform1i(u.S, 0); });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, X + f, B, 0); go(fp, 0, 0, half, half, u => { gl.uniform1i(u.f, f); gl.uniform1i(u.K, sets[0].seeds.length); gl.uniform1f(u.n, side); gl.uniform1f(u.m, half); gl.uniform1f(u.b, PAD); gl.uniform1i(u.S, 0); gl.uniform4fv(u['seed[0]'], first); }); yield; on();
  }
  gl.bindTexture(T2, null); for (const t of [A, B]) { gl.bindTexture(CM, t); gl.generateMipmap(CM); }
  yield; on(); for (let z = 0; z < 64; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, L, 0, z); go(lp, 0, 0, 64, 64, u => gl.uniform1f(u.z, z)); } gl.bindTexture(gl.TEXTURE_3D, L); gl.generateMipmap(gl.TEXTURE_3D); gl.deleteTexture(tmp); Object.assign(out, { A, B, L }); yield 'skin';
  // 排版：每块占 3×2 格，格子边长按块头大小分三档
  const W = 2048, list = []; let x = 0, y = 0, row = 0; sets.forEach((s, k) => { for (let i = -1; i < s.seeds.length; i++) { const z = i < 0 ? .5 : s.seeds[i].size; list.push({ k, i, g: s.grid ?? (z > .46 ? 0 : z > .30 ? 1 : 2) }); } }); list.sort((a, b) => a.g - b.g);
  for (const o of list) { o.n = GRID[o.g]; if (x + o.n * 3 > W) { x = 0; y += row; row = 0; } o.x = x; o.y = y; x += o.n * 3; row = Math.max(row, o.n * 2); }
  on(); const atlas = tex(T2, () => { gl.texStorage2D(T2, 1, fine ? gl.RGBA32F : gl.RGBA16F, W, y + row); par(T2, gl.NEAREST, gl.NEAREST); }); gl.bindTexture(T2, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, atlas, 0); gl.bindTexture(CM, B); gl.enable(gl.SCISSOR_TEST);
  for (const [i, o] of list.entries()) { if (i && i % 7 === 0) { yield; on(); gl.enable(gl.SCISSOR_TEST); gl.bindTexture(CM, B); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, atlas, 0); } gl.scissor(o.x, o.y, o.n * 3, o.n * 2); go(sp, 0, 0, W, y + row, u => { gl.uniform1i(u.B, 0); gl.uniform4fv(u['seed[0]'], seeds(sets[o.k])); gl.uniform1i(u.K, sets[o.k].seeds.length); gl.uniform1i(u.me, o.i); gl.uniform1f(u.n, o.n); gl.uniform1f(u.core, sets[o.k].core); gl.uniform2f(u.at, o.x, o.y); }); }
  gl.disable(gl.SCISSOR_TEST); gl.deleteFramebuffer(fb); gl.deleteVertexArray(vao); for (const p of tools) gl.deleteProgram(p.p);
  Object.assign(out, { atlas, slot: (k, i) => list.find(o => o.k === k && o.i === i) });
}
const FACETS = [[-.55, .75, .36, .88], [.62, .52, .58, .90], [-.15, -.80, .58, .86], [.85, -.42, .30, .87], [-.93, -.05, .36, .93], [.12, .98, -.15, .90], [.35, .05, .94, .94], [.4, -.6, -.7, .85], [-.6, .3, -.74, .86], [.7, .3, -.65, .9]].flatMap(([x, y, z, d]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, d]; });
