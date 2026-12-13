// Generated textures only: no reference pixels, new assets, route or save keys.
export function hostedAtlasMaterials(source) {
  const classic = 'feAtlasClassic';
  const runtime = `
const feAtlasLegacyMode=new URLSearchParams(location.search).get("materials")==="classic";
function ${classic}(){return feAtlasLegacyMode}
function feAtlasMaterial(r,kind,legacy,repeat,repeatY=repeat){
  if(${classic}())return legacy();
  const palette={
    veneer:["#a97a56","#382019","#dbb486"],
    limestone:["#b0bab5","#68736e","#e6e9db"],
    terrazzo:["#9faeab","#4c6766","#d9dfcf"],
    frost:["#deead8","#718055","#fbfcf6"],
    asphalt:["#454650","#20222a","#9296a1"],
    concrete:["#737582","#45434a","#b4afb2"],
    warmWall:["#ded7c1","#8c7c65","#f4ebe0"],
    dampRoad:["#a2a39b","#45484c","#ddd4bf"],
    plaster:["#cbbda5","#726754","#f0e1c7"],
    wornOak:["#8f7252","#463926","#d6b888"]
  };
  const [base,dark,light]=palette[kind],wood=kind==="veneer"||kind==="wornOak";
  const seed=yr(kind.charCodeAt(0)*257 + kind.length*421);
  const texture=kn(r,256,256,(ctx,w,h)=>{
    ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
    // Broad tone variation first, aggregate and wear at smaller scales.
    for(let i=0;i<480;i++){
      const x=seed()*w,y=seed()*h,radius=4+seed()*19;
      const soft=ctx.createRadialGradient(x,y,0,x,y,radius);
      soft.addColorStop(0,(i%3?dark:light)+"16");soft.addColorStop(1,(i%3?dark:light)+"00");
      ctx.fillStyle=soft;ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
    for(let i=0;i<(wood?720:2400);i++){
      const x=seed()*w,y=seed()*h, size=.4+seed()*1.3;
      ctx.fillStyle=(seed()>.53?dark:light)+(wood?"29":kind==="terrazzo"?"4c":"2a");
      ctx.fillRect(x,y,wood?9+seed()*53:size*(kind==="frost"?1.7:1),wood?.55:size);
    }
    if(wood){
      for(let y of [2,86,171]){
        ctx.fillStyle=dark+"4a";ctx.fillRect(0,y,w,1);
        ctx.fillStyle=light+"36";ctx.fillRect(0,y+1,w,1);
      }
    }
  });
  texture.name="FE Archive Materials / "+kind;
  texture.wrapS=texture.wrapT=r.RepeatWrapping;
  texture.repeat.set(repeat,repeatY);
  return texture;
}
`;
  let html=source;
  function replace(anchor, result) {
    if (html.split(anchor).length !== 2) throw new Error('Atlas material hook changed: '+anchor);
    html=html.replace(anchor,()=>result);
  }
  replace('function zt(r,e,t,n=1,i=!1)',runtime+'function zt(r,e,t,n=1,i=!1)');
  function texture(kind, old, rx, ry=rx) {
    replace(old,`feAtlasMaterial(r,"${kind}",()=>${old},${rx},${ry})`);
  }
  // Existing geometry/UVs and lighting remain in charge; no new render pass.
  texture('veneer','zt(r,"#d1c0a1",391,2)',3,1);
  replace('u=l(12818046,{map:h}),d=l(13082230,{map:h})',
    'feRailWood=feAtlasMaterial(r,"veneer",()=>h,3,1),u=l(feAtlasClassic()?12818046:16777215,{map:feRailWood,roughness:.69}),d=l(feAtlasClassic()?13082230:14998222,{map:feRailWood,roughness:.77})');
  // Preserve the timetable clock; dawn exposure is visual only.
  replace('ve.update(y),de(A),Pe.position.z=y%1.36',
    've.update(y),de(feAtlasClassic()?A:A+.64*(1-Math.exp(-Math.max(0,y)/540))),Pe.position.z=y%1.36');
  replace('s=Iu.map(W=>i(W.ground)),a=-1.13',
    's=Iu.map(W=>i(W.ground).lerp(i(({snow:0x9ca99f,maple:0x958173,peach:0x98a88c,cherry:0xb7b99e,orchard:0x7d9b60,meadow:0x8fa85e,green:0x759754,palm:0x91a465})[W.kind]),feAtlasClassic()?0:.36)),a=-1.13');
  texture('limestone','zt(r,"#a5b1ae",15,3)',3);
  texture('terrazzo','zt(r,"#839994",35,5)',5);
  texture('frost','zt(r,"#e6e7d1",491,95)',95);
  texture('asphalt','zt(r,"#343541",44,9)',3,9);
  texture('concrete','zt(r,"#4f5358",46,8)',4,8);
  // Keep the original procedural PRNG consumption (it also lays out the city).
  // Existing road receives the new surface and relief, not a new mesh or route.
  replace('let te=W("plaster"),O=W("stone"),K=W("road"),ve=W("roof");',
    'let te=W("plaster"),O=W("stone"),K=W("road"),ve=W("roof");if(!feAtlasClassic()){te.dispose();K.dispose();te=feAtlasMaterial(r,"warmWall",()=>null,1);K=feAtlasMaterial(r,"dampRoad",()=>null,1);}');
  texture('plaster','zt(r,"#c4b8a3",16,7)',7,3);
  texture('wornOak','zt(r,"#77604a",42,1,!0)',1);
  return html;
}
