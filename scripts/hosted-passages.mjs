import { readFileSync } from 'node:fs';

// Hosted-only bridge approaches. Standalone/offline sources remain untouched.
export function hostedPassages(id,html){
  const patch=(a,b)=>{
    if(html.split(a).length!==2)throw Error('Passage hook changed ('+id+'): '+a);
    html=html.replace(a,()=>b);
  };
  if(id==='last-summer'){
    // Honor the offline world's inline-only CSP in the hosted build as well.
    const runtime=readFileSync(new URL('../site/studio/worlds/passage-runtime.js',import.meta.url),'utf8');
    patch('</head>','<script>'+runtime+'</script></head>');
  }else patch('</head>','<script src="../passage-runtime.js?v=4"></script></head>');
  if(id==='dream-atlas'){
    patch('$e=Si[xt].build(Cu,cs,Ca),$e.solids', '$e=Si[xt].build(Cu,cs,Ca),$e.passage=window.fePassage.crossing(xt,()=>{ci();window.fePassage.leave(xt)}),$e.passage&&window.fePassage.build(Cu,cs,xt,$e.height),$e.solids');
    patch('function Ug(){', 'let feLanding;function Ug(){');
    const atlasRatio='$e?.pixelRatio?.(r,e,devicePixelRatio||1,ds,Math.min(devicePixelRatio||1,Ca.ratio))??Math.min(devicePixelRatio||1,Ca.ratio)';
    patch('Ft.setPixelRatio('+atlasRatio+')', 'Ft.setPixelRatio(feLanding.cap('+atlasRatio+',r,e))');
    patch('C_(),br(Bl),R_()', 'C_(),feLanding=window.fePassage.landing(Bl),br(Bl),R_()');
    patch('if(bg=r,En||hi)return;', 'if(bg=r,En||hi)return;feLanding?.frame(r,Ug);');
    patch('i.setPointerCapture(a),o(c)', 'window.fePassage.capture(i,a),o(c)');
    patch('let n=$e.spawn;', 'let n=window.fePassage.arrival(xt)??$e.spawn;');
    patch('we("continue").hidden=!Lg(),Ig.has("dev")', 'we("continue").hidden=!Lg(),window.fePassage.arrival(Bl)&&pf(!1,Bl),Ig.has("dev")');
    patch('function Og(r){', `function feWalkFrame(a,t){
      if(!Nn||En||hn||hi||we("stations").open)return;
      Ie.move($e,a,t);
      return $e.passage?.(Ie.x,Ie.z,!Ie.seated&&Ie.mode==="walk"&&Math.abs(Ie.y-$e.height(Ie.x,Ie.z))<.35);
    }
    function Og(r){`);
    patch('Nn&&!we("stations").open&&Ie.move($e,a,t),','feWalkFrame(a,t),');
    // The existing local-only debug registry can drive exact fixed steps
    // against the same movement/collision function without waiting for SW GPU frames.
    patch('places:()=>({portals:$e.portals',
      'walkPassageSteps:()=>{for(let i=0;i<80;i++)if(feWalkFrame({forward:1,side:0},.05))return true;return false},places:()=>({portals:$e.portals');
  }else if(id==='last-summer'){
    patch('function kM(){','function kM(){const feMotion=window.fePassage.motion(),feCross=window.fePassage.crossing("last-summer"),feLanding=window.fePassage.landing("last-summer", window.parent!==window?parent.location.search:location.search);');
    patch('s.setPixelRatio(j),s.setSize(M,B,!1)', 's.setPixelRatio(feLanding.cap(window.fePassage.density(M,B,window.devicePixelRatio||1,_.quality,j,feMotion.active),M,B)),s.setSize(M,B,!1)');
    patch('st(0,!0),mp||ie("explore").focus', `st(0,!0),(()=>{
      const spot=window.fePassage.arrival("last-summer",wbsEmbedded?parent.location.search:location.search);
      if(spot){const yy=Nt(spot.x,spot.z)+1.65;mt(spot.x,yy,spot.z,[spot.x-6,yy,spot.z],e.aspect<1?64:53);ae("潮汐栈道");}
    })(),mp||ie("explore").focus`);
    patch('a.reflectEnvironment(e),s.render(t,e)', 'a.reflectEnvironment(e),feLanding.frame(performance.now(),Lt),feMotion.update(e,Lt),feCross(e.position.x,e.position.z,_.entered&&_.mode==="explore"&&Math.abs(e.position.y-Nt(e.position.x,e.position.z)-1.65)<.42),s.render(t,e)');
    patch('Q.addEventListener("pointerdown",M=>{d.id===null&&(d.id=M.pointerId,Q.setPointerCapture(M.pointerId),ct(M),M.preventDefault())}),Q.addEventListener("pointermove",M=>{M.pointerId===d.id&&ct(M)});for(let M of["pointerup","pointercancel","lostpointercapture"])Q.addEventListener(M,B=>{B.pointerId===d.id&&Pt()});',
      'window.fePassage.bindStick(Q,d,ct,Pt);');
    patch('Ot(0);\nwbsStart();', 'Ot(0);\nwindow.fePassage.build(Zu,t,"last-summer",Nt);\nwbsStart();\nif(!wbsEmbedded&&window.fePassage.arrival("last-summer"))D();');
  }else if(id==='two-seventeen'){
    patch('function wbsDispose() {','function wbsDispose() {feRemoveControls?.();');
    patch("window.addEventListener('pagehide', () => { wbsDispose(); }, { once: true });",
      "window.addEventListener('pagehide', event => { if(!event.persisted)wbsDispose(); });");
    patch('function L1(){','function L1(){let feRemoveControls;const feMotion=window.fePassage.motion(),feCross=window.fePassage.crossing("two-seventeen"),feLanding=window.fePassage.landing("two-seventeen", window.parent!==window?parent.location.search:location.search);');
    patch('t.setPixelRatio(Math.min(K,Math.sqrt(He/(innerWidth*innerHeight))))', 't.setPixelRatio(feLanding.cap(window.fePassage.density(innerWidth,innerHeight,window.devicePixelRatio||1,X.quality,Math.min(K,Math.sqrt(He/(innerWidth*innerHeight))),feMotion.active),innerWidth,innerHeight))');
    patch('v.clear();let J=Qm', 'v.clear();window.fePassage.build(zl,n,"two-seventeen",()=>.1);let J=Qm');
    patch('@media (pointer:coarse){body.playing', '@media (pointer:coarse),(any-pointer:coarse){body.playing');
    patch('  $e(false);\n  window.addEventListener(\'message\', wbsOnParentMessage);', `  const feArrived=window.fePassage.arrival("two-seventeen",parent.location.search);
  if(feArrived){wbsSetCamera({position:[feArrived.x,1.72,feArrived.z],rotation:[feArrived.yaw,0,0]});document.body.dataset.feArrival="river-footbridge";}
  if(feArrived){
    feRemoveControls=window.fePassage.riverControls(On,(x,y)=>{
      ee.id="river";
      us({pointerId:ee.id,clientX:x,clientY:y});
    },()=>{ee.id=null;H.x=H.y=0;Ke("thumb").style.transform="";},
    (dx,dy)=>{pt-=dx*.00485;ae=_o(ae-dy*.00485*(window.feReverseTouch?-1:1),-1.24,1.15);});
  }
  $e(false);
  window.addEventListener('message', wbsOnParentMessage);`);
    patch('function ds(K){', `if(!wbsEmbedded){
  const feArrived=window.fePassage.arrival("two-seventeen");
  if(feArrived){Rt();wbsSetCamera({position:[feArrived.x,1.72,feArrived.z],rotation:[feArrived.yaw,0,0]});document.body.dataset.feArrival="river-footbridge";}
}
function ds(K){`);
    patch('On.onpointerdown=K=>{ee.id===null&&(ee.id=K.pointerId,On.setPointerCapture(K.pointerId),us(K))},On.onpointermove=us,On.onpointerup=On.onpointercancel=On.onlostpointercapture=K=>{K.pointerId===ee.id&&(ee.id=null,H.x=H.y=0,Ke("thumb").style.transform="")},',
      'window.fePassage.bindStick(On,ee,us,()=>{H.x=H.y=0;Ke("thumb").style.transform=""}),');
    patch('t.info.reset(),t.render(n,i)', 'feLanding.frame(performance.now(),F),feMotion.update(i,F),feCross(i.position.x,i.position.z,Fe==="explore"&&!Qe&&i.position.y<2.25),t.info.reset(),t.render(n,i)');
  }
  return html;
}
