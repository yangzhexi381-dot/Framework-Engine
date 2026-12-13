export function hostedNightCity(html){
  const patch=(anchor,replacement)=>{
    if(html.split(anchor).length!==2)throw Error('Atlas night city hook changed: '+anchor);
    html=html.replace(anchor,()=>replacement);
  };
  patch('<script>/* Three.js','<script src="./night-city.js?v=street3"> </script><script>/* Three.js');
  patch('const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim',
    'const nightCity=feFilm()&&feFilmMode!=="legacy-film"&&window.atlasNightCity?window.atlasNightCity.create(r,n,t):null;const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim');
  patch('let ze=he-R*(ce/2+.02);if(feDreamArt())',
    'let ze=he-R*(ce/2+.02);nightCity?.facade(i,{side:R,front:ze,z:ne,width:ce,depth:Ae,height:Ee,floors:fe,index:H});if(feDreamArt())');
  const tree='a(N,p,Me,1.92,be).scale.y=3.8;for(let Oe=0;Oe<7;Oe++){let U=a(V,f[Oe%4],Me+(l()-.5)*3.5,3.65+l()*2,be+(l()-.5)*3.3);U.scale.set(1.27+l(),.6+l(),1+l()),U.rotation.y=l()*6}';
  // Preserve the original RNG sequence, so window states and stars remain stable.
  patch(tree,'if(nightCity){nightCity.tree(Me,be);for(let Oe=0;Oe<49;Oe++)l()}else{'+tree+'}');
  patch('L.rotation.x=-Math.PI/2,c();let y=0,A=0,k=0,C=0,q=df;',
    'L.rotation.x=-Math.PI/2;nightCity?.street(i);nightCity?.expand(i);c();nightCity?.finish();let y=0,A=0,k=0,C=0,q=df,nightOrigin=null;');
  patch('bounds:{minX:-6.25,maxX:6.25,minZ:-73,maxZ:17.85},height:()=>0,portals:',
    'bounds:nightCity?.bounds??{minX:-6.25,maxX:6.25,minZ:-73,maxZ:17.85},solids:nightCity?.solids??[],blocked:nightCity?.blocked,height:nightCity?.height??(()=>0),portals:');
  patch('h.intensity=1.17-C*.65,Ue.uniforms.darkness.value=C',
    'h.intensity=1.17-C*.65,nightCity?.updateLight(C),Ue.uniforms.darkness.value=C');
  patch('y=3,q=R.z,R.vx=R.vz=0,R.pitch=Math.max(R.pitch,.2)',
    'y=3,q=R.z,nightOrigin=nightCity?{x:R.x,z:R.z,y:nightCity.height(R.x,R.z),pitch:R.pitch,yaw:R.yaw}:null,R.vx=R.vz=0,R.pitch=Math.max(R.pitch,.2)');
  patch('y=2,A=0,R.y=0,R.x=.1,R.z=df-1,R.pitch=.05',
    'y=2,A=0,R.y=nightOrigin?.y??0,R.x=nightOrigin?.x??.1,R.z=nightOrigin?.z??(df-1),R.pitch=nightOrigin?.pitch??.05,R.yaw=nightOrigin?.yaw??R.yaw,nightOrigin=null');
  patch('R.y=he*20,R.z=q-he*4',
    'R.y=(nightOrigin?.y??0)+he*(nightCity?48:20),R.z=q-he*(nightCity?0:4)');
  patch('let Ae=1-Math.exp(-R*.83);L.position.x+=(he.x+.65-L.position.x)*Ae,L.position.z+=(he.z+2.9-L.position.z)*Ae,L.rotation.y=he.yaw,L.position.y=.028,F.opacity=.62-C*.26',
    'if(nightCity){if(y<3)nightCity.follow(he,L,R)}else{let Ae=1-Math.exp(-R*.83);L.position.x+=(he.x+.65-L.position.x)*Ae,L.position.z+=(he.z+2.9-L.position.z)*Ae,L.rotation.y=he.yaw,L.position.y=.028}F.opacity=.62-C*.26');
  patch('bounds:{minX:-6.25,maxX:6.25,minZ:-73,maxZ:17.85}', 'bounds:{minX:nightCity?-9.5:-6.25,maxX:nightCity?9.5:6.25,minZ:nightCity?-133:-73,maxZ:17.85},blocked:(x,z)=>!!nightCity&&z>-122&&Math.abs(x)>6.25');
  return html;
}
