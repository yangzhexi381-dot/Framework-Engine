import { pole, sidereal } from './atlas-sidereal.mjs';
export function hostedNightCity(html){
  const patch=(anchor,replacement)=>{
    if(html.split(anchor).length!==2)throw Error('Atlas night city hook changed: '+anchor);
    html=html.replace(anchor,()=>replacement);
  };
  patch('<script>/* Three.js','<script src="./night-city.js?v=street4"> </script><script src="./night-sky.js?v=sidereal3"> </script><script>/* Three.js');
  patch('const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim',
    'const nightCity=feFilm()&&feFilmMode!=="legacy-film"&&window.atlasNightCity?window.atlasNightCity.create(r,n,t):null;const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim');
  // Consume the original random sequence even on replaced lots. Only suppress their geometry.
  patch('for(let R of[-1,1])for(let H=0;H<12;H++){let ne=14-H*8.5',
    'const residentialBox=i;for(let R of[-1,1])for(let H=0;H<12;H++){const i=nightCity?.avenue?.replaces(R,H)?()=>{}:residentialBox;let ne=14-H*8.5');
  patch('let ze=he-R*(ce/2+.02);if(feDreamArt())',
    'let ze=he-R*(ce/2+.02);nightCity?.facade(i,{side:R,front:ze,z:ne,width:ce,depth:Ae,height:Ee,floors:fe,index:H});if(feDreamArt())');
  const tree='a(N,p,Me,1.92,be).scale.y=3.8;for(let Oe=0;Oe<7;Oe++){let U=a(V,f[Oe%4],Me+(l()-.5)*3.5,3.65+l()*2,be+(l()-.5)*3.3);U.scale.set(1.27+l(),.6+l(),1+l()),U.rotation.y=l()*6}';
  // Preserve the original RNG sequence, so window states and stars remain stable.
  patch(tree,'if(nightCity){nightCity.tree(Me,be);for(let Oe=0;Oe<49;Oe++)l()}else{'+tree+'}');
  patch('L.rotation.x=-Math.PI/2,c();let y=0,A=0,k=0,C=0,q=df;',
    'L.rotation.x=-Math.PI/2;nightCity?.street(i);nightCity?.expand(i,G,J);c();nightCity?.finish();let y=0,A=0,k=0,C=0,q=df,nightOrigin=null;');
  patch('bounds:{minX:-6.25,maxX:6.25,minZ:-73,maxZ:17.85},height:()=>0,portals:',
    'bounds:nightCity?.bounds??{minX:-6.25,maxX:6.25,minZ:-73,maxZ:17.85},solids:nightCity?.solids??[],blocked:nightCity?.blocked,height:nightCity?.height??(()=>0),portals:');
  patch('h.intensity=1.17-C*.65,Ue.uniforms.darkness.value=C',
    'h.intensity=1.17-C*.65,nightCity?.updateLight(C),Ue.uniforms.darkness.value=C');
  patch('uniforms:{darkness:{value:0}},vertexShader:"varying vec3 sky;void main(){sky=normalize(position);',
    'uniforms:{darkness:{value:0},starAngle:{value:0},starReveal:{value:0}},vertexShader:"varying vec3 sky;void main(){sky=normalize(position);');
  patch('sky=normalize(position);vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.0);',
    'sky=normalize(position);vec4 clip=projectionMatrix*viewMatrix*vec4(position,0.0);');
  patch('varying vec3 sky; uniform float darkness;', `varying vec3 sky; uniform float darkness,starAngle,starReveal;
      uniform sampler2D grain;
      uniform vec3 galacticPole;
      float noiseField(vec2 uv){return texture2D(grain,uv/256.).r;}`);
  const originalDust=`float galaxy=dot(d,normalize(vec3(.45,.86,.34)));
        float dust=.56+.2*sin(d.x*29.+d.z*41.)+.13*sin(d.x*67.-d.z*93.);
        color+=vec3(.075,.068,.12)*darkness*dust*exp(-galaxy*galaxy*85.)*smoothstep(.04,.28,a);`;
  patch(originalDust, `
        #ifdef NIGHT_GRAIN
        vec3 pole=normalize(${pole});
        vec3 sidereal=${sidereal('d','starAngle')};
        /* NIGHT_BAND */
        #else
        ${originalDust}
        #endif`);
  patch('e.add(new r.Points(pe,Le));let Ue=', 'const nightPoints=new r.Points(pe,Le);e.add(nightPoints);let Ue=');
  patch('E.position.z=-21,E.renderOrder=-10,e.add(E);let b=kn',
    'E.position.z=-21,E.renderOrder=-10,e.add(E);const nightSky=nightCity&&window.atlasNightSky?.create(r,e,nightPoints,Ue,t);let b=kn');
  patch('Le.opacity=.39+C*.6;for(let fe of D)',
    'Le.opacity=.39+C*.6;nightSky?.update(R,y,A);for(let fe of D)');
  patch('let Re=1-Math.max(0,Math.min(1,C*2.45-(fe.z+70)*.013))*.99',
    'let Re=nightCity?window.atlasNightCity.eveningLight(C,fe.z).avenue:1-Math.max(0,Math.min(1,C*2.45-(fe.z+70)*.013))*.99');
  patch('y=3,q=R.z,R.vx=R.vz=0,R.pitch=Math.max(R.pitch,.2)',
    'y=3,q=R.z,nightOrigin=nightCity?{x:R.x,z:R.z,y:nightCity.height(R.x,R.z),pitch:R.pitch,yaw:R.yaw}:null,R.vx=R.vz=0,R.pitch=Math.max(R.pitch,.2)');
  patch('y=2,A=0,R.y=0,R.x=.1,R.z=df-1,R.pitch=.05',
    'y=2,A=0,R.y=nightOrigin?.y??0,R.x=nightOrigin?.x??.1,R.z=nightOrigin?.z??(df-1),R.pitch=nightOrigin?.pitch??.05,R.yaw=nightOrigin?.yaw??R.yaw,nightOrigin=null');
  patch('R.y=he*20,R.z=q-he*4',
    'R.y=(nightOrigin?.y??0)+he*(nightCity?48:20),R.z=q-he*(nightCity?0:4)');
  patch('let Ae=1-Math.exp(-R*.83);L.position.x+=(he.x+.65-L.position.x)*Ae,L.position.z+=(he.z+2.9-L.position.z)*Ae,L.rotation.y=he.yaw,L.position.y=.028,F.opacity=.62-C*.26',
    'if(nightCity){if(y<3)nightCity.follow(he,L,R)}else{let Ae=1-Math.exp(-R*.83);L.position.x+=(he.x+.65-L.position.x)*Ae,L.position.z+=(he.z+2.9-L.position.z)*Ae,L.rotation.y=he.yaw,L.position.y=.028}F.opacity=.62-C*.26');
  patch('interaction(R,H){return y===0&&Math.hypot(R.x+1.55',
    'interaction(R,H){if(y<3&&nightCity&&window.nightHaven){const seat=window.nightHaven.interaction(R);if(seat)return seat}if(y<3&&nightCity?.scope&&window.atlasObservatory.near(R))return nightCity.scope.offer(R,St);if(y<3&&nightCity&&window.nightQuay?.inside(R.x,R.z))return window.nightQuay.interaction(R);if(y<3&&nightCity&&window.starryRiver?.inside(R.x,R.z))return window.starryRiver.interaction(R);return y===0&&Math.hypot(R.x+1.55');
  patch('<script src="./night-city.js?v=street4">',
    '<script src="./night-haven.js?v=2"> </script><script src="./night-quay.js?v=lamplight2"> </script><script src="./night-observatory.js?v=3"> </script><script src="./starry-river.js?v=1"> </script><script src="./night-avenue.js?v=lamplight2"> </script><script src="./night-city.js?v=lamplight2">');
  patch('nightCity?.updateLight(C)','nightCity?.updateLight(C,he,R,y)');
  patch('pitch:Ie.pitch,worldState:', 'pitch:Ie.pitch,...(xt==="night"&&Ie.seated),worldState:');
  // Share the drawing-buffer resize with Last Day; keep older art modes untouched.
  patch('<script src="./night-sky.js?v=sidereal3">','<script src="./night-resolution.js?v=lamplight2"> </script><script src="./night-sky.js?v=sidereal3">');
  patch('return{spawn:{x:.1,z:12.6,yaw:0}',
    'return{...nightCity&&window.atlasNightResolution?.create(),spawn:{x:.1,z:12.6,yaw:0}');
  return html;
}
