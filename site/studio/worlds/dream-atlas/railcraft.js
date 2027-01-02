// Lightbound carriage fixtures and the distant view beyond the windows.
(()=>{
  'use strict';
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const nightSky=`
    uniform vec4 trainCosmos;
    vec3 railRotate(vec3 ray,float angle){
      float c=cos(angle),s=sin(angle);
      return vec3(mat2(c,-s,s,c)*ray.xz,ray.y).xzy;
    }
    vec3 railStars(vec3 ray,float detail,float abundance,float phase){
      vec2 sky=vec2(atan(ray.z,ray.x),asin(clamp(ray.y,-1.,1.)))*detail;
      vec2 cell=floor(sky);
      vec2 p=fract(sky)-vec2(.19+.62*valleyHash(cell+8.3),.19+.62*valleyHash(cell-4.7));
      float kind=valleyHash(cell);
      float size=mix(.017,.092,pow(valleyHash(cell+37.1),3.));
      float px=clamp(length(fwidth(sky)),.008,.36);
      float body=1.-smoothstep(max(0.,size-px*.4),size+px*.55,length(p));
      float magnitude=valleyHash(cell-21.6);
      float glow=exp(-length(p)*27.)*smoothstep(.89,1.,magnitude);
      vec3 tint=mix(vec3(1.,.66,.37),vec3(.57,.74,1.),valleyHash(cell+61.9));
      return tint*(body+glow*.48)*step(1.-abundance,kind)*(.3+1.1*magnitude*magnitude)
        *min(1.,size*2./px)*(.93+.07*cos(phase+kind*53.));
    }
    vec3 railPlanet(vec3 ray,vec3 sky){
      const vec3 center=vec3(.977,.198,-.078);
      vec2 p=vec2(dot(ray,vec3(.079,0.,.997)),dot(ray,vec3(-.197,.98,.016)))/.055;
      float d=length(p);
      float width=clamp(fwidth(d),.001,.06);
      if(dot(ray,center)<.975)return sky;
      float ring=length(vec2(p.x+p.y*.31,p.y*3.5));
      float belt=smoothstep(1.27,1.31,ring)*(1.-smoothstep(1.94,1.99,ring));
      float seams=.45+.55*valleyNoise(vec2(ring*22.,2.));
      belt*=seams*(.23+.77*smoothstep(.025,.055,abs(ring-1.57)));
      vec3 rings=vec3(.34,.27,.21)*belt;
      sky+=rings;
      vec3 normal=vec3(p,sqrt(max(0.,1.-d*d)));
      float sun=smoothstep(-.14,.68,dot(normal,vec3(-.78,.32,.49)));
      float lat=dot(normal,vec3(.29,.92,.15));
      float swirls=valleyNoise(vec2(p.x*8.,lat*21.));
      float bands=.56+.22*sin(lat*29.+swirls*2.4)+.12*cos(lat*79.);
      vec3 surface=vec3(.014,.015,.030)+bands*sun*vec3(.84,.58,.38);
      surface+=vec3(.23,.26,.38)*sun*pow(min(1.,d),11.);
      return mix(sky,surface+rings*step(p.y,0.),1.-smoothstep(1.-width,1.+width,d));
    }
    vec3 railGalaxy(vec3 ray){
      vec3 farRay=railRotate(ray,trainCosmos.y*.36);
      vec3 midRay=railRotate(ray,trainCosmos.y*.71);
      vec3 closeRay=railRotate(ray,trainCosmos.y);
      float lon=dot(midRay,vec3(.61,.08,.79));
      float lat=dot(midRay,vec3(-.24,.96,.13));
      vec2 p=vec2(lon,lat);
      float cloud=valleyNoise(p*5.)*.53+valleyNoise(p*13.+7.2)*.27+
        valleyNoise(p*31.-3.7)*.13+valleyNoise(p*71.+19.3)*.07;
      float spine=lat-.09*sin(lon*3.2)+.06;
      float band=exp(-spine*spine*25.)*(.26+.90*cloud);
      float fissure=(spine+.034+.02*sin(lon*19.))*22.;
      float dust=exp(-fissure*fissure);
      float lane=1.-dust*smoothstep(.39,.68,cloud)*.81;
      float weave=valleyNoise(vec2(lon*24.,spine*126.)+cloud*2.);
      float knots=smoothstep(.44,.72,cloud)*band*lane*(.50+.50*weave);
      vec3 rgb=vec3(.009,.013,.032)+vec3(.028,.050,.122)*band*lane;
      rgb+=mix(vec3(.11,.046,.16),vec3(.27,.17,.10),smoothstep(.19,.8,lon))*knots;
      vec3 clusterRay=normalize(vec3(-.937,.27,.22));
      vec3 gap=farRay-clusterRay;
      float cluster=exp(-dot(gap,gap)*510.);
      rgb+=vec3(.14,.19,.28)*cluster*(.71+.29*weave);
      rgb+=.55*railStars(farRay,293.,.055+band*.13+cluster*.64,0.);
      rgb+=railStars(midRay,113.,.049+band*.033,trainCosmos.z);
      return railPlanet(closeRay,rgb);
    }
  `;
  window.feRailSky=function(scene,mesh){
    const material=mesh.material;
    const sky=material.uniforms.trainCosmos={value:material.uniforms.face.value.clone()};
    sky.value.set(0,0,0);
    material.fragmentShader=material.fragmentShader.replace('void main(){',nightSky+'\nvoid main(){').replace('gl_FragColor=vec4(sky,1.);',`
      if(trainCosmos.x>.001){
        float air=smoothstep(-.10,.20,d.y);
        sky=mix(sky,railGalaxy(d),trainCosmos.x*air${material.fragmentShader.includes('uniform vec4 lakeEcho;')?'*(1.-lakeEcho.x*.65)':''});
      }
      gl_FragColor=vec4(sky,1.);`);
    // The sky is behind opaque objects. Let their depth reject covered pixels.
    mesh.renderOrder=5;
    scene.userData.railSky=(route,duration)=>{
      if(scene.userData.tide)scene.userData.tide.value=reducedMotion.matches?0:route.time;
      const dark=1-Math.max(0,Math.min(1,1.1+Math.sin((route.hour-6)*Math.PI/12)*4.8));
      const transit=route.moving?Math.max(0,Math.min(1,(route.phase-.6)/2.3,(duration-.45-route.phase)/2.2)):0;
      const blend=transit*transit*(3-2*transit);
      // The near, middle and far coefficients repeat together after 100 turns.
      const phase=route.distance*.0028%(Math.PI*200);
      const sparkle=route.time*.56%(Math.PI*2);
      sky.value.set(dark*.96+blend*(1-dark)*.32,reducedMotion.matches?0:phase,reducedMotion.matches?0:sparkle);
    };
  };
  window.feCraftRail=function(r,scene,{feFilmMask,feFilmQuads,feDreamInstances,feFilmRound}){
    commuter(r,scene,feDreamInstances);
    const panes=[];
    for(const side of [-1,1])for(let i=0;i<12;i++){
      if(side===1&&i===4)continue;
      panes.push([side*1.6,1.486,-15.95+2.9*i,2.54,.94,0,-side*Math.PI/2,0]);
    }
    // Analytic reflection of the opposite light strip on each recessed pane.
    feFilmQuads(r,scene,panes,new r.ShaderMaterial({
      transparent:true,depthWrite:false,side:r.DoubleSide,
      vertexShader:`varying vec3 pane;
        void main(){
          vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
          pane=world.xyz;
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:`varying vec3 pane;
        void main(){
          vec3 ray=normalize(pane-cameraPosition);
          float incidence=max(.06,abs(ray.x));
          float rise=(2.51-pane.y)/max(.01,ray.y);
          float lamp=1.-smoothstep(.026,.125,abs(incidence*rise-2.29));
          float z=pane.z+ray.z*rise;
          lamp*=smoothstep(.08,.23,abs(mod(z+1.45,2.9)-1.45))*(1.-smoothstep(16.,17.5,abs(z)));
          float sheen=.014+.095*pow(1.-incidence,3.);
          gl_FragColor=vec4(mix(vec3(.45,.65,.83),vec3(1.,.92,.78),lamp),sheen+.123*lamp);
          #include <colorspace_fragment>
        }`
    }));
    const shadows=[], light=[], upper=[], panels=[], spread=[], metal=[], pockets=[], slips=[], racks=[], bags=[], bagTrim=[], piping=[], nets=[];
    // Curved roof reads as the shell of a carriage, not a rectangular tunnel.
    // A cross-section curtain with longitudinal spacing and vertex colors acts
    // as softly bounced light without creating dozens of dynamic light sources.
    const pos=[],colors=[],idx=[];
    const colorsAt=['#8f8b93','#d5cbcb','#e6d9d2','#fff4ec','#e6d9d2','#d5cbcb','#8f8b93'];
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
      panels.push([side*1.551,.46,z,.035,.44,2.35,0,0,j%2?'#c9baa9':'#b7a899']);
      metal.push([side*1.488,.87,z,.022,.024,2.46,0,0,'#ba965e']);
      upper.push([side*.79,2.501,z,.046,.026,1.98,0,0,'#eac79c']);
      pockets.push([side*1.04,.68,z+.467,1,1,1,0,0,j%3?'#304c77':'#405e8b']);
      if((j+side)%4===0)slips.push([side*1.04+.065,.757,z+.485,.207,.139,.007,0,.10,'#c9b390']);
      spread.push([side*.83,.041,z+.28,1.45,1.1,-Math.PI/2,0,side*.21]);
      if(j%3===0)light.push([side*1.48,1.56,z-.34,.012,.47,.052,0,0,'#d9b889']);
    }
    for(const side of [-1,1])for(let j=0;j<12;j++){
      if(side===1&&(j===4||j===8))continue;
      const z=-15.95+j*2.9;
      // Angled supports tie each shelf visibly into the jamb; no aisle protrusions.
      for(const edge of [-.69,.69]){
        racks.push([side*1.31,2.069,z+edge,.36,.026,.037,0,side*.57,'#b99461']);
        racks.push([side*1.486,2.032,z+edge,.038,.19,.055,0,0,'#7d654b']);
      }
      racks.push([side*.928,2.266,z,.022,.052,1.76,0,0,'#b49a68']);
      const x=side*1.04;
      for(const k of [-1,1])piping.push([x+k*.365,.936,z+.442,.017,.52,.022,0,0,'#7896bf']);
      piping.push([x,1.17,z+.426,.742,.019,.023,0,0,'#8eacd2']);
      nets.push([x,.718,z+.507,.46,.19,0,0,0]);
      if((j+(side>0?2:0))%5===1){
        const k=side*1.171,b=z+.21;
        bags.push([k,2.325,b,.37,.203,.57,0,0,j%2?'#aa8054':'#59666e']);
        for(const n of [-1,1])bagTrim.push([k,2.43,b+n*.174,.37,.018,.035,0,0,'#c8a478']);
        bagTrim.push([k,2.456,b,.028,.026,.16,0,0,'#584936']);
      }
    }
    feDreamInstances(r,scene,new r.BoxGeometry(),[...racks,...bagTrim,...piping],0xffffff);
    feDreamInstances(r,scene,feFilmRound(r,1,1,1,.09),bags,0xffffff);
    const netCanvas=document.createElement('canvas');netCanvas.width=256;netCanvas.height=112;
    const ng=netCanvas.getContext('2d');
    ng.strokeStyle='#202f2b';ng.lineWidth=3;
    for(let x=-112;x<360;x+=17){
      ng.beginPath();ng.moveTo(x,0);ng.lineTo(x+112,112);ng.stroke();
      ng.beginPath();ng.moveTo(x,0);ng.lineTo(x-112,112);ng.stroke();
    }
    ng.strokeStyle='#344739';ng.lineWidth=9;ng.strokeRect(1,1,254,110);
    const net=new r.CanvasTexture(netCanvas);net.colorSpace=r.SRGBColorSpace;
    feFilmQuads(r,scene,nets,new r.MeshBasicMaterial({map:net,transparent:true,opacity:.83,depthWrite:false,side:r.DoubleSide}));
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
  };

  function commuter(r,scene,batch){
    const hardware=[],straps=[],handles=[],stripe=[],lights=[];
    // A continuous bent tube, with its joint hidden by the leather sleeve.
    const loop=new r.CatmullRomCurve3([
      [0,.084],[.035,.064],[.091,-.041],[.082,-.075],[0,-.079],
      [-.082,-.075],[-.091,-.041],[-.035,.064]
    ].map(([x,y])=>new r.Vector3(x,y,0)),true);
    for(const side of [-1,1]){
      const x=side*.825;
      hardware.push([x,2.257,0,.032,.032,34,0,0,'#b8b5b8']);
      for(let i=0;i<12;i++){
        const z=-15.95+2.9*i;
        hardware.push([x,2.36,z,.026,.21,.035,0,0,'#ada39e']);
        for(const offset of [-.64,.64]){
          straps.push([x,2.175,z+offset,.027,.18,.036,0,0,'#805849']);
          handles.push([x,2.012,z+offset,1,1,1,side*.28,0,'#fff2de']);
        }
        if(side===1&&i===4)continue;
        const frame=side*1.536;
        hardware.push([frame,1.956,z,.048,.043,2.63,0,0,'#bdbac0'],
          [frame,1.941,z,.038,.015,2.63,0,0,'#474750'],
          [side*1.505,1.981,z,.055,.042,.172,0,0,'#e2d8c4']);
        for(const k of [-1,1])hardware.push([frame,1.49,z+k*1.28,.047,1.01,.034,0,0,'#969398']);
        // Outer enamel bands clear both sliding leaves.
        stripe.push([side*1.668,.296,z,.026,.60,2.9,0,0,'#c83832'],
          [side*1.668,.648,z,.026,.04,2.9,0,0,'#ea5341'],
          [side*1.685,2.139,z,.027,.117,2.9,0,0,'#c83832']);
        lights.push([side*.69,2.51,z,.068,.032,2.43,0,0,'#fff1da']);
      }
    }
    for(let j=-4;j<=4;j++){
      const z=j*3.85;
      hardware.push([0,2.584,z,.49,.024,.61,0,0,'#746e70']);
      for(let i=-4;i<=4;i++)hardware.push([0,2.566,z+i*.061,.464,.018,.018,0,0,'#c6bfb6']);
    }
    const steel=batch(r,scene,new r.BoxGeometry(),hardware,0xffffff).material;
    steel.metalness=.29;steel.roughness=.33;
    batch(r,scene,new r.BoxGeometry(),[...straps,...stripe],0xffffff);
    const resin=batch(r,scene,new r.TubeGeometry(loop,32,.013,6,true),handles,0xffffff).material;
    resin.emissive.set('#756049');
    const tubes=batch(r,scene,new r.BoxGeometry(),lights,0xffffff).material;
    tubes.emissive.set('#fff1e1');
  }

  // All scenery uses the same local distance as the track and trees.
  window.feRailViews=function(r,group,kind,height,grove,density,random){
    if(kind==='green'||kind==='snow')return;
    const boxes=[],round=[],towers=[],glow=[];
    function box(x,y,z,w,h,d,color,tilt=0){boxes.push([x,y,z,w,h,d,color,tilt])}
    function instances(geometry,rows,lit=false){
      if(!rows.length){geometry.dispose();return}
      const mat=lit?new r.MeshBasicMaterial():new r.MeshStandardMaterial({roughness:.8});
      const mesh=new r.InstancedMesh(geometry,mat,rows.length),pose=new r.Object3D();
      rows.forEach(([x,y,z,w,h,d,color,tilt=0],i)=>{
        pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.z=tilt;
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,new r.Color(color));
      });
      mesh.computeBoundingSphere();group.add(mesh);return mesh;
    }
    function house(x,z,h,plaster){
      const y=height(x,z)-.48;
      box(x,y+h/2,z,4,h,5.4,plaster);
      for(const side of [-1,1]){
        box(x+side*1.15,y+h+.44,z,2.65,.19,6.1,'#494658',-side*.46);
        box(x-2.05,y+h*.45,z+side*2.55,.14,h*.94,.16,'#533f3b');
        for(let k=0;k<Math.floor(h/2.5);k++){
          const cy=y+1.64+2.42*k,cz=z+side*1.24;
          box(x-2.04,cy,cz,.12,1.32,1.66,'#4a3836');
          box(x-2.12,cy,cz,.06,1.12,1.46,k?'#96afbd':'#ffce8c');
          for(const dz of [-.36,0,.36])box(x-2.17,cy,cz+dz,.06,1.14,.045,'#574747');
          box(x-2.21,cy+.74,cz,.58,.08,1.93,'#635858');
        }
      }
    }
    if(kind==='cherry'||kind==='orchard'){
      for(let j=-5;j<=5;j++){
        const z=j*10;
        house(11+random()*1.3,z, j%3?5.6:3.42,['#e3c7a3','#bd8171','#e8dfce'][Math.abs(j)%3]);
        box(7,-.46,z,.26,1.38,9.94,'#8c9092');
        for(let n=0;n<19;n++){
          const zz=z+random()*9-4.5;
          round.push([6.84,.12+random()*.35,zz,.4,.41,.5,'#467448']);
          round.push([6.57,.45+random()*.46,zz,.19,.2,.21,n%3?'#bcadf2':'#b4d3fa']);
        }
      }
      for(let j=-2;j<=2;j++){
        const z=24*j;
        box(6.6,2.37,z,.17,7,.17,'#696568');
        box(3.8,5.31,z,5.9,.1,.11,'#55525b');
        for(let n=0;n<5;n++)box(6.6,.22+n*.22,z,.18,.11,.18,'#f4bd46');
        for(const x of [1.05,6.26])box(x,5.4,z,.027,.027,24,'#363446');
      }
    }
    if(kind==='meadow'||kind==='peach'){
      if(kind==='meadow')house(17,-6,8.5,'#f9e2c6');
      const colors=['#ffe7d7','#fff9ec','#eb799f','#faae58','#9071d3'];
      // One instanced flower per stem, including the leaves and the central disk.
      const vertices=[],tints=[],flowers=[];
      function tri(a,b,c,color){
        vertices.push(...a,...b,...c);
        const rgb=new r.Color(color);
        for(let k=0;k<3;k++)tints.push(rgb.r,rgb.g,rgb.b);
      }
      for(const sign of [-1,1]){
        if(sign===1)tri([-.018,0,0],[.018,0,0],[.04,1,0],'#568335');
        if(sign===-1)tri([0,0,-.018],[0,0,.018],[.04,1,0],'#64953a');
        tri([0,.25,0],[0,.4,.035],[.15*sign,.63,.07],'#79a842');
      }
      const point=(a,d,h)=>[.04+Math.cos(a)*d,h,Math.sin(a)*d];
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4;
        tri([.04,1,0],point(a-.25,.135,1.036),point(a+.45,.12,1.055),'#ffffff');
        tri([.04,1.047,0],point(a,.055,1.01),point(a+Math.PI/4,.055,1.01),'#ffb932');
      }
      const bloom=new r.BufferGeometry();
      bloom.setAttribute('position',new r.Float32BufferAttribute(vertices,3));
      bloom.setAttribute('color',new r.Float32BufferAttribute(tints,3));bloom.computeVertexNormals();
      for(let j=0;j<230*density;j++){
        const x=(j%2?1:-1)*(4+random()**1.5*5),z=random()*122-61;
        const color=colors[j%5];
        for(let n=0;n<23;n++){
          const xx=x+random()*1.6-.8,zz=z+random()*4-2,y=height(xx,zz);
          const h=.42+random()*.66+(j%5===4?.31:0);
          flowers.push([xx,y-.025,zz,h,h,h,color,(random()-.5)*.38]);
        }
      }
      const bed=instances(bloom,flowers);
      bed.material.vertexColors=true;bed.material.side=r.DoubleSide;
      group.userData.closeFlowers=bed;
    }
    if(kind==='maple'){
      // A short masonry gallery on the open side of the branch.
      const arch=new r.CylinderGeometry(7.3,7.3,46,32,1,true,0,Math.PI);
      arch.rotateX(Math.PI/2);arch.rotateZ(Math.PI/2);
      const wall=new r.Mesh(arch,new r.MeshBasicMaterial({color:'#24202b',side:r.DoubleSide}));
      wall.position.set(0,-1.14,25);group.add(wall);
      const lining=new r.MeshBasicMaterial({color:'#332934'});
      lining.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 brick;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbrick=position;');
        s.fragmentShader='varying vec3 brick;\n'+window.atlasValley.clouds+s.fragmentShader.replace('#include <color_fragment>',`
          vec2 p=brick.zy+vec2(25.,.75);
          vec2 block=p*vec2(1.35,3.8);
          block.x+=.5*mod(floor(block.y),2.);
          float seam=smoothstep(.018,.06,min(fract(block.x),fract(block.y)));
          vec2 d=vec2(mod(p.x+2.5,5.)-2.5,p.y-1.68);
          float pool=exp(-2.3*length(d));
          diffuseColor.rgb=(diffuseColor.rgb+vec3(.61,.28,.085)*pool)*(.61+.40*valleyHash(floor(block)))*(.65+.35*seam);
        `);
      };
      for(const side of [-1,1]){
        const flank=new r.Mesh(new r.BoxGeometry(.18,3.8,46),lining);
        flank.position.set(side*6.88,.75,25);group.add(flank);
        for(const y of [.1,.26,2.33])box(side*6.68,y,25,.07,.055,46,'#141623');
        for(let j=5;j<=46;j+=5){
          box(side*6.65,1.68,j,.33,.54,.41,'#493e3c');
          glow.push([side*6.44,1.68,j,.13,.34,.25,'#ffce82']);
        }
      }
    }
    if(kind==='palm'){
      const water=new r.Mesh(new r.PlaneGeometry(112,122).rotateX(-Math.PI/2),new r.MeshStandardMaterial({color:'#ffffff',roughness:.31}));
      water.position.set(64,-1.25,0);group.add(water);
      const tide=group.parent.userData.tide={value:0};
      water.material.onBeforeCompile=s=>{
        s.uniforms.feTide=tide;
        s.fragmentShader=window.atlasValley.clouds+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
          vec2 p=vec2(vMapless.x,vMapless.z);
          vec2 drift=feTide*vec2(.42,.19);
          float swell=valleyNoise(p*vec2(.47,.26)-drift*.41);
          float n=valleyNoise(p*vec2(3.8,.75)+swell+drift);
          float chop=valleyNoise(p*vec2(7.,2.1)-drift.yx);
          float glint=smoothstep(.77,.97,n);
          diffuseColor.rgb=mix(vec3(.016,.66,.66),vec3(.009,.17,.42),smoothstep(10.,69.,p.x));
          diffuseColor.rgb*=.72+.51*n;
          // Intersect the reflected viewing ray with the island plane.
          // The island travels with this tile; the camera stays in the carriage.
          vec3 ray=normalize(feWaterWorld-cameraPosition);
          float run=(51.-p.x)/max(.025,ray.x);
          vec2 echo=vec2(p.y+3.+ray.z*run,-1.25-ray.y*run);
          echo+=vec2((n-.5)*2.1,(chop-.5)*1.45);
          float bank=1.-smoothstep(.73,1.12,length(echo/vec2(11.,2.4)));
          float tower=(1.-smoothstep(.46,1.04,abs(echo.x)))*(1.-smoothstep(6.6,7.6,echo.y));
          vec3 paint=mix(vec3(.71,.11,.08),vec3(.92,.89,.76),smoothstep(-.18,.18,cos((echo.y-1.67)*3.27)));
          float front=step(0.,run)*smoothstep(.02,.25,ray.x);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.17,.13),front*bank*.67);
          diffuseColor.rgb=mix(diffuseColor.rgb,paint,front*tower*.52);
          diffuseColor.rgb+=vec3(.65,.89,1.)*glint*(.28+.86*chop);
        `);
        s.vertexShader='varying vec3 feWaterWorld,vMapless;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMapless=position+vec3(64.,0.,0.);feWaterWorld=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader='uniform float feTide;varying vec3 feWaterWorld,vMapless;\n'+s.fragmentShader;
      };


      round.push([51,-2,-3,11,3.4,13,'#688054'],[51,-2.6,-3,12,2.78,14,'#777875']);
      for(let i=0;i<18;i++){
        const a=6.28*i/18;
        grove.tree(51+7*Math.sin(a),-.08,-3+8*Math.cos(a),1.2+random()*1.2,'green',i%2?'#648642':'#8aaf58');
      }
      for(let j=0;j<5;j++){
        const w=1.59-.15*j;
        towers.push([51,1.67+j*.96,-3,w*.73,.98,w*.73,j%2?'#d83d34':'#fff4df']);
      }
      towers.push([51,6.03,-3,1.16,.17,1.16,'#404559'],[51,6.59,-3,.68,.99,.68,'#ffeeae']);
      const cap=new r.Mesh(new r.ConeGeometry(1.02,.84,16),new r.MeshBasicMaterial({color:'#ce4139'}));
      cap.position.set(51,7.48,-3);group.add(cap);
    }
    if(boxes.length)instances(new r.BoxGeometry(),boxes);
    if(round.length)instances(new r.IcosahedronGeometry(1,0),round);
    if(towers.length)instances(new r.CylinderGeometry(.91,1,24),towers,true);
    if(glow.length)instances(new r.BoxGeometry(),glow,true);
  };
})();
