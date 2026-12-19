// Dream Atlas 004 · 日光回廊
(() => {
  'use strict';
  const pi=Math.PI,tau=2*pi,{sin,cos}=Math;
  const exhibits=['吃草的积分号','悬浮菠萝','水分子','原子钟摆','向上落雨的云','倒走的钟','甲烷分子','发芽的月亮'];
  const itemAt=level=>level%exhibits.length;
  const dais={x:-1.29,z:3.99,r:.91};
  const hole={x:5.08,z:6,center:-3.2};
  function blocked(x,z,level){
    if(Math.hypot(x-dais.x,z-dais.z)<dais.r+.23)return true;
    if(Math.abs(x)<.72&&z>-.58)return false;
    if(!level)return Math.hypot(x,z+4)<4.12;
    return Math.hypot(x/(hole.x+.17),(z-hole.center)/(hole.z+.17))<1;
  }
  function graze(t){
    const phase=(t%6)/6;
    const bend=Math.min(1,(1-cos(tau*phase))*.63);
    const grass=phase<.44?1:phase<.51?1-.77*(phase-.44)/.07:.23+.77*(phase-.51)/.49;
    return {bend,grass};
  }
  function create(T,scene,H,axis,steps){
    let seed=421;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const root=new T.Group();scene.add(root);
    scene.background=new T.Color('#d8efef');
    scene.fog=new T.FogExp2('#e2efed',.037);
    const sun=new T.DirectionalLight('#fff0cf',2.05);
    sun.position.set(-8,10,-4);
    scene.add(sun,new T.HemisphereLight('#fffefc','#bdcfce',1.67));
    const ivory='#eee9db',jade='#5b7972',bronze='#996035',iron='#344c49',stone='#c2ccc6',ash='#bcae94';
    const cube=new T.BoxGeometry(),circle=new T.CylinderGeometry(1,1,1,40);
    const sphere=new T.SphereGeometry(1,12,8),twig=new T.CylinderGeometry(1,1,1,6);
    const mat=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial({toneMapped:false});
    const batches=new Map(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
    function put(g,c,m=mat){
      const id=g.id+'-'+m.id;
      if(!batches.has(id))batches.set(id,{g,m,data:[]});
      dummy.updateMatrix();batches.get(id).data.push([dummy.matrix.clone(),new T.Color(c)]);
    }
    function shape(g,c,x,y,z,w=1,h=1,d=1,angle=0,m=mat){
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,0);put(g,c,m);
    }
    const box=(...args)=>shape(cube,...args);
    function rod(a,b,r,c,g=twig){
      const start=new T.Vector3(...a),end=new T.Vector3(...b);
      dummy.position.lerpVectors(start,end,.5);dummy.scale.set(r,start.distanceTo(end),r);
      dummy.quaternion.setFromUnitVectors(up,end.sub(start).normalize());put(g,c);
    }
    function paint(w,h,draw){
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      draw(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
    }
    // Orthographic pools of light, broken by the window mullions and leaves.
    const tile=paint(1536,2048,(ctx,w,h)=>{
      ctx.scale(w/15,h/24);ctx.translate(7.5,10);
      const wash=ctx.createLinearGradient(-7.5,0,7.5,0);
      for(const [x,c] of [[0,'#8eaaa4'],[.11,'#dbe2d9'],[.4,'#bccdc9'],[.87,'#abbcba'],[1,'#7c918c']])wash.addColorStop(x,c);
      ctx.fillStyle=wash;ctx.fillRect(-8,-10,16,24);
      for(let i=-5;i<=5;i++)for(let j=-7;j<10;j++){
        ctx.fillStyle='rgba(40,54,61,'+rnd()*.062+')';ctx.fillRect(1.5*i,1.5*j,1.5,1.5);
        ctx.lineWidth=.013;ctx.strokeStyle='#4c645b52';ctx.strokeRect(i*1.5,j*1.5,1.5,1.5);
      }
      ctx.save();ctx.transform(1,.33,0,1,0,0);
      for(let j=0;j<6;j++){
        for(let k=0;k<3;k++)for(const [x,width] of [[-7.4,3.5],[-3.77,4.7]]){
          const z=-7.35+4*j+1.14*k;
          ctx.fillStyle='#fff9dc60';ctx.fillRect(x,z,width,1.055);
          for(let n=0;n<68;n++){
            ctx.fillStyle='#617a6040';ctx.beginPath();ctx.ellipse(x+rnd()*width,z+rnd(),.03+rnd()*.15,.052,rnd()*pi,0,tau);ctx.fill();
          }
        }
      }
      ctx.restore();
      for(const [x,z,r] of [[dais.x,dais.z,1.56],[-6.5,5.7,1.9],[-6.25,1.6,1.16],[-6.6,10,1.54],[0,0,2.15]]){
        const ao=ctx.createRadialGradient(x,z,0,x,z,r);
        ao.addColorStop(0,'#183034ac');ao.addColorStop(.52,'#243c3f51');ao.addColorStop(1,'#253a3400');
        ctx.fillStyle=ao;ctx.fillRect(x-r,z-r,r*2,r*2);
      }
      for(let i=0;i<55000;i++){ctx.fillStyle=i%2?'#ffffff21':'#3a645a18';ctx.fillRect(rnd()*15-7.5,rnd()*24-10,.022,.022)}
      // Angular stone aggregate gives highlights and shadows different detail at close range.
      let grit=93453;
      const chip=()=>((grit=Math.imul(grit,1664525)+1013904223>>>0)/4294967296);
      const stones=['#344c4560','#65574a39','#fffae78c','#516b603e','#e9e5cf9c'];
      for(let i=0;i<12700;i++){
        const x=chip()*15-7.5,z=chip()*24-10,size=.009+.044*chip()**2;
        ctx.fillStyle=stones[i%stones.length];
        ctx.beginPath();ctx.moveTo(x-size,z);ctx.lineTo(x+.15*size,z-size);
        ctx.lineTo(x+size,z+.28*size);ctx.lineTo(x+.24*size,z+.84*size);ctx.fill();
      }
    });
    const terrazzo=new T.MeshPhongMaterial({map:tile,shininess:26,specular:'#5e6c6c'});
    const slab=new T.Shape();slab.moveTo(-7.5,-10);slab.lineTo(7.5,-10);slab.lineTo(7.5,14);slab.lineTo(-7.5,14);slab.closePath();
    const voidPath=new T.Path();voidPath.absellipse(0,hole.center,hole.x,hole.z,0,tau,true);slab.holes.push(voidPath);
    const balcony=new T.ExtrudeGeometry(slab,{depth:.22,bevelEnabled:false,curveSegments:28}).rotateX(pi/2);
    const top=new T.ShapeGeometry(slab,28);
    const pos=top.attributes.position;
    for(let i=0;i<pos.count;i++)top.attributes.uv.setXY(i,(pos.getX(i)+7.5)/15,1-(pos.getY(i)+10)/24);
    top.rotateX(pi/2);

    // ShapeGeometry fronts face down after the x rotation.
    terrazzo.side=T.DoubleSide;
    const bottom=new T.Mesh(new T.PlaneGeometry(15,24),terrazzo);
    bottom.rotation.x=-pi/2;bottom.position.set(0,-.008,2);root.add(bottom);
    const back=new T.Group();root.add(back);
    const arch=new T.Shape();
    arch.moveTo(-1.86,0);arch.lineTo(-1.86,1.55);arch.lineTo(1.86,1.55);arch.lineTo(1.86,0);
    for(let i=0;i<=16;i++)arch.lineTo(1.86*cos(i*pi/16),1.37*sin(i*pi/16));
    const spandrel=new T.ExtrudeGeometry(arch,{depth:.32,bevelEnabled:false});
    const wedge=new T.Shape();
    wedge.absarc(0,0,3.78,-pi/steps,pi/steps,false);wedge.absarc(0,0,2.17,pi/steps,-pi/steps,true);wedge.closePath();
    const tread=new T.ExtrudeGeometry(wedge,{depth:.14,bevelEnabled:false,curveSegments:2}).rotateX(-pi/2);
    // Continuous helical soffit below the stone treads, with a fine reveal at the rim.
    function ribbon(r1,r2,y1,y2){
      const v=[],indices=[];
      for(let i=0;i<=steps*2;i++){
        const f=i/(steps*2),a=tau*f-pi/steps;
        v.push(r1*sin(a),H*f+y1,r1*cos(a),r2*sin(a),H*f+y2,r2*cos(a));
        const j=i*2;if(i)indices.push(j-2,j-1,j,j-1,j+1,j);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals();return g;
    }
    const helix=[ribbon(2.155,3.79,-.32,-.32),ribbon(3.79,3.79,-.32,.016),ribbon(2.155,2.155,-.32,.016)];
    const plaster=new T.MeshLambertMaterial({side:T.DoubleSide});
    function helixPoint(a,r,y){return [r*sin(a),y,axis+r*cos(a)]}
    function windows(y){
      for(let j=0;j<6;j++){
        const z=-8+4*j;
        shape(spandrel,ivory,-7.57,y+1.88,z,1,1,1,pi/2);
        box(stone,-7.45,y+.14,z,.52,.3,4);
        box(ivory,-7.43,y+1.7,z-2,.54,3.44,.32);
        box(jade,-7.41,y+1.88,z,.08,.048,3.76);
        for(const a of [-.65,.65])box(iron,-7.42,y+1.69,z+a,.066,2.84,.047);
        for(let i=0;i<12;i++){
          const at=n=>[-7.26,y+1.88+1.364*sin(n*pi/12),z+1.86*cos(n*pi/12)];
          rod(at(i),at(i+1),.034,jade,cube);
        }
        box(ivory,7.48,y+1.73,z,.24,3.47,4.02);
        box(stone,7.29,y+1.6,z-1.71,.4,3.36,.48);
        box(iron,7.31,y+1.22,z,.16,2.49,1.54);
        box(jade,7.2,y+1.19,z,.09,2.31,1.36);
        box('#b2c8bf',7.14,y+1.65,z,.052,.85,1.04);
        for(const a of [-.55,.55])box(ash,7.11,y+1.18,z+a,.04,2.20,.042);
        for(const h of [.15,.95,2.23])box(ash,7.11,y+h,z,.04,.038,1.13);
        box(bronze,7.07,y+.96,z+.49,.13,.047,.17);
        box(bronze,7.045,y+2.06,z-1.71,.15,.88,.19);
        box('#fff1c7',6.96,y+2.06,z-1.71,.08,.72,.15,0,lit);
      }
      for(let j=-2;j<=2;j++){
        shape(spandrel,ivory,j*3,y+1.88,-10,.81);
        box(ivory,j*3-1.5,y+1.7,-9.83,.29,3.46,.45);
        box(jade,j*3,y+1.77,-9.85,3,.05,.08);
        box(jade,j*3,y+1.65,-9.85,.07,3.24,.08);
      }
      box(stone,0,y+.18,-9.84,15,.36,.46);
      for(const a of [-1,1])box(ivory,a*4.6,y+1.72,14,5.93,3.46,.28);
    }
    const sprig=new T.OctahedronGeometry(),growth={value:0};
    const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const stems=new T.MeshLambertMaterial();
    stems.onBeforeCompile=shader=>{
      shader.uniforms.growth=growth;
      shader.vertexShader='uniform float growth;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float tip=(position.y+1.)*.5;
        float unfolding=.91+.09*sin(growth*.31+instanceMatrix[3].y*.91);
        transformed.y=-1.+(position.y+1.)*unfolding;
        transformed.x+=tip*tip*.068*sin(growth*.6+instanceMatrix[3].z*3.);
      `);
    };
    for(let level=0;level<6;level++){
      const y=level*H;windows(y);
      for(const g of helix)shape(g,ivory,0,y,axis,1,1,1,0,plaster);
      for(let i=0;i<steps;i++){
        const a=tau*i/steps,b=tau*(i+1)/steps,h=y+i*H/steps;
        shape(tread,'#d4d6cd',0,h-.14,axis,1,1,1,a-pi/2);
        for(const r of [2.2,3.75]){
          const pt=helixPoint(a,r,h+1);
          rod(helixPoint(a,r,h),pt,.032,iron,cube);
          rod(pt,helixPoint(b,r,h+1+H/steps),.044,bronze);
        }
      }
      if(!level)flush(root);
      {
        shape(balcony,ivory,0,y-.009,0);
        shape(top,'white',0,y,0,1,1,1,0,terrazzo);
        box(stone,0,y-.1,1.03,1.85,.2,3.92);
        box(ivory,0,y-.11,14,3.4,3.65,.24);
        for(let i=0;i<58;i++){
          const point=(k,h)=>{const a=.18+(tau-.36)*k/57;return [hole.x*sin(a),y+h,hole.center+hole.z*cos(a)]};
          rod(point(i,0),point(i,.96),.038,iron,cube);
          if(i)rod(point(i-1,.96),point(i,.96),.058,bronze,cube);
        }
        for(const s of [-1,1])for(let i=0;i<9;i++){
          box(iron,s*.91,y+.46,-.57+i*.41,.029,.92,.032);
          if(!i)box(bronze,s*.91,y+.96,1.07,.055,.063,3.4);
        }
      }
      if(!level)flush(back);
      // Window seats, built-in shelves and an inlaid stone island.
      shape(circle,ivory,-6.2,y+.31,1.6,.33,.62,.33);
      shape(circle,ash,-6.2,y+.581,1.6,.351,.057,.351);
      shape(circle,'#5d6352',-6.2,y+.612,1.6,.314,.026,.314);
      const height=.86+Math.min(level,4)*.061;
      for(let i=0;i<12;i++){
        const a=i*2.4;
        dummy.position.set(-6.2+.17*sin(a),y+.81+(i%3)*.07,1.6+.17*cos(a));
        dummy.scale.set(.072+.013*(i%3),.37*height,.029);dummy.rotation.set(.42+i*.063,a,0,'YXZ');
        put(sprig,['#6a8668','#93a874','#496e61'][i%3],stems);
      }
      box('#75918b',-6.57,y+.48,5.7,.76,.21,2.46);
      box(jade,-6.87,y+.76,5.7,.15,.56,2.46);
      for(const v of [4.71,6.69])box(bronze,-6.57,y+.22,v,.62,.44,.07);
      for(let i=0;i<4;i++)box(bronze,-6.68,y+.08+i*.46,10,.7,.065,1.92);
      for(let i=0;i<39;i++)box([jade,bronze,ivory,'#ad7871'][i%4],-6.61,y+.29+.46*Math.floor(i/13),9.19+(i%13)*.134,.49,.33+rnd()*.064,.109);
      shape(circle,'#6d8981',dais.x,y+.105,dais.z,.88,.21,.88);
      shape(circle,bronze,dais.x,y+.23,dais.z,.91,.052,.91);
      shape(circle,ivory,dais.x,y+.285,dais.z,.91,.068,.91);
    }
    // Shade the wall feet and ceiling junctions in each recycled storey.
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 room;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nroom=(instanceMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 room;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float y=mod(room.y,${H});
        float cove=smoothstep(0.,.63,min(y,${H}-y));
        float wall=smoothstep(5.9,7.3,abs(room.x));
        float shade=1.-wall*(.31-.31*cove);
        // Flush brass inlays and edge mouldings share the wall's draw call.
        float z=abs(mod(room.z+2.,4.)-2.);
        float panel=max(z-.51,abs(y-1.65)-.42);
        float inset=max(z-.51,abs(y-.68)-.36);
        float jamb=min(abs(panel),abs(inset));
        float width=max(fwidth(jamb),.003);
        float frame=1.-smoothstep(.009,.009+width,jamb);
        float door=smoothstep(7.,7.09,room.x)*(1.-smoothstep(7.22,7.32,room.x));
        outgoingLight=mix(outgoingLight,vec3(.36,.22,.093),door*frame*.82);
        float lip=1.-smoothstep(.005,.017+fwidth(y),abs(y-.275));
        outgoingLight+=vec3(.19,.12,.052)*lip*smoothstep(7.13,7.24,-room.x);
        float glow=length(vec2(mod(room.z+11.71,4.)-2.,y-2.06));
        outgoingLight=outgoingLight*shade+vec3(.41,.245,.105)*smoothstep(6.7,7.,room.x)*exp(-glow*3.1);
        #include <opaque_fragment>`);
    };
    function flush(target){
      for(const {g,m,data} of batches.values()){
        const mesh=new T.InstancedMesh(g,m,data.length);
        data.forEach(([mx,c],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,c)});
        mesh.computeBoundingSphere();target.add(mesh);
      }
      batches.clear();
    }
    flush(root);
    // Woodland stays at ground level as the gallery climbs into cloud.
    const crown=paint(256,256,c=>{
      for(let j=0;j<65;j++){
        const a=rnd()*tau,r=Math.sqrt(rnd())*88;
        for(let k=0;k<60;k++){
          c.fillStyle=['#417257','#749458','#95b266','#b4c581','#66885b'][Math.floor(rnd()*5)];
          c.beginPath();c.ellipse(128+r*sin(a)+rnd()*48-24,128+r*cos(a)+rnd()*48-24,3+rnd()*6,2+rnd()*3,rnd()*pi,0,tau);c.fill();
        }
      }
    });
    const leaves=new T.MeshBasicMaterial({map:crown,alphaTest:.38,side:T.DoubleSide});
    const pane=new T.PlaneGeometry();
    for(let i=0;i<96;i++){
      const x=i<52?-9-rnd()*13:rnd()*28-14,z=i<52?-17+rnd()*37:-12-rnd()*12;
      const h=5+rnd()*14;
      rod([x,-2,z],[x+.46,h,z],.09+rnd()*.15,'#6a6351');
      for(let k=0;k<4;k++){
        const bx=x+rnd()*4-2,bz=z+rnd()*4-2,by=h-k*1.32;
        rod([x+.33,by-2,z],[bx,by,bz],.044,'#706958');
        shape(pane,'white',bx,by,bz,4+rnd()*3,3.85,1,i<52?pi/2+rnd()-.5:rnd()-.5,leaves);
      }
    }
    box('#8baf77',0,-.45,0,68,.28,66);
    flush(scene);
    const shade=paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#30230fc0');g.addColorStop(1,'#30230f00');c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const shadow=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.52,depthWrite:false});
    for(let i=0;i<6;i++){
      const patch=new T.Mesh(pane,shadow);patch.rotation.x=-pi/2;
      patch.position.set(dais.x,i*H+.326,dais.z);patch.scale.set(1.44,1.44,1);root.add(patch);
    }
    // One specimen of each kind is reused, never allocate on a landing.
    const colors=new Map();
    function part(parent,g,c,x=0,y=0,z=0,w=1,h=1,d=1){
      if(!colors.has(c))colors.set(c,new T.MeshPhongMaterial({color:c,shininess:42,specular:'#556162'}));
      const mesh=new T.Mesh(g,colors.get(c));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
    }
    const ball=(p,c,x,y,z,r)=>part(p,sphere,c,x,y,z,r,r,r);
    const specimen=()=>{const object=new T.Group();root.add(object);return object};
    const blade=new T.OctahedronGeometry(),ring=new T.TorusGeometry(1,.023,5,48);
    function integral(){
      const object=specimen(),grass=new T.Group();object.add(grass);
      const carpet=part(object,circle,'#709445',0,.045,0,.817,.09,.817);
      const blades=new T.InstancedMesh(blade,mat,390);grass.add(blades);
      for(let i=0;i<390;i++){
        const a=rnd()*tau,r=.76*Math.sqrt(rnd()),h=.08+rnd()*.108;
        dummy.position.set(sin(a)*r,h*.8,cos(a)*r);dummy.scale.set(.025,h,.013);
        dummy.rotation.set(rnd()-.5,rnd()*pi,rnd()-.5);dummy.updateMatrix();
        blades.setMatrixAt(i,dummy.matrix);blades.setColorAt(i,new T.Color(i%2?'#739847':'#b2cd65'));
      }
      grass.position.y=carpet.position.y;
      const body=new T.Group();object.add(body);
      const path=new T.CatmullRomCurve3([[.47,1.47],[.37,1.6],[.18,1.5],[.083,.99],[-.045,.38],[-.15,.085],[-.34,.01],[-.47,.12]].map(([x,y])=>new T.Vector3(x,y,0)));
      const ink='#104b49';
      part(body,new T.TubeGeometry(path,56,.079,10,false),ink);
      ball(body,ink,.47,1.47,0,.093);
      const muzzle=ball(body,ink,-.47,.12,0,.116);
      for(const s of [-1,1]){
        ball(body,ivory,-.46,.153,s*.095,.038);
        ball(body,iron,-.472,.159,s*.126,.017);
        part(body,blade,bronze,-.388,.235,s*.045,.044,.088,.03).rotation.z=-.45;
      }
      const bite=part(body,blade,'#91b542',-.593,.083,0,.12,.022,.027);
      return {object,tick(t){
        const {bend,grass:g}=graze(t);
        grass.scale.y=g;body.position.y=.58-.52*bend+.025*sin(14*t)*bend;
        body.rotation.z=.126*bend;body.rotation.y=.22*sin(t);
        bite.visible=g<.7;bite.rotation.z=.4*sin(16*t);
        muzzle.scale.y=.116+.012*sin(16*t)*bend;
      }};
    }
    function pineapple(){
      const object=specimen();
      const scales=new T.InstancedMesh(blade,new T.MeshPhongMaterial({shininess:14}),90);
      object.add(scales);
      part(object,sphere,'#ad5d19',0,0,0,.39,.594,.39);
      for(let j=0;j<9;j++)for(let i=0;i<10;i++){
        const a=tau*(i+.5*(j%2))/10,y=(j-4)*.125,r=.392*Math.sqrt(1-y*y/.38);
        dummy.position.set(r*sin(a),y,r*cos(a));
        dummy.scale.set(.145,.14,.084);dummy.rotation.set(0,a,0);dummy.updateMatrix();
        scales.setMatrixAt(j*10+i,dummy.matrix);
        scales.setColorAt(j*10+i,new T.Color(j%2?'#f7aa28':'#ef9220'));
      }
      for(let i=0;i<19;i++){
        const a=i*2.4,s=.16+i*.047;
        part(object,blade,i%2?'#327656':'#79a849',.26*sin(a)*s,.77-.17*s,.26*cos(a)*s,.099,.37,.053).rotation.set(s,a,0,'YXZ');
      }
      return {object,tick(t){object.position.y=1.13+.16*sin(t*1.35);object.rotation.set(.106*sin(t),t*.44,.11)}};
    }
    function molecule(water){
      const object=specimen(),links=[];
      ball(object,water?'#d44436':'#30404b',0,0,0,.35);
      const a=52.25*pi/180;
      const dirs=water?[[sin(a),-cos(a),0],[-sin(a),-cos(a),0]]:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
      for(const v of dirs){
        const dir=new T.Vector3(...v).normalize();
        const bond=part(object,twig,'#b1b5ad',0,0,0,.053,1,.053);
        bond.quaternion.setFromUnitVectors(up,dir);
        links.push({dir,bond,h:ball(object,'#fff9df',0,0,0,.205)});
      }
      return {object,tick(t){
        object.position.y=1.21;object.rotation.set(.23,t*.41,.24*sin(t));
        links.forEach(({dir,bond,h},i)=>{
          const len=.734+.048*sin(4*t+i*pi);
          h.position.copy(dir).multiplyScalar(len);bond.position.copy(h.position).multiplyScalar(.5);bond.scale.y=len;
        });
      }};
    }
    function atom(){
      const object=specimen(),dots=[];
      for(let i=0;i<7;i++)ball(object,i%2?'#dc7048':jade,.128*sin(i*2),.126*cos(i*2),.115*sin(i*5),.15);
      for(let i=0;i<3;i++){
        const orbit=part(object,ring,bronze,0,0,0,.85,.85,.85);
        orbit.rotation.set(.59,.58+i*pi/3,.4*i);
        dots.push(ball(orbit,'#187b94',0,0,0,.091));
      }
      return {object,tick(t){
        object.position.y=1.14;object.rotation.y=.24*t;
        dots.forEach((d,i)=>d.position.set(cos(t*1.83+i*2),sin(t*1.83+i*2),0));
      }};
    }
    function rain(){
      const object=specimen(),drops=[];
      for(let i=0;i<11;i++)ball(object,'#edf7fc',.51*cos(2.4*i),1.69+.13*sin(i*4),.34*sin(2.4*i),.25+rnd()*.14);
      for(let i=0;i<21;i++)drops.push(part(object,blade,'#388aa2',rnd()-.5,0,rnd()-.5,.029,.095,.029));
      return {object,tick(t){drops.forEach((d,i)=>d.position.y=.105+1.49*((i*.618+t*.52)%1));object.rotation.y=t*.18}};
    }
    function clock(){
      const object=specimen();
      part(object,circle,bronze,0,0,0,.764,.17,.764).rotation.x=pi/2;
      part(object,circle,ivory,0,0,0,.69,.2,.69).rotation.x=pi/2;
      const hands=[];
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        part(object,cube,iron,.58*sin(a),.58*cos(a),.106,.03,.114,.015).rotation.z=-a;
      }
      for(let j=0;j<2;j++)hands.push(part(object,cube,j?iron:'#bf5926',0,0,.125+.024*j,.044,j?.38:.55,.025));
      return {object,tick(t){
        object.position.y=1.13;object.rotation.y=.36*sin(t*.5);
        hands.forEach((p,i)=>{const a=i?t/12:t;p.rotation.z=a;p.position.set(-.42*p.scale.y*sin(a),.42*p.scale.y*cos(a),p.position.z)});
      }};
    }
    function moon(){
      const object=specimen(),s=new T.Shape();
      s.absarc(0,0,.69,.89,2*pi-.89,false);
      s.absarc(.49,0,.54,-1.67,1.67,true);
      part(object,new T.ExtrudeGeometry(s,{depth:.126,bevelSize:.018,bevelThickness:.024,curveSegments:16}),'#f7be54');
      for(let i=0;i<5;i++)part(object,blade,jade,.13+i*.08,.46+.063*i,.06,.066,.19,.043).rotation.z=i*.46-.83;
      return {object,tick(t){object.position.y=1.1+.12*sin(t);object.rotation.z=.28*sin(t*.6)}};
    }
    const collection=[integral(),pineapple(),molecule(true),atom(),rain(),clock(),molecule(false),moon()];
    let first=0;
    function sync(start){
      first=start;root.position.y=start*H;bottom.visible=start===0;back.visible=start>0;
      for(const {object} of collection)object.visible=false;
      for(let i=0;i<6;i++){
        const {object}=collection[itemAt(start+i)];
        object.position.x=dais.x;object.position.z=dais.z;
      }
    }
    function update(time,progress){
      growth.value=reducedMotion?.matches?0:time;
      for(let i=0;i<6;i++){
        const level=first+i,{object,tick}=collection[itemAt(level)];
        object.visible=Math.abs(level-progress)<1.53;
        if(!object.visible)continue;
        object.position.y=0;
        tick(time+level*.74);
        object.position.y+=i*H+.32;
      }
    }
    return {sync,blocked,update,title:level=>exhibits[itemAt(level)]};
  }
  window.feFloors=Object.freeze({create,blocked,graze,itemAt,exhibits});
})();
