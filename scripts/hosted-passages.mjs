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
  }else patch('</head>','<script src="../passage-runtime.js?v=1"></script></head>');
  if(id==='dream-atlas'){
    patch('$e=Si[xt].build(Cu,cs,Ca),$e.solids', '$e=Si[xt].build(Cu,cs,Ca),$e.passage=window.fePassage.crossing(xt,()=>{ci();window.fePassage.leave(xt)}),$e.passage&&window.fePassage.build(Cu,cs,xt,$e.height),$e.solids');
    // Late GPU frame budgets can request a resize even if DPR and viewport
    // remain identical. Keep the existing render-target buffers in that case.
    const legacyRatio='Math.min(devicePixelRatio||1,Ca.ratio)';
    const ratio='$e?.pixelRatio?.(r,e,devicePixelRatio||1,ds,'+legacyRatio+')??'+legacyRatio;
    patch('let r=innerWidth,e=innerHeight;if(Ft.setPixelRatio('+ratio+'),Ft.setSize(r,e,!1),',
      'let r=innerWidth,e=innerHeight,next='+ratio+';if(Ft.getPixelRatio()===next&&Ft.domElement.width===Math.floor(r*next)&&Ft.domElement.height===Math.floor(e*next)&&St.aspect===r/e)return;if(Ft.setPixelRatio(next),Ft.setSize(r,e,!1),');
    patch('let n=$e.spawn;', 'let n=window.fePassage.arrival(xt)??$e.spawn;');
    patch('we("continue").hidden=!Lg(),Ig.has("dev")', 'we("continue").hidden=!Lg(),window.fePassage.arrival(Bl)&&pf(!1,Bl),Ig.has("dev")');
    patch('Nn&&!we("stations").open&&Ie.move($e,a,t),',
      'Nn&&!we("stations").open&&Ie.move($e,a,t),$e.passage?.(Ie.x,Ie.z,Nn&&!Ie.seated&&Ie.mode==="walk"&&!we("stations").open&&Math.abs(Ie.y-$e.height(Ie.x,Ie.z))<.35),');
  }else if(id==='last-summer'){
    patch('function kM(){','function kM(){const feMotion=window.fePassage.motion(),feCross=window.fePassage.crossing("last-summer");');
    patch('s.setPixelRatio(j),s.setSize(M,B,!1)', 's.setPixelRatio(window.fePassage.density(M,B,window.devicePixelRatio||1,_.quality,j,feMotion.active)),s.setSize(M,B,!1)');
    patch('st(0,!0),mp||ie("explore").focus', `st(0,!0),(()=>{
      const spot=window.fePassage.arrival("last-summer",wbsEmbedded?parent.location.search:location.search);
      if(spot){const yy=Nt(spot.x,spot.z)+1.65;mt(spot.x,yy,spot.z,[spot.x-6,yy,spot.z],e.aspect<1?64:53);ae("潮汐栈道");}
    })(),mp||ie("explore").focus`);
    patch('a.reflectEnvironment(e),s.render(t,e)', 'a.reflectEnvironment(e),feMotion.update(e,Lt),feCross(e.position.x,e.position.z,_.entered&&_.mode==="explore"&&Math.abs(e.position.y-Nt(e.position.x,e.position.z)-1.65)<.42),s.render(t,e)');
    patch('Ot(0);\nwbsStart();', 'Ot(0);\nwindow.fePassage.build(Zu,t,"last-summer",Nt);\nwbsStart();\nif(!wbsEmbedded&&window.fePassage.arrival("last-summer"))D();');
  }else if(id==='two-seventeen'){
    patch('function L1(){','function L1(){const feMotion=window.fePassage.motion(),feCross=window.fePassage.crossing("two-seventeen");');
    patch('t.setPixelRatio(Math.min(K,Math.sqrt(He/(innerWidth*innerHeight))))', 't.setPixelRatio(window.fePassage.density(innerWidth,innerHeight,window.devicePixelRatio||1,X.quality,Math.min(K,Math.sqrt(He/(innerWidth*innerHeight))),feMotion.active))');
    patch('v.clear();let J=Qm', 'v.clear();window.fePassage.build(zl,n,"two-seventeen",()=>.1);let J=Qm');
    patch('  $e(false);\n  window.addEventListener(\'message\', wbsOnParentMessage);', `  const feArrived=window.fePassage.arrival("two-seventeen",parent.location.search);
  if(feArrived){wbsSetCamera({position:[feArrived.x,1.72,feArrived.z],rotation:[feArrived.yaw,0,0]});document.body.dataset.feArrival="river-footbridge";}
  $e(false);
  window.addEventListener('message', wbsOnParentMessage);`);
    patch('function ds(K){', `if(!wbsEmbedded){
  const feArrived=window.fePassage.arrival("two-seventeen");
  if(feArrived){Rt();wbsSetCamera({position:[feArrived.x,1.72,feArrived.z],rotation:[feArrived.yaw,0,0]});document.body.dataset.feArrival="river-footbridge";}
}
function ds(K){`);
    patch('t.info.reset(),t.render(n,i)', 'feMotion.update(i,F),feCross(i.position.x,i.position.z,Fe==="explore"&&!Qe&&i.position.y<2.25),t.info.reset(),t.render(n,i)');
  }
  return html;
}
