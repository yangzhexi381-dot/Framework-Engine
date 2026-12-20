import {readFileSync} from 'node:fs';

// The summer export has an inline-only CSP. Keep that policy intact.
export function cinemaPage(id,html){
  const atlas=id==='dream-atlas',summer=id==='last-summer';
  function hook(from,to){
    if(html.split(from).length!==2)throw Error('Cinema hook changed: '+id+' '+from);
    html=html.replace(from,()=>to);
  }
  const script=summer?'<script>'+readFileSync(new URL('../site/cinema.js',import.meta.url),'utf8')+'</script>':
    '<script src="../../../cinema.js?v=2"></script>';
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
  const low=atlas?'ds==="low"':summer?'_.quality==="low"':'X.quality==="low"';
  const size='feCinema.ratio('+renderer+','+dims+','+base+','+low+')';
  hook(start+base+end,start+size+end);
  if(atlas){
    html=html.replace(/(\b(?:floors|railcraft|night-sky|night-haven|valley|last-day)\.js\?v=[\w-]+)/g,"$1&light=2");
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
