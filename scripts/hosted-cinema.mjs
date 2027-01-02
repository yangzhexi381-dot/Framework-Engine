import {readFileSync} from 'node:fs';

// The summer export has an inline-only CSP. Keep that policy intact.
export function cinemaPage(id,html){
  const atlas=id==='dream-atlas',summer=id==='last-summer';
  function hook(from,to){
    if(html.split(from).length!==2)throw Error('Cinema hook changed: '+id+' '+from);
    html=html.replace(from,()=>to);
  }
  // Remove the audio paths from hosted bundles, including direct legacy links.
  function omit(start,end,replacement=''){
    const a=html.indexOf(start),b=html.indexOf(end,a);
    if(a<0||b<=a)throw Error('Missing audio boundary in '+id);
    hook(html.slice(a,b),replacement);
  }
  if(atlas){
    hook('<label><input type="checkbox" id="mute">环境音</label>','');
    hook('Dg(),ci(),','ci(),');
    omit('function Dg(){if(!(li||!window.AudioContext)', 'let feLanding;function Ug(){');
    omit(',zl&&zl.gain.setTargetAtTime(', '}let n=Ie.seated');
    hook('we("mute").onchange=Dg,','');
  }else if(id==='two-seventeen'){
    hook('<button class="btn" id="audio" aria-pressed="false">Sound off</button>','');
    omit('function P1(){let s,e,t,n,i,r=0,o=!1;', 'function L1(){','function P1(){return{update(){}}}');
    omit('Ke("audio").onclick=', 'Ke("hideUI").onclick=');
  }
  const script=summer?'<script>'+readFileSync(new URL('../site/cinema.js',import.meta.url),'utf8')+'</script>':
    '<script src="../../../cinema.js?v=5"></script>';
  const dictionary=atlas?'atlas-language':'studio-language';
  const language=['language','studio/'+dictionary].map(name=>summer?
    '<script>'+readFileSync(new URL('../site/'+name+'.js',import.meta.url),'utf8')+'</script>':
    '<script defer src="../../../'+name+'.js"></script>').join('');
  hook('</head>',script+language+'</head>');
  if(summer)html=html.replace('B.textContent===M','B.textContent===feLanguage.translate(M)');
  const renderer=atlas?'Ft':summer?'s':'t';
  const dims=atlas?'r,e':summer?'M,B':'innerWidth,innerHeight';
  const start=renderer+'.setPixelRatio(',end='),'+renderer+'.setSize('+dims+',!1)';
  const a=html.lastIndexOf(start),b=html.indexOf(end,a);
  if(a<0||b<a||b-a>300)throw Error('Unexpected viewport in '+id);
  const base=html.slice(a+start.length,b);
  const low=atlas?'ds==="low"||$e?.resolutionActive?.()===true':summer?'_.quality==="low"':'X.quality==="low"';
  const size='feCinema.ratio('+renderer+','+dims+','+base+','+low+')';
  hook(start+base+end,start+size+end);
  if(atlas){
    html=html.replace(/(\b(?:floors|railcraft|night-sky|night-haven|valley|last-day)\.js\?v=[\w-]+)/g,"$1&light=2");
    // Apply the deployed cache revision after the Atlas module graph is assembled.
    hook('night-city.js?v=quays13"', 'night-city.js?v=quays13&render=20270102"');
    hook('function Fg(){','function Fg(){feCinema.finish(Cu,Ft,cs,xt,Ug);');
    hook('us=new gn(1,1,{depthBuffer:!0})','us=new gn(1,1,feCinema.target(Cu,Ft))');
    hook('if(saved!==null)toggle.checked=saved==="on";','if(saved!==null)toggle.checked=saved==="on";if(feCinema.enabled)toggle.checked=true;');
    hook('toggle.onchange=()=>{','toggle.onchange=()=>{if(!toggle.checked)feCinema.set(false);');
  }else{
    const draw=summer?'s.render(t,e)':'t.render(n,i)';
    const prep=summer?'feCinema.finish(Zu,s,t,"summer")':'feCinema.finish(zl,t,n,"rain")';
    const i=html.lastIndexOf(draw);
    if(i<0)throw Error('Missing draw in '+id);
    html=html.slice(0,i)+'('+prep+','+draw+')'+html.slice(i+draw.length);
  }
  return html;
}
