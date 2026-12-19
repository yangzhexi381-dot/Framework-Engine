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
      const dark=1-Math.max(0,Math.min(1,1.1+Math.sin((route.hour-6)*Math.PI/12)*4.8));
      const transit=route.moving?Math.max(0,Math.min(1,(route.phase-.6)/2.3,(duration-.45-route.phase)/2.2)):0;
      const blend=transit*transit*(3-2*transit);
      // The near, middle and far coefficients repeat together after 100 turns.
      const phase=route.distance*.0028%(Math.PI*200);
      const sparkle=route.time*.56%(Math.PI*2);
      sky.value.set(dark*.96+blend*(1-dark),reducedMotion.matches?0:phase,reducedMotion.matches?0:sparkle);
    };
  };
  window.feCraftRail=function(r,scene,{feFilmMask,feFilmQuads,feDreamInstances,feFilmRound}){
    const shadows=[], light=[], upper=[], panels=[], spread=[], metal=[], pockets=[], slips=[], racks=[], bags=[], bagTrim=[], piping=[], nets=[];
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
      for(const k of [-1,1])piping.push([x+k*.365,.936,z+.442,.017,.52,.022,0,0,'#8da897']);
      piping.push([x,1.17,z+.426,.742,.019,.023,0,0,'#a0b4a2']);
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
})();
