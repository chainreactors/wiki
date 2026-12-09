/* V8 · scroll edition. Local illustrative motion only: no requests, telemetry or security actions.
 * Each scene owns a visible-time clock. Offscreen/background time never advances it.
 * Entry plays once; re-entry resumes unfinished scenes; completion remains still.
 */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const clamp = (n, a=0, b=1) => Math.min(b, Math.max(a,n));
  const ease = n => 1-Math.pow(1-clamp(n),3);
  const svgNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs={}) => {
    const node = document.createElementNS(svgNS,tag);
    Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,String(v)));
    return node;
  };
  const config = window.RECRUITMENT_CONFIG || {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = config.enableMotion !== false;
  const off = () => !enabled || reduced.matches;
  const rcI18n = window.__RC_I18N__;
  const rcCopy = () => rcI18n ? rcI18n.getCopy() : null;
  let catalog = [];
  if (Array.isArray(window.__RECRUITMENT_PROJECT_DATA__)) {
    catalog = window.__RECRUITMENT_PROJECT_DATA__;
  } else {
    try { catalog = JSON.parse($('#project-data').textContent); } catch (_) { return; }
  }
  if (!Array.isArray(catalog)) return;
  const scenes = [];
  let raf=0, last=0, scrolling=0;
  document.documentElement.classList.add('enhanced','scroll-edition');

  function state(scene) {
    const next = reduced.matches ? 'static' : !enabled ? 'paused' : scene.done ? 'complete' : scene.active && !document.hidden && !scene.hold ? 'playing' : scene.time>0 ? 'paused' : 'idle';
    if(scene.element.dataset.motionState!==next) scene.element.dataset.motionState=next;
    scene.element.classList.toggle('scene-paused',next!=='playing');
  }
  function register(name,element,duration,render,{threshold=.5,finish=null}={}) {
    const scene={name,element,duration,render,finish:finish||(()=>render(duration)),time:0,active:false,done:false,hold:false,threshold};
    element.classList.add('motion-scene'); element.dataset.motionScene=name;
    scenes.push(scene); render(0); state(scene); return scene;
  }
  function inView(element,threshold) {
    const r=element.getBoundingClientRect();
    const v=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top));
    const h=Math.max(0,Math.min(r.right,innerWidth)-Math.max(0,r.left));
    return r.height>0 && r.width>0 && h>Math.min(r.width,innerWidth)*.4 && v >= Math.min(r.height,innerHeight)*threshold;
  }
  function refresh() {
    scrolling=0;
    if(typeof paintThread === "function")paintThread();
    scenes.forEach(s=>{s.active=inView(s.element,s.name==='sword' && innerWidth<=760 ? .8 : s.threshold);state(s);});
    wake();
  }
  function canRun(s) { return s.active && !s.done && !s.hold && !off() && !document.hidden; }
  function wake() {
    if(!raf && scenes.some(canRun)){last=0;raf=requestAnimationFrame(tick);}
  }
  function tick(now) {
    raf=0;
    const delta=last ? Math.min((now-last)/1000,.065) : 0; last=now;
    scenes.forEach(s=>{
      if(!canRun(s)) return;
      s.time=Math.min(s.duration,s.time+delta);s.render(s.time);
      s.element.dataset.motionTime=s.time.toFixed(2);
      if(s.time>=s.duration){s.done=true;s.element.dataset.motionTime=String(s.duration);state(s);}
    });
    if(scenes.some(canRun))raf=requestAnimationFrame(tick);else last=0;
  }
  function requestRefresh(){if(!scrolling)scrolling=requestAnimationFrame(refresh);}
  addEventListener('scroll',requestRefresh,{passive:true});
  addEventListener('resize',requestRefresh,{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && raf){cancelAnimationFrame(raf);raf=0;last=0;}
    document.documentElement.classList.toggle('page-hidden',document.hidden);
    refresh();
  });

  // A visible-time particle travelling on a real SVG path, with a retained stroke.
  function makeTravel(root,d,start,duration,{color='#ff344c',retain=true}={}) {
    const g=el('g',{'aria-hidden':'true'}),line=el('path',{d,class:'rx-trail',stroke:color,'stroke-width':1.05});
    const tail=el('path',{d,class:'rx-trail',stroke:color,'stroke-width':1.8});
    const head=el('circle',{r:2.6,fill:color}),halo=el('circle',{r:8,fill:color,'fill-opacity':.075});
    g.append(line,tail,halo,head);root.append(g);
    const length=line.getTotalLength();line.style.strokeDasharray=`${length} ${length}`;
    return {start,end:start+duration,line,render(t){
      if(t<start){g.style.display='none';return;}
      const q=clamp((t-start)/duration),done=q>=1;g.style.display=done&&!retain?'none':'';
      line.style.strokeDashoffset=String(length*(1-q));line.style.strokeOpacity=done?'.22':'.68';
      const d=length*q,tailLength=Math.min(17,d);
      tail.style.strokeDasharray=`${tailLength} ${length+30}`;tail.style.strokeDashoffset=String(-(d-tailLength));tail.style.display=done?'none':'';
      const p=line.getPointAtLength(d);
      [head,halo].forEach(n=>{n.setAttribute('cx',p.x);n.setAttribute('cy',p.y);n.style.display=done?'none':'';});
    }};
  }
  function makeImpact(root,x,y,start,scale=1) {
    const g=el('g',{'aria-hidden':'true',class:'auto-impact'}),ring=el('circle',{cx:x,cy:y,r:3,fill:'none',stroke:'#ff344c','stroke-width':1});
    const haze=el('circle',{cx:x,cy:y,r:5,fill:'url(#v7pressure)'});
    g.append(haze,ring);
    const sparks=Array.from({length:scale>1?9:5},(_,i)=>{const n=el('path',{class:'rx-spark'});g.append(n);return {n,a:i*2.39996+.3,r:(18+i%4*6)*scale};});
    root.append(g);
    return t=>{
      const a=t-start,q=clamp(a/.85);
      if(a<0||q>=1){g.style.display='none';return;}g.style.display='';
      const f=ease(q),opacity=Math.pow(1-q,1.7);
      ring.setAttribute('r',(4+34*f)*scale);ring.style.opacity=String(opacity*.85);
      haze.setAttribute('r',(18+48*f)*scale);haze.style.opacity=String(opacity*.6);
      sparks.forEach(s=>{const distance=4*scale+f*s.r,tail=(1-q)*7*scale;s.n.setAttribute('d',`M${x+Math.cos(s.a)*distance} ${y+Math.sin(s.a)*distance}l${Math.cos(s.a)*tail} ${Math.sin(s.a)*tail}`);s.n.style.opacity=String(opacity*.8);});
    };
  }

  // HERO: entrance -> collision -> child branches -> disassembly -> calm.
  const atlas=$('#hero-atlas'),stage=$('.atlas-stage',atlas),svg=$('.atlas-svg',atlas),body=$('.sword-body',svg);
  const traces=el('g',{class:'reaction-layer'}),fx=el('g',{class:'reaction-effects'});
  svg.insertBefore(traces,body);svg.append(fx);
  const paths=[],impacts=[],arrivals=new Map();
  paths.push(makeTravel(traces,'M78 278H455',.5,1.75,{color:'#e8ebe9',retain:false}),makeTravel(traces,'M750 278H455',.5,1.75,{retain:false}));
  impacts.push(makeImpact(fx,455,278,2.25,1.5));
  const branches=[
    {d:'M455 278H382',duration:1.08,x:382,y:278,children:[{d:'M382 278 322 338',duration:.74,x:322,y:338,children:[{d:'M322 338H204',duration:.57,x:204,y:338,id:'harness'},{d:'M322 338V438L278 482H220',duration:.7,x:220,y:482}]}]},
    {d:'M455 278H566',duration:1.3,x:566,y:278,children:[{d:'M566 278 619 331',duration:.69,x:619,y:331,children:[{d:'M619 331H674',duration:.44,x:674,y:331,id:'cstx'}]},{d:'M566 278V370L607 411H687',duration:.86,x:687,y:411}]},
    {d:'M455 278V220L521 154',duration:1.49,x:521,y:154,children:[{d:'M521 154H652',duration:.69,x:652,y:154,id:'ioa'},{d:'M521 154V108H577',duration:.65,x:577,y:108}]},
    {d:'M455 278V415L532 492',duration:1.71,x:532,y:492,children:[{d:'M532 492H632',duration:.55,x:632,y:492,id:'gogo'},{d:'M532 492V589H629',duration:.68,x:629,y:589}]}
  ];
  function addBranch(branch,start){
    const path=makeTravel(traces,branch.d,start,branch.duration);paths.push(path);
    impacts.push(makeImpact(fx,branch.x,branch.y,path.end,branch.id?.85:.58));
    if(branch.id)arrivals.set(branch.id,path.end);
    (branch.children||[]).forEach(b=>addBranch(b,path.end+.085));
  }
  branches.forEach(b=>addBranch(b,2.47));
  const scan=el('g',{class:'sword-scan'}),scanBand=el('rect',{x:-60,width:120,height:45,fill:'url(#v7scan)'}),scanLine=el('path',{d:'M-60 0H60',stroke:'#ff344c','stroke-width':1.1});
  scan.append(scanBand,scanLine);body.append(scan);
  const parts={hilt:$('.sword-hilt',svg),left:$('.sheath-left',svg),right:$('.sheath-right',svg),section:$('.sword-section',svg),surface:$('.sword-surface',svg),anatomy:$('.sword-anatomy',svg),core:$('.sword-live-core',svg),measure:$('.sword-wire-measure',svg)};
  // Brief temporal slices and material response, both caused by the collision, never perpetual glitch.
  const swordSilhouette='M-17-193H17L21-34H49L59-10 48-2H22V20H25L21 150 15 175 20 192 13 432 3 502-8 539-23 446-26 194-17 172-26 151-25 20H-22V-2H-57L-64-11-59-20H-21L-17-193Z';
  const echoes=[0,1,2].map(i=>{const g=el('g',{transform:'translate(455 265) rotate(23)'}),p=el('path',{d:swordSilhouette,class:'sword-time-echo',stroke:i===1?'#c1cddc':'#ff344c'});g.append(p);svg.insertBefore(g,body);return p;});
  const reflectiveLeft=el('path',{d:'M-25 20-26 151-17 172-26 194-23 446-8 539',stroke:'#cf979f','stroke-width':1.5,class:'sword-light-response'});
  const reflectiveRight=el('path',{d:'M25 20 21 150 15 175 20 192 13 432 3 502-8 539',stroke:'#e5eaf2','stroke-width':1.15,class:'sword-light-response'});
  $('.sheath-left',svg).append(reflectiveLeft);$('.sheath-right',svg).append(reflectiveRight);
  const guardReflection=el('path',{d:'M-54-18H44M-55-6H46',stroke:'#fac9cf','stroke-width':1.25,class:'sword-light-response'});$('.sword-hilt',svg).append(guardReflection);
  const collarReflection=el('path',{d:'M-24 25H24M-24 32H24M-23 39H23',stroke:'#d55f70','stroke-width':1.2,class:'sword-light-response'});body.append(collarReflection);
  const movingHighlight=el('path',{d:'M24 24 20 150 14 177 19 197 12 428 3 498-8 535',stroke:'#e6edf6','stroke-width':1.9,class:'sword-light-response'});$('.sheath-right',svg).append(movingHighlight);const highlightLength=movingHighlight.getTotalLength();
  function renderSwordMaterial(t){
    echoes.forEach((p,i)=>{const q=clamp((t-2.25-i*.105)/1.22),active=t>=2.25+i*.105&&q<1,remaining=1-ease(q);p.style.opacity=active?String(Math.sin(q*Math.PI)*(.3-i*.055)):'0';p.setAttribute('transform',`translate(${(i-1)*20*remaining} ${(i%2?1:-1)*11*remaining})`);});
    const impact=t>=2.25&&t<4.6?Math.pow(1-clamp((t-2.25)/2.35),2):0;
    reflectiveLeft.style.opacity=String(impact*.75);reflectiveRight.style.opacity=String(impact*.52);guardReflection.style.opacity=String(impact*.9);collarReflection.style.opacity=String(impact*.46);
    const q=clamp((t-2.7)/2.5);movingHighlight.style.strokeDasharray=`34 ${highlightLength+40}`;movingHighlight.style.strokeDashoffset=String(-(highlightLength*q));movingHighlight.style.opacity=t>=2.7&&q<1?String(Math.sin(q*Math.PI)*.65):'0';
  }

  let heroState='';
  const heroScene=register('sword',stage,10.3,t=>{
    paths.forEach(p=>p.render(t));impacts.forEach(f=>f(t));
    renderSwordMaterial(t);
    const open=ease((t-2.25)/1.25)*(1-ease((t-8.1)/1.4));
    atlas.dataset.view=open>.04?'structure':'sealed';atlas.dataset.reaction=t<9.5?'running':'rest';atlas.dataset.rootHit=String(t>=2.25);
    parts.hilt.style.transform=`translateY(${-24*open}px)`;parts.hilt.style.opacity=String(1-.35*open);
    parts.left.style.transform=`translate(${-31*open}px,${12*open}px)`;parts.left.style.opacity=String(1-.38*open);
    parts.right.style.transform=`translate(${32*open}px,${18*open}px)`;parts.right.style.opacity=String(1-.4*open);
    parts.section.style.transform=`translateX(${14*open}px)`;parts.section.style.opacity=String(.62+.38*open);
    parts.surface.style.opacity=String(1-.47*open);parts.anatomy.style.opacity=String(.13+.87*open);parts.core.style.opacity=String(.78*open);parts.measure.style.opacity=String(.4*open);
    const q=clamp((t-2.55)/1.65),y=-198+740*q;scan.style.opacity=String(Math.sin(Math.PI*q)*.85);scanLine.setAttribute('transform',`translate(0 ${y})`);scanBand.setAttribute('y',y-45);
    const glow=t>=2.25&&t<4.3?Math.sin(clamp((t-2.25)/2.05)*Math.PI)*.72:0;$('.hero-atmosphere').style.opacity=String(glow);
    $$('.atlas-node',atlas).forEach(node=>{
      const at=arrivals.get(node.dataset.project)||Infinity,arrived=t>=at;
      node.dataset.arrived=String(arrived);node.dataset.energized=String(arrived);node.dataset.impact=String(arrived&&t<at+.65);
      $(`#atlas-path-${node.dataset.project}`)?.classList.toggle('visited',arrived);
    });
    const st=(rcCopy()&&rcCopy().atlasStates)||['藏锋','连锁','见脉','归鞘'];
    const label=t<2.25?st[0]:t<5.8?st[1]:t<8.1?st[2]:st[3];
    if(heroState!==label){heroState=label;$('#atlas-auto-state').textContent=label;}
  },{threshold:.45});

  // Title entrance has its own visibility clock (the sword is lower on mobile).
  let glyphs=[];
  function splitHeroGlyphs(){
    glyphs=[];
    $$('.hero h1 .line').forEach(line=>{
      const existing=$$('.hero-title-glyph',line);
      if(existing.length){glyphs.push(...existing);return;}
      const text=line.textContent;line.textContent='';
      for(const ch of text){const mask=document.createElement('span');mask.className='hero-title-mask'+('，。'.includes(ch)?' punct':'');const glyph=document.createElement('span');glyph.className='hero-title-glyph';glyph.textContent=ch===' '?' ':ch;mask.append(glyph);line.append(mask);glyphs.push(glyph);}
    });
  }
  splitHeroGlyphs();
  const titleScene=register('title',$('.hero-copy'),1.9,t=>{
    glyphs.forEach((glyph,i)=>{const q=ease((t-.08-i*.06)/.85);glyph.style.transform=`translateY(${(1-q)*105}%)`;glyph.style.opacity=String(q);});
  },{threshold:.25});

  // V10 spatial grammar: layered system planes, not a decorative random network.
  // All projection is deterministic SVG math; no WebGL, downloads or third-party runtime.
  const plotD=(points,closed=false)=>points.length ? 'M'+points.map(p=>p.map(v=>Number(v).toFixed(2)).join(' ')).join('L')+(closed?'Z':'') : '';
  const pathProgress=(points,q)=>{
    const ds=[0]; for(let i=1;i<points.length;i++)ds.push(ds.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
    const distance=clamp(q)*ds.at(-1),out=[points[0]];let pos=points[0];
    for(let i=1;i<points.length;i++){
      if(distance>=ds[i]){out.push(points[i]);pos=points[i];}
      else {const f=(distance-ds[i-1])/(ds[i]-ds[i-1]||1);pos=[points[i-1][0]+(points[i][0]-points[i-1][0])*clamp(f),points[i-1][1]+(points[i][1]-points[i-1][1])*clamp(f)];out.push(pos);break;}
    }
    return {d:plotD(out),pos,stops:ds.map(x=>x/(ds.at(-1)||1))};
  };
  function passiveStep(diagram,index){
    diagram.dataset.step=String(index);$('.meridian-controls',diagram).style.setProperty('--active-step',index);
    $$('.meridian-step',diagram).forEach((label,i)=>label.classList.toggle('current',i===index));
  }
  const footprint=[[-172,-70],[151,-70],[172,-49],[172,70],[-151,70],[-172,49]];
  const rootRoute=[[-129,28],[-76,28],[-76,-27],[-17,-27],[-17,0],[53,0],[53,28],[129,28]];
  function newSpatial(diagram){
    const root=$('svg',diagram);root.replaceChildren();root.setAttribute('viewBox','0 0 520 334');
    const ticks=el('g',{class:'spatial-faint'});ticks.append(el('path',{d:'M18 24H43M18 24V42M478 24H503V42M18 290V308H43M478 308H503V290'}));root.append(ticks);
    const caption=el('text',{x:20,y:326,class:'spatial-caption'});caption.textContent='CONCEPT / '+(diagram.dataset.mode==='internal'?'STRUCTURE':'EVIDENCE');root.append(caption);
    return root;
  }
  function planeNodes(root,count){return Array.from({length:count},()=>{const n=el('circle',{r:3.1,class:'spatial-node'});root.append(n);return n;});}
  function materialPlane(root,i,route){
    const g=el('g',{'data-spatial-layer':i}),face=el('path',{class:'spatial-plane'}),grid=el('path',{class:'spatial-grid'}),network=el('path',{class:'spatial-route'}),reflection=el('path',{class:'spatial-reflection'}),red=el('path',{class:'spatial-red'});
    g.append(face,grid,network,reflection,red);
    const nodes=planeNodes(g,route.length),halo=el('circle',{r:9,fill:'#ff344c','fill-opacity':'.07'}),head=el('circle',{r:2.9,fill:'#ff344c'});g.append(halo,head);root.append(g);
    return {g,face,grid,network,reflection,red,nodes,halo,head,route};
  }
  const internal=$('.meridian[data-mode="internal"]'),innerSVG=newSpatial(internal);
  const wireGroup=el('g');innerSVG.append(wireGroup);
  const pillarPairs=[[-129,28],[129,28]],pillars=pillarPairs.map(()=>{const p=el('path',{class:'spatial-wire'});wireGroup.append(p);return p;});
  const planes=[0,1,2].map(i=>materialPlane(innerSVG,i,i===1?[...rootRoute].reverse():rootRoute));
  const labels=planes.map((_,i)=>{const g=el('g'),line=el('path',{class:'spatial-wire'}),text=el('text',{class:'spatial-label',x:20});text.textContent=((rcCopy()&&rcCopy().internalPlaneLabels)||['01 / 原理','02 / 抽象','03 / 架构'])[i];g.append(line,text);innerSVG.append(g);return {g,line,text};});
  const jumpGroup=el('g');innerSVG.append(jumpGroup);
  const jumps=[0,1].map(()=>{const line=el('path',{class:'spatial-red'}),halo=el('circle',{r:8,fill:'#ff344c','fill-opacity':'.08'}),head=el('circle',{r:2.6,fill:'#ff344c'});jumpGroup.append(line,halo,head);return {line,halo,head};});
  register('inner',internal,10,t=>{
    const tilt=ease((t-.2)/1.2),opening=ease((t-.65)/1.5),closing=ease((t-8.35)/1.35),gap=opening*(55-20*closing);
    const project=(p,layer)=>[260+p[0]*(1-.08*tilt)+p[1]*.59*tilt,177+31*tilt+p[0]*.14*tilt+p[1]*(1-1.49*tilt)-layer*gap];
    internal.dataset.depth=gap.toFixed(2);
    const current=clamp(Math.floor((t-2.2)/2.03),0,2);passiveStep(internal,current);
    const ic=rcCopy();$('.scene-caption',internal).textContent=t<2.2?(ic?ic.internalCaptionStart:'展卷'):t<8.2?((ic?ic.internalCaptionSteps:['由原理出发','明抽象与边界','架系统之骨'])[current]):(ic?ic.internalCaptionEnd:'百脉归一');
    pillars.forEach((line,i)=>line.setAttribute('d',plotD([project(pillarPairs[i],0),project(pillarPairs[i],2)])));
    planes.forEach((p,i)=>{
      const map=xy=>project(xy,i),route=p.route.map(map),start=2.2+i*2.03,q=clamp((t-start)/1.35),run=t>=start&&q<1;
      p.face.setAttribute('d',plotD(footprint.map(map),true));p.face.style.fillOpacity=String(.47+.21*opening);
      const gridLines=[];[-100,-30,40,110].forEach(x=>gridLines.push(plotD([map([x,-59]),map([x,57])])));[-39,3,43].forEach(y=>gridLines.push(plotD([map([-154,y]),map([155,y])])));p.grid.setAttribute('d',gridLines.join(''));
      p.network.setAttribute('d',plotD(route)+plotD([map([-112,-42]),map([-112,-9]),map([-77,-9])])+plotD([map([88,-40]),map([139,-40]),map([139,-5])]));
      const progress=pathProgress(route,q);p.red.setAttribute('d',progress.d);p.red.style.opacity=t<start?'0':i===current?'.96':'.38';
      p.nodes.forEach((node,j)=>{const at=route[j];node.setAttribute('cx',at[0]);node.setAttribute('cy',at[1]);node.classList.toggle('lit',t>=start&&q+1e-6>=progress.stops[j]);node.style.opacity=String(.6+.4*opening);});
      [p.halo,p.head].forEach(n=>{n.setAttribute('cx',progress.pos[0]);n.setAttribute('cy',progress.pos[1]);n.style.opacity=run?'1':'0';});
      p.reflection.setAttribute('d',plotD([map(footprint[3]),map(footprint[4]),map(footprint[5])]));p.reflection.style.opacity=run?String(.14+Math.sin(q*Math.PI)*.4):'0';
      const pin=map([-174,-62]),labelY=pin[1]+4;labels[i].text.setAttribute('y',labelY);labels[i].text.style.opacity=String(.3+.7*opening);labels[i].line.setAttribute('d',plotD([[87,labelY-4],[pin[0]-7,pin[1]]]));labels[i].line.style.opacity=String(opening);
    });
    jumps.forEach((jump,i)=>{
      const start=2.2+i*2.03+1.35,q=clamp((t-start)/.53),point=i===0?[129,28]:[-129,28],coords=[project(point,i),project(point,i+1)],progress=pathProgress(coords,q);
      jump.line.setAttribute('d',progress.d);jump.line.style.opacity=t<start?'0':q===1?'.32':'.85';[jump.head,jump.halo].forEach(n=>{n.setAttribute('cx',progress.pos[0]);n.setAttribute('cy',progress.pos[1]);n.style.opacity=t>=start&&q<1?'1':'0';});
    });
  },{threshold:.58});

  // Outer practice uses the same planes; a single selected route leaves evidence, not fake telemetry.
  const external=$('.meridian[data-mode="external"]'),outerSVG=newSpatial(external);
  const outerGhosts=[0,1].map(()=>{const p=el('path',{class:'spatial-grid'});outerSVG.append(p);return p;});
  const outerPlane=materialPlane(outerSVG,2,rootRoute),discard=el('path',{class:'spatial-route','stroke-dasharray':'3 5'}),discardNode=el('circle',{r:3,class:'spatial-node'});
  outerPlane.g.insertBefore(discard,outerPlane.red);outerPlane.g.insertBefore(discardNode,outerPlane.red);
  const evidenceSlots=[0,2,6,7],evidenceLabels=evidenceSlots.map((_,i)=>{const n=el('text',{class:'spatial-label','text-anchor':'middle'});n.textContent=((rcCopy()&&rcCopy().externalSteps)||['问题','假设','验证','证据'])[i];outerSVG.append(n);return n;});
  const evidenceRings=evidenceSlots.map(()=>{const n=el('circle',{r:5,fill:'none',stroke:'#ff344c','stroke-width':'.8'});outerSVG.append(n);return n;});
  register('outer',external,8.4,t=>{
    const tilt=ease((t-.2)/1.15),depth=22*ease((t-.5)/1.35);
    const map=(p,z=2)=>[260+p[0]*(1-.08*tilt)+p[1]*.59*tilt,177+45*tilt+p[0]*.14*tilt+p[1]*(1-1.49*tilt)-z*depth];
    external.dataset.depth=depth.toFixed(2);
    outerGhosts.forEach((p,i)=>p.setAttribute('d',plotD(footprint.map(x=>map(x,i)),true)));
    const route=rootRoute.map(p=>map(p)),start=1.9,q=clamp((t-start)/4.65),progress=pathProgress(route,q),run=t>=start&&q<1;
    outerPlane.face.setAttribute('d',plotD(footprint.map(p=>map(p)),true));outerPlane.network.setAttribute('d',plotD(route));
    outerPlane.grid.setAttribute('d',[-100,-30,40,110].map(x=>plotD([map([x,-59]),map([x,57])])).join('')+[-39,3,43].map(y=>plotD([map([-154,y]),map([155,y])])).join(''));
    outerPlane.red.setAttribute('d',progress.d);outerPlane.red.style.opacity=t<start?'0':'.9';
    const alt=[rootRoute[2],[-105,-51],[-135,-51]],altEnd=map(alt.at(-1));discard.setAttribute('d',plotD(alt.map(x=>map(x))));discard.style.strokeOpacity=q>.33?'.13':'.38';discardNode.setAttribute('cx',altEnd[0]);discardNode.setAttribute('cy',altEnd[1]);discardNode.style.opacity=q>.33?'.18':'.55';
    outerPlane.nodes.forEach((n,j)=>{const p=route[j];n.setAttribute('cx',p[0]);n.setAttribute('cy',p[1]);n.classList.toggle('lit',t>=start&&q+1e-6>=progress.stops[j]);n.style.opacity=evidenceSlots.includes(j)?'1':'.55';});
    [outerPlane.head,outerPlane.halo].forEach(n=>{n.setAttribute('cx',progress.pos[0]);n.setAttribute('cy',progress.pos[1]);n.style.opacity=run?'1':'0';});
    let active=0;
    evidenceSlots.forEach((j,i)=>{
      const point=route[j],at=start+progress.stops[j]*4.65,elapsed=t-at;
      if(t>=at)active=i;
      const label=evidenceLabels[i];label.setAttribute('x',point[0]+[-24,8,-10,15][i]);label.setAttribute('y',point[1]+[31,-27,35,26][i]);label.style.fill=t>=at?'#c9bbc1':'#7b8a9f';
      const ring=evidenceRings[i];ring.setAttribute('cx',point[0]);ring.setAttribute('cy',point[1]);ring.setAttribute('r',5+20*ease(elapsed/.85));ring.style.opacity=elapsed>=0&&elapsed<.85?String((1-elapsed/.85)*.65):'0';
    });
    const ec=rcCopy();passiveStep(external,active);$('.scene-caption',external).textContent=t<start?(ec?ec.externalCaptionStart:'审其境'):t<6.6?((ec?ec.externalCaptionSteps:['从问题出发','立可验的假设','以实证校准','留下证据'])[active]):(ec?ec.externalCaptionEnd:'以实证归来');
    outerPlane.reflection.setAttribute('d',plotD([map(footprint[3]),map(footprint[4]),map(footprint[5])]));outerPlane.reflection.style.opacity=run?String(.09+.25*Math.sin(q*Math.PI)):'0';
  },{threshold:.58});

  // ARSENAL: passive index, auto-scanned once. Text remains available without waiting.
  const grid=$('.arsenal-projects'),cards=$$('.arsenal-project'),browser=$('#arsenal-browser');
  const frame=document.createElement('div');frame.className='arsenal-selection-frame';frame.setAttribute('aria-hidden','true');grid.append(frame);
  let boxes=[],selectedId='';
  function measure(){boxes=cards.map(card=>({x:card.offsetLeft,y:card.offsetTop,w:card.offsetWidth,h:card.offsetHeight}));}
  measure();
  const glyphPaths=cards.map(card=>$$('path,circle',$('.project-glyph',card)).map(path=>({path,length:path.getTotalLength()})));
  let selectedIndex=-1;
  function select(index,force=false){
    const p=catalog[index];if(!p||(!force&&selectedId===p.id))return;selectedId=p.id;selectedIndex=index;
    const pc=rcI18n?rcI18n.getProjectCopy(p):p;const tc=rcCopy();
    cards.forEach((c,i)=>c.classList.toggle('selected',i===index));
    $('#project-kind').textContent=p.kind;$('#project-title').textContent=pc.name;$('#project-description').textContent=pc.description;
    $('#project-source').href=p.url;$('#project-source').setAttribute('aria-label',tc?tc.projectSourceAria(pc.name):`查看 ${pc.name} 的开源实现（在新标签页打开）`);
    $('#arsenal-counter').textContent=String(index+1).padStart(2,'0')+' / '+String(catalog.length).padStart(2,'0');
  }
  const dwell=2.15;
  const arsenalScene=register('arsenal',browser,.4+dwell*catalog.length,t=>{
    const index=clamp(Math.floor((t-.4)/dwell),0,catalog.length-1),local=clamp(t-.4-index*dwell,0,dwell);
    select(index);
    const target=boxes[index],from=boxes[Math.max(0,index-1)],q=ease(local/.6);
    if(target&&from){frame.style.width=(from.w+(target.w-from.w)*q)+'px';frame.style.height=(from.h+(target.h-from.h)*q)+'px';frame.style.transform=`translate(${from.x+(target.x-from.x)*q}px,${from.y+(target.y-from.y)*q}px)`;frame.style.opacity=t>=.2?'1':'0';}
    glyphPaths.forEach((paths,i)=>paths.forEach(({path,length},j)=>{
      const progress=i===index?ease((local-j*.045)/.7):1;path.style.strokeDasharray=`${length} ${length}`;path.style.strokeDashoffset=String(length*(1-progress));
    }));
    $('#arsenal-detail').style.setProperty('--detail-enter',String(.35+.65*ease(local/.45)));
  },{threshold:.5});
  // The source target must not change underneath a pointer or keyboard focus.
  const source=$('#project-source');let hovering=false,focusing=false;
  const hold=()=>{arsenalScene.hold=hovering||focusing;state(arsenalScene);wake();};
  source.addEventListener('pointerenter',()=>{hovering=true;hold();});source.addEventListener('pointerleave',()=>{hovering=false;hold();});
  source.addEventListener('focus',()=>{focusing=true;hold();});source.addEventListener('blur',()=>{focusing=false;hold();});
  addEventListener('resize',()=>{measure();arsenalScene.render(off()?arsenalScene.duration:arsenalScene.time);},{passive:true});

  // Three professions, one visual grammar. Purely conceptual illustrations, no real tasks or scans.
  function roleRoot(id){const fig=$(`[data-role-scene="${id}"]`),root=$('svg',fig);root.replaceChildren();root.setAttribute('viewBox','0 0 360 186');root.append(el('path',{class:'role-subtle',d:'M6 19H24M6 19V37M336 19H354V37M6 149V167H24M336 167H354V149M23 150H335','stroke-dasharray':'2 5'}));return {fig,root,caption:$('.role-phase',fig)};}
  function forgeModule(root,x,y,index){
    const g=el('g',{transform:`translate(${x} ${y})`}),top=el('path',{class:'role-shape',d:'M-31-8 7-26 45-8 7 11Z'}),side=el('path',{class:'role-shape',d:'M-31-8V11L7 30V11M7 30 45 11V-8'}),seam=el('path',{class:'role-subtle',d:'M-19-8 7-20 33-8 7 5ZM-19 6 6 19m12-1 17-8'}),etch=el('path',{class:'role-gold',d:'M-31-8 7 11 45-8',opacity:0});
    g.append(top,side,seam,etch);const n=el('text',{x:7,y:-7,'text-anchor':'middle',class:'role-label'});n.textContent=String(index+1).padStart(2,'0');g.append(n);root.append(g);return {g,top,side,etch,x,y};
  }
  const roleRoute='M18 126H43L70 105H111L145 95H208L244 85H299L339 65';
  const forge=roleRoot('engineer');
  forge.root.append(el('path',{class:'role-subtle',d:'M38 122 278 71M73 156 313 106M79 66V146M177 46V130M275 35V117','stroke-dasharray':'2 6'}));
  const modulePositions=[[68,109],[167,99],[266,89]],mods=modulePositions.map((p,i)=>forgeModule(forge.root,p[0],p[1],i));
  const forgeRoute=makeTravel(forge.root,roleRoute,3.0,2.35),forgeRing=makeImpact(forge.root,339,65,5.35,.55);
  register('role-engineer',forge.fig,6.3,t=>{
    mods.forEach((m,i)=>{const q=ease((t-.35-i*.55)/1.1),dx=[-31,0,27][i]*(1-q),dy=[-25,-38,-27][i]*(1-q);m.g.setAttribute('transform',`translate(${m.x+dx} ${m.y+dy})`);m.g.style.opacity=String(.36+.64*q);const at=3.3+i*.67;const flash=t>=at&&t<at+.9?Math.sin(clamp((t-at)/.9)*Math.PI):0;m.etch.style.opacity=String(flash*.75);});
    const ep=(rcCopy()&&rcCopy().roles.engineer.phases)||['校准接口','模块扣合','形成系统'];forgeRoute.render(t);forgeRing(t);forge.caption.textContent=t<2.7?ep[0]:t<5.35?ep[1]:ep[2];
  },{threshold:.55});

  const research=roleRoot('hacker');
  const researchMods=modulePositions.map((p,i)=>forgeModule(research.root,p[0],p[1],i));researchMods.forEach(m=>m.g.style.opacity='.42');
  const alternative=el('path',{class:'role-track',d:'M145 95V52L180 34H307','stroke-dasharray':'3 6'});research.root.append(alternative);
  const evidence=el('path',{class:'slot-outline',d:'M330 55h18v20h-18Z',opacity:.35});research.root.append(evidence);
  const researchRoute=makeTravel(research.root,roleRoute,.7,4.65),proofRing=makeImpact(research.root,339,65,5.35,.65);
  register('role-hacker',research.fig,6.3,t=>{
    researchRoute.render(t);proofRing(t);alternative.style.strokeOpacity=t<2.8?'.4':String(.4-.31*ease((t-2.8)/.85));
    evidence.style.stroke=t>=5.35?'#ff344c':'#a3afc1';evidence.style.opacity=t>=5.35?'.9':'.35';
    researchMods.forEach((m,i)=>{const q=clamp((t-(1.1+i*1.3))/1.0);m.g.style.opacity=String(.42+.16*q);m.etch.style.opacity=String(q>0&&q<1?Math.sin(q*Math.PI)*.55:0);});
    const hp=(rcCopy()&&rcCopy().roles.hacker.phases)||['提出假设','沿途验证','留下证据'];research.caption.textContent=t<2.6?hp[0]:t<5.35?hp[1]:hp[2];
  },{threshold:.55});

  const market=roleRoot('gtm'),marketCore=forgeModule(market.root,69,106,0);
  const targets=[[288,40],[305,99],[271,150]];
  const marketEdges=el('path',{class:'role-subtle',d:'M110 98 173 40H288M110 98H305M110 98 172 150H271'});market.root.append(marketEdges);
  const targetNodes=targets.map(p=>{const circle=el('circle',{cx:p[0],cy:p[1],r:5,fill:'#10151e',stroke:'#8090a8','stroke-width':1});market.root.append(circle);return circle;});
  const outbound=makeTravel(market.root,'M109 98H150L207 40H288',.65,1.8);
  const feedback=makeTravel(market.root,'M288 40C246 16 169 17 149 65L109 98',2.6,1.55);
  const corrected=makeTravel(market.root,'M109 98H182L230 116H280L305 99',4.35,1.65);
  const marketImpacts=[makeImpact(market.root,288,40,2.45,.55),makeImpact(market.root,109,98,4.15,.48),makeImpact(market.root,305,99,6.0,.6)];
  const loopLabel=el('text',{x:191,y:176,class:'role-label','text-anchor':'middle'});loopLabel.textContent=(rcCopy()&&rcCopy().roles.gtm.loopLabel)||'需求 / 表达 / 反馈';market.root.append(loopLabel);
  register('role-gtm',market.fig,7.0,t=>{
    [outbound,feedback,corrected].forEach(p=>p.render(t));marketImpacts.forEach(f=>f(t));
    targetNodes.forEach((n,i)=>{const arrived=t>=[2.45,6.0,Infinity][i];n.setAttribute('fill',arrived?'#ff344c':'#10151e');n.setAttribute('stroke',arrived?'#ff344c':'#8090a8');});
    const feedbackQ=clamp((t-4.15)/.9);marketCore.etch.style.opacity=String(feedbackQ>0&&feedbackQ<1?Math.sin(feedbackQ*Math.PI)*.75:0);
    const gp=(rcCopy()&&rcCopy().roles.gtm.phases)||['走向需求','带回反馈','修正连接'];market.caption.textContent=t<2.45?gp[0]:t<4.35?gp[1]:gp[2];
  },{threshold:.55});

  // V15 / Conversation: two viewpoints meet at a question, exchange, then expand.
  // A finite illustrative scene. No booking, assessment or network exchange is performed.
  const vacancy=$('#open-position'),vacancySVG=$('svg',vacancy);
  vacancySVG.replaceChildren();vacancySVG.setAttribute('viewBox','0 0 520 230');
  const conversationRoot=el('g',{'aria-hidden':'true'});vacancySVG.append(conversationRoot);
  const conversationBeds=[
    'M36 98H198L232 118', 'M484 98H322L288 118',
    'M260 90V48H350', 'M260 146V188H170',
    'M350 48H392L415 71V160L387 188H260'
  ];
  conversationBeds.forEach(d=>conversationRoot.append(el('path',{d,class:'conversation-bed'})));
  conversationRoot.append(el('path',{d:'M160 20H208M312 20H360M160 210H208M312 210H360M260 18V208',class:'conversation-guide'}));
  const diamond=el('path',{d:'M232 118 260 90 288 118 260 146Z',class:'conversation-frame'});
  conversationRoot.append(diamond);
  const nodes=[[36,98],[484,98],[350,48],[170,188]].map(([cx,cy])=>{const n=el('circle',{cx,cy,r:4.5,class:'conversation-node'});conversationRoot.append(n);return n;});
  const label=(text,x,y,anchor='start',cls='conversation-label')=>{const n=el('text',{x,y,'text-anchor':anchor,class:cls});n.textContent=text;conversationRoot.append(n);return n;};
  const cn0=(rcCopy()&&rcCopy().convNodes)||['经历','视角','取舍','推演','问题'];
  const convSvgLabels=[label(cn0[0],36,132),label(cn0[1],484,132,'end'),label(cn0[2],350,35,'end'),label(cn0[3],170,216),label(cn0[4],260,122,'middle','conversation-word')];
  const dialogueTravels=[
    makeTravel(conversationRoot,'M36 98H198L232 118',.35,1.3),
    makeTravel(conversationRoot,'M484 98H322L288 118',.9,1.3,{color:'#d9dcdd'}),
    makeTravel(conversationRoot,'M232 118 260 90 288 118 260 146 232 118',2.25,.9),
    makeTravel(conversationRoot,'M260 90V48H350',3.25,1.15),
    makeTravel(conversationRoot,'M350 48H260V146',4.6,1.0,{color:'#d9dcdd'}),
    makeTravel(conversationRoot,'M260 146V188H170',5.75,1.25),
    makeTravel(conversationRoot,'M350 48H392L415 71V160L387 188H260',6.1,1.4,{color:'#b0bbc9'})
  ];
  const conversationPhase=$('.conversation-phase',vacancy),topicRows=$$('.discussion-item'),nodeTimes=[.35,.9,4.4,7.0];
  let conversationStep=-2;
  register('conversation',vacancy,8.4,t=>{
    dialogueTravels.forEach(p=>p.render(t));
    const q=ease((t-2.2)/.85);diamond.style.strokeOpacity=String(.28+.6*q);diamond.style.stroke=t>=2.2?'#e8485c':'#b1a4aa';
    nodes.forEach((n,i)=>{const active=t>=nodeTimes[i];n.style.stroke=active?(i===1?'#dadfdf':'#df5266'):'#8d99a9';n.style.fill=active?(i===1?'#4b5159':'#602633'):'#0d1117';});
    const next=t<.35?-1:t<3.25?0:t<5.75?1:2;
    if(next!==conversationStep){conversationStep=next;topicRows.forEach((row,i)=>row.classList.toggle('current',i===next));const cp=(rcCopy()&&rcCopy().convPhases)||['从经历开始','交换视角','看见取舍','一起推演'];conversationPhase.textContent=next<0?cp[0]:next===0?cp[1]:next===1?cp[2]:cp[3];}
  },{threshold:.6});

  // The main meridian follows reading position. It never owns scroll or waits for a timeline.
  // Its x coordinates are confined to gutters/section boundaries so it never crosses body text.
  const spine=$('#page-meridian'),threadBase=el('path',{class:'thread-bed'}),threadTrail=el('path',{class:'thread-trail'}),tapGroup=el('g'),branchGroup=el('g'),threadAura=el('circle',{r:8,class:'thread-aura'}),threadTip=el('circle',{r:2.15,class:'thread-marker'});
  spine.append(threadBase,branchGroup,threadTrail,tapGroup,threadAura,threadTip);
  let threadPoints=[],threadTaps=[],threadMeasures=[],threadMaximum=0,threadReady=false,threadStart=0,threadLastY=-1,threadRAF=0;
  const pageRect=node=>{const r=node.getBoundingClientRect();return {x:r.left,y:r.top+scrollY,w:r.width,h:r.height};};
  function measureThread(){
    const h=Math.ceil(Math.max(innerHeight,$('#main').getBoundingClientRect().bottom+scrollY)),w=document.documentElement.clientWidth,hero=$('.hero'),heroR=pageRect(hero),section=pageRect($('#world'));
    // The active meridian lives left of the text; desktop's two practice lanes still fit in the gutter.
    const gutter=parseFloat(getComputedStyle($('.wrap')).paddingLeft)||25;
    const left=section.x,rail=Math.max(9,left-(innerWidth<=760?15:27));
    let startPoint=[w*.8,heroR.y+heroR.h-100];
    const matrix=svg.getScreenCTM();if(matrix){const pt=new DOMPoint(629,589).matrixTransform(matrix);startPoint=[pt.x,pt.y+scrollY];}
    const heroBottom=heroR.y+heroR.h-1,seal=pageRect($('.atlas-seal')),cap=pageRect($('.atlas-caption'));
    const corridor=Math.max(startPoint[1]+12,Math.min(heroBottom-45,(seal.y+seal.h+cap.y)/2)),rightRail=w-Math.max(10,(w-Math.min(w,1440))/2+13);
    threadPoints=[startPoint,[startPoint[0],corridor],[rightRail-16,corridor],[rightRail,corridor+16],[rightRail,heroBottom-17],[rightRail-17,heroBottom],[rail+19,heroBottom],[rail,heroBottom+19]];
    threadTaps=[];threadMeasures=[];tapGroup.replaceChildren();branchGroup.replaceChildren();
    const selectors=['#world','#practice','#arsenal','#roles','#pact','#apply'];
    selectors.forEach(sel=>{
      const node=$(sel),r=pageRect(node),eyebrow=$('.eyebrow',node),ey=pageRect(eyebrow),y=ey.y+ey.h/2;
      threadPoints.push([rail,y]);
      const tick=el('path',{d:`M${rail} ${y}H${r.x-6}`,class:'thread-branch'}),pin=el('circle',{cx:rail,cy:y,r:3.5,class:'thread-tap'});branchGroup.append(tick);tapGroup.append(pin);threadTaps.push({y,pin});
      if(sel==='#practice' && innerWidth>760){
        const end=r.y+r.h-38,dx=Math.min(9,rail-5),path=el('path',{class:'thread-branch',d:`M${rail} ${y+20}l${-dx} 16V${end-16}l${dx} 16M${rail} ${y+20}l${dx} 16V${end-16}l${-dx} 16`});branchGroup.append(path);
      }
    });
    const vac=pageRect(vacancySVG),slotY=vac.y+vac.h*98/230,slotX=vac.x+vac.w*36/520;
    threadPoints.push([rail,slotY-18],[rail+18,slotY],[slotX,slotY]);
    threadStart=startPoint[1];
    threadBase.setAttribute('d',plotD(threadPoints));spine.setAttribute('viewBox',`0 0 ${w} ${h}`);spine.style.height=h+'px';
    let distance=0;threadPoints.forEach((p,i)=>{if(i)distance+=Math.hypot(p[0]-threadPoints[i-1][0],p[1]-threadPoints[i-1][1]);threadMeasures.push(distance);});
    threadLastY=-1;paintThread(true);
  }
  function paintThread(force=false){
    if(!threadPoints.length || document.hidden)return;
    const ready=heroScene.time>=4.95 || scrollY>$('.hero').offsetHeight*.72 || off();
    threadReady=threadReady||ready;
    const readY=scrollY+innerHeight*.7;threadMaximum=Math.max(threadMaximum,readY);
    let front=off()?Math.max(threadMaximum,threadStart):readY;
    if(!threadReady)front=threadStart-1;
    if(!force&&Math.abs(front-threadLastY)<.4)return;threadLastY=front;
    const end=threadPoints.at(-1)[1],progressY=clamp(front,threadStart,end),historyY=clamp(threadMaximum,threadStart,end);
    function lengthAtY(y){
      let length=0;
      for(let i=1;i<threadPoints.length;i++){
        const a=threadPoints[i-1],b=threadPoints[i],seg=threadMeasures[i]-threadMeasures[i-1];
        if(b[1]<=y){length+=seg;continue;}
        if(a[1]<=y && b[1]>a[1])length+=seg*clamp((y-a[1])/(b[1]-a[1]));
        break;
      }return length/(threadMeasures.at(-1)||1);
    }
    const history=pathProgress(threadPoints,lengthAtY(historyY));threadTrail.setAttribute('d',history.d);threadTrail.style.opacity=threadReady?'1':'0';
    const pos=pathProgress(threadPoints,lengthAtY(progressY)).pos;
    [threadTip,threadAura].forEach(n=>{n.setAttribute('cx',pos[0]);n.setAttribute('cy',pos[1]);n.style.opacity=threadReady&&front>=threadStart&&front<=end&&!off()?'1':'0';});
    threadTaps.forEach(t=>t.pin.classList.toggle('reached',threadReady&&historyY>=t.y));
    spine.dataset.readingY=String(Math.round(progressY));
  }
  // Recompute only on layout changes, not on every animation frame or every scroll event.
  function requestThreadMeasure(){if(!threadRAF)threadRAF=requestAnimationFrame(()=>{threadRAF=0;measureThread();});}
  addEventListener('resize',requestThreadMeasure,{passive:true});
  if('ResizeObserver' in window){const ro=new ResizeObserver(requestThreadMeasure);ro.observe($('#main'));}
  if(document.fonts?.ready)document.fonts.ready.then(requestThreadMeasure);
  measureThread();
  // Wake the spine once the first reaction has reached its outgoing branch.
  const originalHeroRender=heroScene.render;
  heroScene.render=t=>{originalHeroRender(t);if(t>=4.95&&!threadReady)paintThread(true);};

  // One small, accessible global motion preference, rather than per-section controls.
  const motionButton=$('#motion-toggle');
  function syncMotion(){
    const isOff=off();document.documentElement.classList.toggle('motion-off',isOff);
    const mc=rcCopy(),mt=(mc&&mc.motionText)||['已减少动态','开启动效','暂停动效'],ma=(mc&&mc.motionAria)||['已遵循系统的减少动态效果设置','恢复滚动章节动效','暂停全部动效'];
    motionButton.textContent=reduced.matches?mt[0]:isOff?mt[1]:mt[2];motionButton.disabled=reduced.matches;
    motionButton.setAttribute('aria-pressed',String(isOff));motionButton.setAttribute('aria-label',reduced.matches?ma[0]:isOff?ma[1]:ma[2]);
    if(isOff){if(raf)cancelAnimationFrame(raf);raf=0;last=0;scenes.forEach(s=>{if(reduced.matches || s.time===0)s.finish();state(s);});$$('.reveal.waiting').forEach(n=>n.classList.remove('waiting'));}
    else scenes.forEach(s=>s.render(s.time));
    refresh();
  }
  motionButton.addEventListener('click',()=>{enabled=!enabled;syncMotion();});
  if(reduced.addEventListener)reduced.addEventListener('change',syncMotion);else reduced.addListener(syncMotion);
  addEventListener('beforeprint',()=>{document.documentElement.classList.add('printing');scenes.forEach(s=>s.finish());});
  addEventListener('afterprint',()=>{document.documentElement.classList.remove('printing');scenes.forEach(s=>s.render(off()?s.duration:s.time));refresh();});
  const navLinks=$$('.main-nav a');
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)navLinks.forEach(link=>{if(link.hash==='#'+entry.target.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});});},{rootMargin:'-15% 0px -60% 0px',threshold:0});
    navLinks.forEach(link=>{const target=$(link.hash);if(target)observer.observe(target);});
    const sceneObserver=new IntersectionObserver(requestRefresh,{threshold:[0,.1,.25,.4,.5,.65,.85,1]});scenes.forEach(s=>sceneObserver.observe(s.element));
  }
  if(document.fonts?.ready)document.fonts.ready.then(()=>{measure();arsenalScene.render(off()?arsenalScene.duration:arsenalScene.time);refresh();dispatchEvent(new Event('resize'));});
  syncMotion();
  if(rcI18n){
    rcI18n.onChange((_,tc)=>{
      splitHeroGlyphs();
      titleScene.render(off()?titleScene.duration:Math.max(titleScene.time,titleScene.duration));
      heroState='';
      labels.forEach((l,i)=>{if(tc.internalPlaneLabels[i])l.text.textContent=tc.internalPlaneLabels[i];});
      evidenceLabels.forEach((l,i)=>{if(tc.externalSteps[i])l.textContent=tc.externalSteps[i];});
      loopLabel.textContent=tc.roles.gtm.loopLabel;
      convSvgLabels.forEach((l,i)=>{if(tc.convNodes[i])l.textContent=tc.convNodes[i];});
      conversationStep=-2;
      if(selectedIndex>=0)select(selectedIndex,true);
      measure();
      scenes.forEach(s=>s.render(off()?s.duration:s.time));
      syncMotion();
      requestThreadMeasure();
    });
  }
  window.ChainReactorsMotion = Object.freeze({version:'15', snapshot:()=>scenes.map(s=>({name:s.name,time:s.time,duration:s.duration,state:s.element.dataset.motionState}))});
})();
