export function hostedNightCity(html){
  const patch=(anchor,replacement)=>{
    if(html.split(anchor).length!==2)throw Error('Atlas night city hook changed: '+anchor);
    html=html.replace(anchor,()=>replacement);
  };
  patch('<script>/* Three.js','<script src="./night-city.js?v=street1"></script><script>/* Three.js');
  patch('const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim',
    'const nightCity=feFilm()&&feFilmMode!=="legacy-film"&&window.atlasNightCity?window.atlasNightCity.create(r,n,t):null;const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim');
  patch('let ze=he-R*(ce/2+.02);if(feDreamArt())',
    'let ze=he-R*(ce/2+.02);nightCity?.facade(i,{side:R,front:ze,z:ne,width:ce,depth:Ae,height:Ee,floors:fe,index:H});if(feDreamArt())');
  const tree='a(N,p,Me,1.92,be).scale.y=3.8;for(let Oe=0;Oe<7;Oe++){let U=a(V,f[Oe%4],Me+(l()-.5)*3.5,3.65+l()*2,be+(l()-.5)*3.3);U.scale.set(1.27+l(),.6+l(),1+l()),U.rotation.y=l()*6}';
  // Preserve the original RNG sequence, so window states and stars remain stable.
  patch(tree,'if(nightCity){nightCity.tree(Me,be);for(let Oe=0;Oe<49;Oe++)l()}else{'+tree+'}');
  patch('L.rotation.x=-Math.PI/2,c();let y=0,A=0,k=0,C=0,q=df;',
    'L.rotation.x=-Math.PI/2;nightCity?.street(i);c();nightCity?.finish();let y=0,A=0,k=0,C=0,q=df;');
  return html;
}
