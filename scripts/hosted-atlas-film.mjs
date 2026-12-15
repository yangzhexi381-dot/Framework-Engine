import { hostedLastDay } from "./hosted-last-day.mjs";
import { hostedNightCity } from './hosted-atlas-night-city.mjs';
import { hostedValley } from './hosted-atlas-valley.mjs';
// Hosted-only art direction. Nothing in this layer owns movement, saves or the
// timetable. Hooks match the vendored build exactly and fail closed on drift.
const filmGrade = `
        if(film>0.){
          vec3 base=texture2D(image,point).rgb;
          // Suppress subpixel foliage shimmer only at high-contrast edges.
          if((film>1.5||cityEdges)&&radius<=.01){
            vec2 delta=texel*.56;
            vec3 nw=texture2D(image,point-delta).rgb;
            vec3 se=texture2D(image,point+delta).rgb;
            vec3 sw=texture2D(image,point+vec2(-delta.x,delta.y)).rgb;
            vec3 ne=texture2D(image,point+vec2(delta.x,-delta.y)).rgb;
            vec3 avg=(nw+se+sw+ne)*.25;
            float contrast=length(base-avg);
            c.rgb=mix(base,avg,.74*smoothstep(.018,.19,contrast));
          }
          vec3 glow=vec3(0.);
          float contact=0.;
          for(int j=0;j<4;j++){
            float angle=float(j)*1.570796+.785398;
            vec2 axis=vec2(cos(angle),sin(angle));
            vec2 nearPoint=clamp(point+axis*texel*3.,0.,1.);
            float k=texture2D(depth,nearPoint).x;
            float neighbor=.075*farPlane/(farPlane-k*(farPlane-.075));
            float gap=d-neighbor;
            contact+=smoothstep(.038,.19,gap)*(1.-smoothstep(.27,.86,gap));
            vec3 light=texture2D(image,clamp(point+axis*texel*10.,0.,1.)).rgb;
            glow+=light*smoothstep(.68,1.,max(light.r,max(light.g,light.b)));
          }
          float lum=dot(base,vec3(.2126,.7152,.0722));
          float dusk=(1.-smoothstep(.07,.48,lum))*min(1.,film);
          float bright=smoothstep(.17,.76,lum);
          c.rgb*=1.-.048*contact*film;
          c.rgb=mix(c.rgb,c.rgb*shadowTint+dusk*.008,.44*dusk);
          c.rgb=mix(c.rgb,c.rgb*lightTint,.33*bright*film);
          c.rgb+=glow*.031*film;
          vec2 p=(point-.5)*vec2(1.06,.85);
          c.rgb*=1.-smoothstep(.22,.65,length(p))*.147*film;
          // Stable spatial dither, not time-dependent noise.
          c.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.0025*film;
        }
`.replace(/^ +/gm,"");

function filmRuntime() {
  const feFilmMode = new URLSearchParams(location.search).get('art');
  function feFilm() { return !feAtlasClassic() && !['first','depth'].includes(feFilmMode); }
  let feFilmDraws=0,feFilmTriangles=0;
  const feFilmTints = {
    departure:[[.78,.89,1.07],[1.10,1.01,.91]], train:[[.71,.88,1.04],[1.12,1.02,.90]],
    fields:[[.89,.99,1.11],[1.07,1.025,.92]], city:[[.87,.97,1.09],[1.10,1.02,.88]],
    stairs:[[.86,1.02,1.05],[.98,1.025,1.045]], night:[[.82,.93,1.12],[1.11,1.02,.94]],
    school:[[.89,.94,1.01],[1.10,1.02,.89]]
  };
  // Analytic rounded surfaces with continuous bevel normals. All dimensions
  // stay inside the original seat/table footprint; no change to its collider.
  function feFilmRound(r,w,h,d,radius) {
    const edge=Math.min(radius,w/2,h/2,d/2);
    const segments=Math.min(w,h,d)<.12?4:6;
    const geometry=new r.BoxGeometry(1,1,1,segments,segments,segments);
    const p=geometry.attributes.position,n=geometry.attributes.normal;
    const half=[w/2,h/2,d/2];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const f=t=>Math.sign(t)*(Math.abs(t)===.5?1:2*Math.max(0,Math.abs(t)-1/6));
      const outer=[x,y,z].map((v,j)=>Math.sign(v)*Math.min(1,Math.abs(v)*3)*(half[j]-edge));
      const direction=new r.Vector3(f(x),f(y),f(z)).normalize();
      p.setXYZ(i,outer[0]+edge*direction.x,outer[1]+edge*direction.y,outer[2]+edge*direction.z);
      n.setXYZ(i,direction.x,direction.y,direction.z);
    }
    geometry.computeBoundingSphere();
    return geometry;
  }
  function feFilmWeave(r){
    return kn(r,128,128,(c,w,h)=>{
      c.fillStyle='#777873';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
        const a=(x+y)%4===0 ? .14 : .07;
        c.fillStyle='rgba(255,255,240,'+a+')';
        c.fillRect(x,y,1,(x+y)%6===0?2:1);
        c.fillStyle='rgba(34,31,23,.15)';c.fillRect(x+1,y+1,1,1);
      }
    });
  }
  function feFilmBatch(r,scene,geometry){
    if(!geometry)return;
    const objects=scene.children.filter(child=>child.geometry===geometry);
    if(!objects.length)return;
    const batch=new r.InstancedMesh(geometry,objects[0].material,objects.length);
    objects.forEach((mesh,i)=>{mesh.updateMatrix();batch.setMatrixAt(i,mesh.matrix);});
    batch.computeBoundingSphere();scene.remove(...objects);scene.add(batch);
  }
  function feFilmWindow(r){
    // Translucent shade / interrupted reflections, with no photo or text asset.
    return kn(r,80,112,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,h);
      g.addColorStop(0,'#faf6e8');g.addColorStop(.49,'#d5cabe');g.addColorStop(1,'#8c8177');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='rgba(54,47,53,.30)';c.fillRect(w*.47,0,w*.061,h);c.fillRect(0,h*.57,w,h*.035);
      c.fillStyle='rgba(87,76,66,.26)';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(w*.12,h*.57,w*.21,h);c.lineTo(0,h);c.fill();
      c.fillStyle='rgba(255,243,218,.22)';c.fillRect(w*.52,0,2,h);
    });
  }
  function feFilmMask(r){
    return kn(r,96,96,(c,w,h)=>{
      const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.5);
      g.addColorStop(0,'rgba(255,255,255,.86)');
      g.addColorStop(.26,'rgba(255,255,255,.62)');
      g.addColorStop(.72,'rgba(255,255,255,.16)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
  }
  function feFilmQuads(r,scene,rows,material) {
    const plane=new r.PlaneGeometry(1,1);
    const mesh=new r.InstancedMesh(plane,material,rows.length),dummy=new r.Object3D();
    rows.forEach(([x,y,z,w,h,rx=0,ry=0,rz=0],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,1);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.computeBoundingSphere();scene.add(mesh);
  }
  function feFilmRail(r,scene){
    if(!feFilm())return;
    const shadows=[], light=[], upper=[], panels=[], spread=[], metal=[], pockets=[], slips=[];
    // Curved roof reads as the shell of a carriage, not a rectangular tunnel.
    // A cross-section curtain with longitudinal spacing and vertex colors acts
    // as softly bounced light without creating dozens of dynamic light sources.
    const pos=[],colors=[],idx=[];
    const colorsAt=['#8f8b70','#c8b693','#e2cfac','#e1cba5','#e2cfac','#c8b693','#8f8b70'];
    for(let j=0;j<=7;j++)for(let k=0;k<=24;k++){
      const turn=k/24*Math.PI;
      pos.push(-1.634*Math.cos(turn),2.18+.43*Math.sin(turn),-17.49+j*(34.98/7));
      const c=new r.Color(colorsAt[Math.round(k/4)]);
      c.multiplyScalar(.92+.075*Math.sin(j*1.6+k*.24));colors.push(c.r,c.g,c.b);
      const a=j*25+k;if(j&&k)idx.push(a,a-25,a-26,a,a-26,a-1);
    }
    const shell=new r.BufferGeometry();shell.setAttribute('position',new r.Float32BufferAttribute(pos,3));
    shell.setAttribute('color',new r.Float32BufferAttribute(colors,3));shell.setIndex(idx);shell.computeVertexNormals();
    scene.add(new r.Mesh(shell,new r.MeshStandardMaterial({vertexColors:true,side:r.DoubleSide,roughness:.72})));
    for(const side of [-1,1])for(let j=0;j<12;j++){
      const z=-15.95+j*2.9;
      if(side===1&&(j===4||j===8))continue;
      shadows.push([side*1.04,.042,z,.99,1.17,-Math.PI/2,0,0]);
      // Lower walnut wall panels, inset molding and soft warm upholstery highlights.
      panels.push([side*1.551,.46,z,.035,.44,2.35,0,0,j%2?'#916e4c':'#856345']);
      metal.push([side*1.488,.87,z,.022,.024,2.46,0,0,'#ba965e']);
      upper.push([side*.79,2.501,z,.046,.026,1.98,0,0,'#eac79c']);
      pockets.push([side*1.04,.68,z+.467,1,1,1,0,0,j%3?'#4d6a60':'#5f7260']);
      if((j+side)%4===0)slips.push([side*1.04+.065,.757,z+.485,.207,.139,.007,0,.10,'#c9b390']);
      spread.push([side*.83,.041,z+.28,1.45,1.1,-Math.PI/2,0,side*.21]);
      if(j%3===0)light.push([side*1.48,1.56,z-.34,.012,.47,.052,0,0,'#d9b889']);
    }
    const glowMap=feFilmMask(r);
    const shadow=new r.MeshBasicMaterial({map:glowMap,color:'#201b19',transparent:true,opacity:.57,depthWrite:false});
    const wash=new r.MeshBasicMaterial({map:glowMap,color:'#e7ae69',transparent:true,opacity:.17,depthWrite:false,blending:r.AdditiveBlending});
    feFilmQuads(r,scene,shadows,shadow);
    feFilmQuads(r,scene,spread,wash);
    feDreamInstances(r,scene,new r.BoxGeometry(),[...panels,...metal,...light],0xffffff);
    feDreamInstances(r,scene,feFilmRound(r,.46,.19,.042,.022),pockets,0xffffff);
    feDreamInstances(r,scene,new r.BoxGeometry(),slips,0xffffff);
    const ribbon=feDreamInstances(r,scene,new r.BoxGeometry(),upper,0xffffff);
    ribbon.material.emissive.set('#d7a271');ribbon.material.emissiveIntensity=.52;
  }
  function feFilmTree(r,type) {
    if(!feFilm())return type==='pine'?new r.ConeGeometry(1,1,9):new r.IcosahedronGeometry(1,1);
    if(type==='pine') {
      // Smooth stepped branches: wider drooping skirt and wind-shaped crown.
      const points=[[0,-.52],[.55,-.50],[1,-.39],[.69,-.26],[.82,-.15],[.51,-.04],[.60,.07],[.32,.18],[.35,.27],[.14,.39],[0,.53]]
        .map(([x,y])=>new r.Vector2(x,y));
      const g=new r.LatheGeometry(points,10),p=g.attributes.position,n=g.attributes.normal,colors=[];
      const green=new r.Color('#294740'),snow=new r.Color('#c6cdbd');
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ang=Math.atan2(z,x);
        const edge=1+.13*Math.sin(ang*3+y*15)+.072*Math.sin(ang*5-y*17);
        p.setXYZ(i,x*edge+y*y*.13,y,z*edge);
        const dust=Math.max(0,Math.min(.93,n.getY(i)*.74+.31+.17*Math.sin(y*19+ang*2)));
        const c=green.clone().lerp(snow,dust);colors.push(c.r,c.g,c.b);
      }
      g.setAttribute('color',new r.Float32BufferAttribute(colors,3));
      return g;
    }
    const g=new r.IcosahedronGeometry(1,2),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const d=1+.045*Math.sin(x*11+y*8)*Math.sin(z*10-y*6)+.07*Math.sin(x*4-z*4+y*3);
      p.setXYZ(i,x*d,y*d,z*d);
    }
    g.computeVertexNormals();
    const n=g.attributes.normal;
    // Blend the imperfect clustered silhouettes with smooth crown shading.
    for(let i=0;i<n.count;i++){
      const a=new r.Vector3(n.getX(i),n.getY(i),n.getZ(i));
      a.lerp(new r.Vector3(p.getX(i),p.getY(i),p.getZ(i)).normalize(),.74).normalize();
      n.setXYZ(i,a.x,a.y,a.z);
    }
    return g;
  }
}
const runtime = filmRuntime.toString().slice(filmRuntime.toString().indexOf('{') + 1, -1).replace(/^ +/gm,'');

export function hostedAtlasFilm(source) {
  let html=source;
  const patch=(anchor,replacement)=>{
    if(html.split(anchor).length!==2)throw new Error('Dream Atlas film hook changed: '+anchor);
    html=html.replace(anchor,()=>replacement);
  };
  patch('function zt(r,e,t,n=1,i=!1)',runtime+'function zt(r,e,t,n=1,i=!1)');
  // Lightbound: modeled silhouette changes, all existing seat/door hits retained.
  patch('function D(b,F,L,y,A,k,C,q){let R=new r.Mesh(J,q);return R.scale.set(F,L,y),R.position.set(A,k,C),b.add(R),R}',
    'const feRoundRail=new Map;function D(b,F,L,y,A,k,C,q){const rounded=feFilm()&&(q===_||q===x);let geo=J;if(rounded){const key=[F,L,y].join();if(!feRoundRail.has(key))feRoundRail.set(key,feFilmRound(r,F,L,y,.12));geo=feRoundRail.get(key)}let R=new r.Mesh(geo,q);return rounded||R.scale.set(F,L,y),R.position.set(A,k,C),b.add(R),R}');
  patch('let z=[],Y=-4.35,j=1.24;', `if(feFilm()){
    const weave=feFilmWeave(r);
    _.color.set('#466f68');_.roughness=.98;_.bumpMap=weave;_.bumpScale=.018;
    x.color.set('#73918a');x.roughness=.96;x.bumpMap=weave;x.bumpScale=.016;
    p.color.set('#aca791');f.color.set('#cbb894');g.color.set('#55483e');
    d.color.set('#bda688');M.color.set('#735849');v.color.set('#b79258');
    w.color.setRGB(1.61,1.12,.65);
  }let z=[],Y=-4.35,j=1.24;`);
  patch('D(e,.98,.075,.13,k,1.25,A+.41,x)',`D(e,.98,.075,.13,k,1.25,A+.41,x),feFilm()&&(D(e,.72,.28,.14,k,1.20,A+.39,x).rotation.x=-.09,D(e,.65,.64,.042,k,.86,A+.446,_).rotation.x=.08)`);
  patch('feDreamRail(r,e);let ve=og', 'feFilm()?feFilmRail(r,e):feDreamRail(r,e);let ve=og');
  patch('_=new r.IcosahedronGeometry(1,1),x=new r.IcosahedronGeometry(1,0),M=new r.ConeGeometry(1,1,9)',
    '_=feFilmTree(r,"crown"),x=new r.IcosahedronGeometry(1,0),M=feFilmTree(r,"pine")');
  patch('for(let b of[e,Pe,oe,...W.map(F=>F.slide)])pe(b);', 'for(let b of[e,Pe,oe,...W.map(F=>F.slide)])pe(b);for(const geometry of feRoundRail.values())feFilmBatch(r,e,geometry);');
  patch('let se=Iu.map((W,te)=>', 'const fePine=feFilm()?new r.MeshStandardMaterial({vertexColors:true,roughness:.98}):null;let se=Iu.map((W,te)=>');
  patch('if(W.kind==="snow"){for(let ee=0;ee<4;ee++)', 'if(W.kind==="snow"){if(feFilm()){E.push([Me,a+B*.64,be,B*.22,B*.87,B*.22,le,0xffffff]);continue}for(let ee=0;ee<4;ee++)');
  patch('if(Le.push([ze,a+be*.47,Ve,be*.14,be*.94,be*.14,Oe]),W.kind==="snow")for(let U=0;U<2;U++)', 'if(Le.push([ze,a+be*.47,Ve,be*.14,be*.94,be*.14,Oe]),W.kind==="snow")if(feFilm())E.push([ze,a+be*.66,Ve,be*.21,be*.85,be*.21,Oe,0xffffff]);else for(let U=0;U<2;U++)');
  patch('j(O,M,c,E),j(O,M,g,y)', 'j(O,M,fePine||c,E),j(O,M,g,y)');
  // The old train sky is retained as the art=depth scene. Paint layers into
  // the existing world-space sky shader rather than a screen-space backdrop.
  patch('uniform float stars,sunup;', 'uniform float stars,sunup;\n      const float FE_FILM_SKY=${feFilm()?"1.0":"0.0"};');
  patch('sky=mix(sky,gold,pow(align,12.)*.20*sunup);', `sky=mix(sky,gold,pow(align,12.)*.20*sunup);
        if(FE_FILM_SKY>0.5){
          vec2 drift=d.xz/max(.22,d.y+.22);
          float veil=sin(drift.x*2.5+sin(drift.y*2.8))*sin(drift.y*4.6+drift.x*.48);
          veil+=.34*sin(drift.x*9.1+drift.y*13.7);
          float bands=smoothstep(.16,1.04,veil)*smoothstep(-.035,.19,d.y)*(1.-smoothstep(.43,.72,d.y));
          sky=mix(sky,mix(horizon,gold,.42)+vec3(.14,.104,.09),bands*.42*sunup);
          sky+=gold*exp(-abs(d.y-.075)*8.5)*pow(align,5.)*.24*sunup;
        }`);
  patch('color = mix(color, vec3(0.87, 0.80, 0.67), 0.36 * bank * smoothstep(0.14, 1.82, wisp));', `color = mix(color, vec3(0.87, 0.80, 0.67), 0.36 * bank * smoothstep(0.14, 1.82, wisp));
        if(${'\${feFilm()?"1.0":"0.0"}'}>0.5){
          vec2 p=dir.xz/max(.24,y+.31);
          float ribbon=.6*sin(p.x*4.1+sin(p.y*3.3))+.3*sin(p.x*9.8-p.y*5.2)+.16*cos(p.x*21.6+p.y*11.0);
          float layer=smoothstep(.18,.68,ribbon)*smoothstep(.03,.17,y)*(1.-smoothstep(.28,.56,y));
          color=mix(color,vec3(.91,.85,.75)+vec3(.20,.14,.07)*pow(glow,7.),layer*.65);
        }`);
  patch('new r.IcosahedronGeometry(1,1),Ue,F).castShadow=a', 'feFilmTree(r,"crown"),Ue,F).castShadow=a');
  // Each world keeps a different key/fill relationship. School and stair
  // geometry change locally while the world IDs and authored paths remain.
  patch('c.position.set(-55,27,-50),a&&', `c.position.set(-55,27,-50),feFilm()&&(c.position.set(-54,22,-35),c.intensity=2.66,c.color.set('#ffe4bc'),e.fog.density=.0105),a&&`);
  patch('c.add(l,h);if(feDreamArt())', `c.add(l,h);if(feFilm()){l.intensity=1.52;l.color.set('#fff4dc');l.groundColor.set('#9a836a');h.intensity=2.75;}if(feDreamArt())`);
  patch('e.add(t,n);let{standard:i}=Un(r,e)', `e.add(t,n);if(feFilm()){t.intensity=2.55;t.position.set(-5,9,1);n.intensity=.39;e.fog.color.set('#aec5c4')}let{standard:i}=Un(r,e)`);
  patch('e.add(h);let u=o(16777215,{map:feAtlasMaterial(r,"asphalt",', `e.add(h);if(feFilm()){h.color.set('#a4bddf');h.groundColor.set('#544450');h.intensity=1.31}let u=o(16777215,{map:feAtlasMaterial(r,"asphalt",`);
  patch('()=>zt(r,"#343541",44,9),3,9),roughness:.32','()=>zt(r,"#343541",44,9),3,9),roughness:feFilm()?.51:.32');
  patch('const feNightTrim=feDreamArt()', 'const feFilmGlass=feFilm()?feFilmWindow(r):null;const feNightTrim=feDreamArt()');
  patch('let Re=_.map(Me=>new r.MeshBasicMaterial({color:Me}));', 'let Re=_.map(Me=>new r.MeshBasicMaterial({color:Me,map:feFilmGlass}));');
  patch('_=new r.BoxGeometry(1,1,1),x=new r.IcosahedronGeometry(1,1),M=new r.SphereGeometry(1,24,16)',
    '_=new r.BoxGeometry(1,1,1),x=feFilmTree(r,"crown"),M=new r.SphereGeometry(1,24,16)');
  patch('depth:.22,bevelEnabled:!1,curveSegments:5', 'depth:.22,bevelEnabled:feFilm(),bevelSegments:2,bevelThickness:.021,bevelSize:.022,curveSegments:feFilm()?10:5');
  patch('K(d,-3.7,3.47,C,1.5,.055,.18);', 'K(d,-3.7,3.47,C,1.5,.055,.18),feFilm()&&K(u,-3.7,3.435,C,1.42,.026,.13);');
  patch('l.position.set(-4.8,4.6,3.6);let h=', `l.position.set(-4.8,4.6,3.6);if(feFilm()){l.position.set(-8,3.9,1.7);l.intensity=2.68;l.color.set('#ffdfab')}let h=`);
  patch('let z=kn(r,128,176,', `const feSchoolDesk=feFilm()?feFilmRound(r,1.28,.08,.73,.045):null,feSchoolSeat=feFilm()?feFilmRound(r,.54,.07,.45,.04):null;let z=kn(r,128,176,`);
  patch('if(n(f,K,.79,O,1.28,.08,.73),', 'if((feSchoolDesk?s(feSchoolDesk,f,K,.79,O):n(f,K,.79,O,1.28,.08,.73)),');
  patch('n(f,K,.42,O+.57,.54,.07,.45);','(feSchoolSeat?s(feSchoolSeat,f,K,.42,O+.57):n(f,K,.42,O+.57,.54,.07,.45));');
  patch('return feDreamSchool(r,t),o(),{spawn:{x:.95', 'return feFilmBatch(r,t,feSchoolDesk),feFilmBatch(r,t,feSchoolSeat),feDreamSchool(r,t),o(),{spawn:{x:.95');
  // Bounded film finishing in the built-in offscreen depth pass. Never blur
  // during play, and keep the original direct draw on low quality or mobile.
  patch('farPlane:{value:360}},vertexShader:', 'farPlane:{value:360},film:{value:0},cityEdges:{value:false},shadowTint:{value:new Cu.Vector3(1,1,1)},lightTint:{value:new Cu.Vector3(1,1,1)}},vertexShader:');
  patch('uniform float focus,strength,farPlane;', 'uniform float focus,strength,farPlane,film; uniform bool cityEdges; uniform vec3 shadowTint,lightTint;');
  patch('vec4 c=texture2D(image,point)*.24;', 'vec4 c=texture2D(image,point);if(radius>.01){c*=.24;');
  patch('gl_FragColor=c;\n        #include <tonemapping_fragment>', '}'+filmGrade+'\n        gl_FragColor=c;\n        #include <tonemapping_fragment>');
  patch('function Fg(){hn&&Number(we("aperture").value)>0?(Ra.uniforms.focus.value=Number(we("focus").value),Ra.uniforms.strength.value=Number(we("aperture").value),Ra.uniforms.farPlane.value=St.far,Ft.setRenderTarget(us),Ft.render(cs,St),Ft.setRenderTarget(null),Ft.render(ff,mf)):Ft.render(cs,St)}',
    `function Fg(){
      const aperture=hn?Number(we("aperture").value):0;
      const grade=feFilm()&&!Sr&&ds!=="low";
      if(!grade&&!aperture){Ft.render(cs,St);feFilmDraws=Ft.info.render.calls;feFilmTriangles=Ft.info.render.triangles;return}
      const tint=feFilmTints[xt]||feFilmTints.train;
      Ra.uniforms.film.value=grade?(valleyActive()&&["departure","fields","train"].includes(xt)?2:1):0;
      Ra.uniforms.cityEdges.value=xt==="city"&&!!$e.pixelRatio;
      Ra.uniforms.shadowTint.value.set(...tint[0]);Ra.uniforms.lightTint.value.set(...tint[1]);
      Ra.uniforms.focus.value=Number(we("focus").value);Ra.uniforms.strength.value=aperture;
      Ra.uniforms.farPlane.value=St.far;
      Ft.setRenderTarget(us);Ft.render(cs,St);feFilmDraws=Ft.info.render.calls;feFilmTriangles=Ft.info.render.triangles;Ft.setRenderTarget(null);Ft.render(ff,mf);
    }`);
  patch("draws:Ft.info.render.calls,triangles:Ft.info.render.triangles","draws:feFilmDraws,triangles:feFilmTriangles");
  // Keep mg's existing stair movement, level save and rail contract in both modes.
  patch('spawn:{x:0,z:8.6,yaw:0}', 'spawn:{x:0,z:hall&&Sr?9.85:8.6,yaw:0}');
  patch('function mg(r,e){', 'function mg(r,e){let hall=feFilm()&&feFilmMode!=="legacy-film"&&window.feFloors?.create(r,e,Ea,ji,qi);function classic(){');
  patch('let D=Array.from({length:6},J),z=0','return Array.from({length:6},J)}let D=hall?null:classic(),z=0');
  patch('O!==se&&(se=O,D.forEach','O!==se&&(se=O,hall?hall.sync(O):D.forEach');
  patch('height:()=>z*Ea,blocked(O,K){','height:()=>z*Ea,update:(dt,time)=>hall&&hall.update(time,Y),blocked(O,K){if(hall)return hall.blocked(O,K,z);');
  patch('",interaction(O){return!j&&Math.abs(O.x)<1.7','"+(hall?" · "+hall.title(z):""),interaction(O){return!j&&Math.abs(O.x)<1.7');
  patch('<script>/* Three.js','<script src="./floors.js?v=1"> </script><script>/* Three.js');
  return hostedLastDay(hostedNightCity(hostedValley(html)));
}
