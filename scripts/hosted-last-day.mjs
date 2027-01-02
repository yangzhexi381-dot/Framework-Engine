// Retain the original bicycle, portals, controls and alternate art modes.
export function hostedLastDay(html){
  const start=html.indexOf('function fg(r,e,t='),end=html.indexOf('function mg(r,e)',start);
  if(start<0||end<=start)throw Error('Last Day scene changed');
  let city=html.slice(start,end);
  function hook(a,b){
    if(city.split(a).length!==2)throw Error('Last Day hook changed: '+a);
    city=city.replace(a,()=>b);
  }
  hook('let n={minX:-35','const day=feFilm()&&feFilmMode!=="legacy-film"&&window.lastDay,palms=[],spires=[];let n={minX:-35');
  // Only the masonry wall material is changed; existing window, roof,
  // vegetation and other batches remain on the original code path.
  hook('new r.MeshLambertMaterial({color:U,map:B??null,side:r.DoubleSide})',
       'day&&B?.userData?.feLastDayPlaster?feTiles.worldFacade(r,U,B):new r.MeshLambertMaterial({color:U,map:B??null,side:r.DoubleSide})');
  hook('te.dispose();te=feAtlasMaterial(r,"warmWall",()=>null,1);',
       'te.dispose();te=day?feTiles.create(r,"warmWall",1,1,Sr?"low":ds):feAtlasMaterial(r,"warmWall",()=>null,1);if(day)te.userData.feLastDayPlaster=true;');

  hook('maxX:35,minZ:-116','maxX:35,minZ:day?-132:-116');
  hook('function p(U,B){return','function p(U,B){if(day)return day.height(U,B);return');
  hook('de(-138,62,','de(day?-116:-138,62,');
  hook('let Pe=de(-123,53','let Pe=de(day?-115:-123,53');
  hook('for(let U=-112;U<50;U+=2.45)','if(!day)for(let U=-112;U<50;U+=2.45)');
  hook('for(let U of[25,-32,-84])','if(!day)for(let U of[25,-32,-84])');
  hook('for(let U of[34,27,18,10','if(!day)for(let U of[34,27,18,10');
  hook('for(let U of L){','if(!day)for(let U of L){');
  // Preserve the scene RNG consumed by the original fronds and evergreen clumps.
  hook('function C(U,B,Z,le=.5){','function C(U,B,Z,le=.5){if(day){palms.push([U,B,Z,le]);for(let j=0;j<Math.round(7+4*(t.vegetation??1));j++)d();return}');
  hook('function q(U,B,Z,le=!1){','function q(U,B,Z,le=!1){if(day){if(le){spires.push([U,B,Z]);for(let j=0;j<30;j++)d()}return}');
  hook('for(let U=0;U<Math.round(25*','if(!day)for(let U=0;U<Math.round(25*');
  hook('for(let U=0;U<9;U++){let B=-90','if(!day)for(let U=0;U<9;U++){let B=-90');
  hook('q(le,B,Z),Ue(le,B,.55,.55)','if(!day){q(le,B,Z);Ue(le,B,.55,.55)}');
  hook('for(let B=-119;B<=-104','for(let B=day?-114:-119;B<=-104');
  hook('Ue(U*6.32,-111.5,.55,15)','Ue(U*6.32,day?-108.8:-111.5,.55,day?12:15)');
  city=city.replaceAll('de(-118,52,','de(day?-116:-118,52,');
  hook('function Oe(U,B){','const coast=day&&day.build(r,e,c,t,{road:Pe,sky:y,sun:h,fill:l,axis:f,blocks:o,lots:L,palms,spires});function Oe(U,B,service,player){coast?.update?.(B,player);');
  hook('return{height:p,update:Oe','return{pixelRatio:coast?.ratio,resolutionMotion:coast?.motion,resolutionActive:coast?.resolutionActive,blocked:coast?.blocked,interaction:coast?.interaction,height:p,update:Oe');
  const ratio='Math.min(devicePixelRatio||1,Ca.ratio)';
  if(html.split(ratio).length!==2)throw Error('Atlas resolution hook changed');
  // Only the low tier adapts on turns. Let active controllers settle on
  // a quality change; higher tiers keep their resting buffer during travel.
  return (html.slice(0,start)+city+html.slice(end))
    .replace('<label><input type="checkbox" id="mute">','<label id="last-day-setting" hidden><input type="checkbox" id="last-day-uhd" checked> 4K UHD</label><label id="night-setting" hidden><input type="checkbox" id="night-uhd" checked> 4K UHD</label><label><input type="checkbox" id="mute">')
    .replace('we("view").append(Ft.domElement)', `we("view").append(Ft.domElement),(()=>{
      const gl=Ft.getContext(),info=gl.getExtension("WEBGL_debug_renderer_info");
      const renderer=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):"";
      for(const [id,key] of [["last-day-uhd","fe.lastDay.uhd"],["night-uhd","fe.night.uhd"]]){
        const toggle=we(id);
        toggle.checked=window.lastDay?.defaultUhd(renderer,Sr,navigator.deviceMemory)??false;
        try{
          const saved=localStorage.getItem(key);
          if(saved!==null)toggle.checked=saved==="on";
        }catch{}
        toggle.onchange=()=>{
          try{localStorage.setItem(key,toggle.checked?"on":"off")}catch{}
          Ug();
        };
      }
    })()`)
    .replace('we("place").textContent=Si[xt].label','we("last-day-setting").hidden=xt!=="city"||!$e.resolutionMotion,we("night-setting").hidden=xt!=="night"||!$e.resolutionMotion,we("place").textContent=Si[xt].label')
    .replace('function Fg(){','function Fg(){if(ds==="low")$e?.resolutionMotion?.(Ie,hn||En,Ug);else if($e?.resolutionActive?.())$e.resolutionMotion(Ie,true,Ug);')
    .replace('draws:feFilmDraws','draws:feFilmDraws,resolutionActive:$e.resolutionActive?.()??null')
    .replace(ratio,'$e?.pixelRatio?.(r,e,devicePixelRatio||1,ds,'+ratio+')??'+ratio)
    .replace('<script src="./night-haven.js','<script src="./last-day.js?v=15"> </script><script src="./night-haven.js')
    .replace(/(src="\.\/valley\.js\?[^"]+)"/g,'$1&render=20270101"')
    .replace('...(xt==="night"&&Ie.seated)','...((xt==="night"||xt==="city")&&Ie.seated)')
    .replace('xt==="city"&&(Ie.mode==="bike"||Bu($e.bike,3.35))','xt==="city"&&(Ie.mode==="bike"||(!($e.interaction?.(Ie,Ai))&&Bu($e.bike,3.35)))');
}
