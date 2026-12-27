// Generated textures only: no reference pixels, new assets, route or save keys.
export function hostedAtlasMaterials(source) {
  const runtime = `
const feAtlasLegacyMode=new URLSearchParams(location.search).get("materials")==="classic";
const feTiles=window.feAtlasSurfaces;
function feAtlasClassic(){return feAtlasLegacyMode}
function feAtlasMaterial(r,kind,legacy,repeat,repeatY=repeat){
  if(feAtlasClassic()||!feTiles)return legacy();
  if(feFilmMode)return kind==="floor"?legacy():feTiles.archive(r,kind,repeat,repeatY,kn,yr);
  return feTiles.create(r,kind,repeat,repeatY,Sr?"low":ds);
}
`;
  let html=source;
  function replace(anchor, result) {
    if (html.split(anchor).length !== 2) throw new Error('Atlas material hook changed: '+anchor);
    html=html.replace(anchor,()=>result);
  }
  replace('<script>/* Three.js','<script src="./atlas-surfaces.js?v=1"></script><script>/* Three.js');
  replace('function zt(r,e,t,n=1,i=!1)',runtime+'function zt(r,e,t,n=1,i=!1)');
  // Add relief only in the two stock material factories. Custom terrain,
  // the coastal road and the gallery own their own shader inputs.
  for(const [params,map] of [['color:b,roughness:.86,...F','F.map'],['color:l,roughness:.85,...h','h.map']]){
    replace('new r.MeshStandardMaterial({'+params+'})',
      'new r.MeshStandardMaterial({...feTiles?.layers('+map+'),'+params+'})');
  }
  function texture(kind, old, rx, ry=rx) {
    replace(old,`feAtlasMaterial(r,"${kind}",()=>${old},${rx},${ry})`);
  }
  // Existing geometry/UVs and lighting remain in charge; no new render pass.
  replace('zt(r,"#d1c0a1",391,2)','feAtlasClassic()||!feTiles?zt(r,"#d1c0a1",391,2):feRailWood');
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
  // W() also advances the city layout RNG. Only generate a second road
  // texture when the dedicated Last Day shader won't replace it.
  replace('let te=W("plaster"),O=W("stone"),K=W("road"),ve=W("roof");',
    `let te=W("plaster"),O=W("stone"),K=W("road"),ve=W("roof");
    if(!feAtlasClassic()&&feTiles){
      te.dispose();te=feAtlasMaterial(r,"warmWall",()=>null,1);
      if(!window.lastDay||feFilmMode){K.dispose();K=feAtlasMaterial(r,"dampRoad",()=>null,1)}
    }`);
  texture('plaster','zt(r,"#c4b8a3",16,7)',7,3);
  texture('wornOak','zt(r,"#77604a",42,1,!0)',1);
  texture('floor','zt(r,"#807364",23,7)',7,8);
  // Capture the existing desk bounds and individual feet before batchBoxes.
  const daylight='let se=kn(r,256,256,(te,O,K)=>';
  replace(daylight,'if(!feFilmMode&&!feAtlasClassic()&&feTiles)feTiles.school(r,t,p,N,l.position);'+daylight);
  return html;
}
