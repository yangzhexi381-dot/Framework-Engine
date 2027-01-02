export function hostedValley(html){
  function patch(anchor,replacement){
    if(html.split(anchor).length!==2)throw Error('Atlas valley hook changed: '+anchor);
    html=html.replace(anchor,()=>replacement);
  }
  patch('<script>/* Three.js','<script src="./valley.js?v=seasons2&light=5&grove=9&cove=3&relief=3&coast=1"></script><script>/* Three.js');
  patch('</head>','<script type="module" src="./emergence.js"></script></head>');
  patch('<script>/* Three.js','<script src="./emergence-shader.js"></script><script>/* Three.js');
  // One uniform and no additional draw calls, even on lower quality.
  patch('uniform float reflectionStrength;','uniform float reflectionStrength;${window.atlasEmergenceShader||""}');
  patch('reflectionStrength:{value:s?1:0}', 'reflectionStrength:{value:s?1:0},lakeEcho:{value:new r.Vector4()}');
  patch('float fresnel = pow(1.0 - max(dot(eye, normal), 0.0), 3.5);',
    '${window.atlasEmergenceWater||""}float fresnel = pow(1.0 - max(dot(eye, normal), 0.0), 3.5);');
  const runtime=`
    function valleyActive(){return !!window.atlasValley&&feFilm()&&feFilmMode!=='legacy-film'}
    function valley(){return window.atlasValley({sg,kn,xn,Mr,Ul,dg,_n,Iu,Ru,Xi})}
  `;
  patch('Pe.position.z=y%1.36', 'e.userData.railShade?.(s,a),Pe.position.z=y%1.36');
  patch('function og(r,e,t){',runtime+'function og(r,e,t){if(valleyActive())return valley().rail(r,e,t?.vegetation??1);');
  patch('feDreamMeadow(r,o,i);','if(!valleyActive())feDreamMeadow(r,o,i);');
  patch('function q(X,S,Q,ee){let $=_n','const valleyTrees=[];function q(X,S,Q,ee){if(valleyActive()){valleyTrees.push([X,S,Q,ee]);return}let $=_n');
  const start=String.raw`Y("\u767D\u6768\u4E0E\u67F3\u6811",C,Ue,b)`;
  patch(start,'let vp;if(valleyActive())vp=valley().field(r,o,i,valleyTrees,se,J,j);else '+start);
  patch('return .18+t+n-1.68','return (valleyActive()?window.atlasValley.rise(r,e):0)+.18+t+n-1.68');
  patch('spawn:{x:0,z:31,yaw:-.17}', 'spawn:{x:0,z:31,yaw:-.17},...vp');
  patch('function R(X,S,Q,ee){let $=[],ye=[];','function R(X,S,Q,ee){if(valleyActive())return;let $=[],ye=[];');
  patch('Y("\\u971C\\u8349",ue,E,O)','(valleyActive()?null:Y("\\u971C\\u8349",ue,E,O))');
  patch('let me=h(Te,l("#ffffff",{vertexColors:!0,side:r.DoubleSide})','let me=h(Te,l("#ffffff",{vertexColors:!0,side:r.DoubleSide,...(valleyActive()?{map:valley().soil(r,S)}:{})})');
  patch('e.fog.density=.0105','e.fog.density=valleyActive()?.006:.0105');
  patch('uniform vec3 upper;','${valleyActive()?window.atlasValley.clouds:""}uniform vec3 upper;');
  patch('uniform float stars,sunup;','${valleyActive()?window.atlasValley.clouds:""}${window.atlasEmergenceShader||""}uniform float stars,sunup;');
  patch('stars:{value:0},sunup:', 'stars:{value:0},lakeEcho:{value:e.userData.skyEcho=new r.Vector4()},sunup:');
  patch('gl_FragColor=vec4(sky,1.);','${valleyActive()?"sky=valleySky(d,face,mix(horizon,zenith,smoothstep(-.04,.45,d.y)),sunup)+vec3(dots*stars*smoothstep(.06,.35,high)*step(.978,hash(cell)));":""}${window.atlasEmergenceRail||""}gl_FragColor=vec4(sky,1.);');
  patch('color=mix(color,vec3(.91,.85,.75)+vec3(.20,.14,.07)*pow(glow,7.),layer*.65);',
    'color=mix(color,vec3(.91,.85,.75)+vec3(.20,.14,.07)*pow(glow,7.),layer*.65);\n${valleyActive()?"color=valleySky(dir,sunDirection,mix(vec3(1.08,.85,.62),vec3(.085,.25,.54),smoothstep(-.09,.5,y)),1.);":""}');
  patch('s.face.value.set(Math.cos(m)*.96,v*.72,-.25)', 's.face.value.set(Math.cos(m)*.96,v*.72+(valleyActive()?.041:0),-.25)');
  patch('c.position.set(-54,22,-35)','c.position.set(-54,22,-35),valleyActive()&&c.position.set(22,11,-63)');
  // Hidden stalk caps and uniformly over-subdivided distant soil are
  // expensive at handheld scale. Preserve the original legacy baseline.
  patch('new r.CylinderGeometry(.53,.64,1,4),Ue,W','new r.CylinderGeometry(.53,.64,1,4,1,valleyActive()),Ue,W');
  patch('Math.round(134+132*i),Math.round(112+116*i)',
    'Math.round(valleyActive()&&i<1?120+108*i:134+132*i),Math.round(valleyActive()&&i<1?102+94*i:112+116*i)');
  patch('W.push([Q,Ne+Ce*.49','if(valleyActive()){Ce*=1.37;je*=.71}W.push([Q,Ne+Ce*.49');
  patch('h(X,l("#ffffff",{vertexColors:!0,map:ee,bumpMap:ee,bumpScale:.085}),0,0,0)', 'h(X,(valleyActive()?valley().terrain:m=>m)(l("#ffffff",{vertexColors:!0,map:ee,bumpMap:ee,bumpScale:.085})),0,0,0)');
  patch('me.name=X}let V=new r.Color;', 'if(valleyActive())valley().path(r,me);me.name=X}let V=new r.Color;');
  patch('St.far=Ca.far','St.far=valleyActive()&&xt==="fields"?395:Ca.far');
  patch('D(e,.105,.48,35,F,2.52,0,p)','D(e,.105,valleyActive()?.68:.48,35,F,valleyActive()?2.42:2.52,0,p)');
  patch('t.intensity=g(d[6],p[6]),c.intensity','t.intensity=g(d[6],p[6]),valleyActive()&&t.color.lerp(new r.Color("#d3e5ff"),.52*s.sunup.value),c.intensity');
  patch('D(e,.13,.08,35,F,2.07,0,d)', 'D(e,.13,valleyActive()?.125:.08,35,F,2.07,0,d)');
  patch('Te=h($,ye,0,0,0);return Te.name=', 'Te=h($,ye,0,0,0);e.userData.lakeEcho=ye.uniforms.lakeEcho.value;if(valleyActive()&&window.atlasValley.lake)window.atlasValley.lake(e,Te,hg,gn,i);return Te.name=');
  patch('o.renderOrder=-5,e.add(o);', 'o.renderOrder=-5,valleyActive()&&window.feRailSky?.(e,o),e.add(o);');
  patch('function Fg(){', 'function Fg(){xt==="train"&&cs.userData.railSky?.(ft,Lu);window.atlasEmergence?.draw(xt,cs,St,ft,Lu);cs.userData.drawLake?.(Ft,St);');
  patch('St.far=valleyActive()', 'St.layers.enable(1),St.far=valleyActive()');
  patch('let ve=og(r,e,t),de=lg(r,e,s,a)', 'if(valleyActive())window.atlasValley.carriage?.(r,e,a);if(!n)e.userData.initEcho=api=>api.carriage(r,e);let ve=og(r,e,t),de=lg(r,e,s,a)');
  return html.replace('&relief=1"', '&relief=1&forks=1"');
}
