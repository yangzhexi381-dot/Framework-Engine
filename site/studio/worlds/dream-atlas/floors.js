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
  // Each lap has a different depth. The food slows down at the bite and the
  // antiderivative leaves from the animal's mouth before the next chase.
  const menu=[
    ['sin x','−cos x + C'],['cos x','sin x + C'],['sec² x','tan x + C'],
    ['sin 2x','−½ cos 2x + C'],['eˣ','eˣ + C'],['2x','x² + C']
  ];
  function hunt(t,level,i){
    const u=Math.max(0,t)/(5.6+i*.48)+i*.34+level*.19;
    const turn=Math.floor(u),f=u-turn,dir=turn%2?-1:1;
    const bite=Math.max(0,1-Math.abs(f-.76)*8);
    const meal=menu[(turn+2*i+level)%menu.length];
    const done=f>=.76;
    const span=3.81+.49*sin(2.12*u+level);
    const z=[6.22,8.04,11.95][i]+.5*sin(u*4.3+i+level)+.24*sin(7.16*u);
    const yaw=(dir>0?pi:0)+dir*pi*.5*(1-Math.min(1,f*8,(1-f)*8));
    return {x:-dir*span*cos(pi*f),z,yaw,
      dir,bite,done,rise:f-.76,label:meal[done?1:0],size:done?Math.min(1,(f-.76)*20,(1-f)*12):Math.min(1,f*9,(.76-f)*10),
      lead:done?.38: .4+1.06*Math.min(1,(.76-f)*3.7)};
  }
  function drift(t,level,i){
    const a=t*(.52+i*.039)+level*2.39+i*1.75+.4*sin(t*.84+i);
    if(i<2)return {x:(i?1:-1)*(4.57+.55*sin(2.17*a)),z:7.95+4.18*cos(a)};
    if(i===2)return {x:3.8*sin(a),z:8.36+2.91*cos(a*.74)};
    return {x:2.96+1.68*cos(a*.73),z:4.16+.56*sin(a*1.67)};
  }
  // Four disciplines per landing. Within each discipline the syllabus cycles independently.
  const courses=[
    [
      ['有机化学 · 背面进攻','HO⁻ + CH₃Br → CH₃OH + Br⁻','SN2 请走后门，正门是离去基团专用通道。'],
      ['有机化学 · 消去反应','BrCH₂CH₃ + OH⁻ → C₂H₄ + H₂O + Br⁻','醇碱加热，E2 双人操请优先反式共平面。'],
      ['有机化学 · 狄尔斯–阿尔德','C₄H₆ + C₂H₄ → C₆H₁₀','丁二烯请先摆好 s-cis，乙烯只带了两把椅子。'],
      ['有机化学 · 格氏试剂','RMgBr + H₂O → RH + MgBrOH','水分子路过，今天的碳碳键就不接了。']
    ],[
      ['结构化学 · 苯环合租','C₆H₆    Π₆⁶','六个 π 电子合租一圈，谢绝固定座位。'],
      ['结构化学 · 烯丙基','CH₂=CH–CH₂⁺    Π₃²','三个碳两张饭票，正电荷拒绝独自背锅。'],
      ['结构化学 · 丁二烯','CH₂=CH–CH=CH₂    Π₄⁴','四个 p 轨道排练大 π 键，中间那根也有戏份。']
    ],[
      ['前线轨道 · 招聘会','HOMO  →  LUMO','一方有电子，一方有空位。还得看对称性。'],
      ['前线轨道 · 乙烯','π  HOMO     /     π*  LUMO','反键轨道在两碳之间多划了一条禁停线。'],
      ['前线轨道 · 颜色声明','ψ   ↔   −ψ       |ψ|² 不变','红蓝代表相位符号，请勿按正负电荷分班。']
    ],[
      ['量子力学 · 哈密顿点名','Ĥψ = Eψ','本征态答到，出来还是自己，只是乘了个 E。'],
      ['量子力学 · 排队事故','[x̂, p̂ₓ] = iℏ','先量位置还是先量动量？这两位不肯换班。'],
      ['量子力学 · 归一化','∫ |ψ|² dτ = 1','全空间查寝，概率加起来只能有一个人。'],
      ['量子力学 · 箱中粒子','Eₙ = n²h² / (8mL²)','无限深势阱不设零楼，基态也得交动能。'],
      ['量子力学 · 时间演化','iℏ ∂ψ/∂t = Ĥψ','薛定谔催更了，哈密顿算符负责推进剧情。']
    ]
  ];
  const lesson=(level,k)=>courses[k][level%courses[k].length];
  function floorWeight(progress){
    return Math.max(0,1-4*Math.abs(progress-Math.round(progress)));
  }
  function reflectionScale(w,h,low){
    return Math.min(.52,(low?320:768)/Math.max(1,w,h));
  }
  function create(T,scene,H,axis,steps){
    let seed=421;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const root=new T.Group();scene.add(root);
    scene.background=new T.Color('#d8efef');
    scene.fog=new T.FogExp2('#ffeac4',.019);
    const sun=new T.DirectionalLight('#ffe8bd',2.58);
    sun.position.set(-10,3.15,-3.3);
    scene.add(sun,new T.HemisphereLight('#deebff','#ac9480',1.04));
    const ivory='#eee9db',jade='#315f56',bronze='#b97b41',iron='#344c49',stone='#afa496',ash='#bcae94';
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
      ctx.save();ctx.globalAlpha=.19;ctx.transform(1,.33,0,1,0,0);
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
    // One rough reflection shared by all stone tiles on the occupied floor.
    // Reflect before the main pass so the mirror cannot sample its own target.
    const mirror=new T.PerspectiveCamera(),frame=new T.WebGLRenderTarget(1,1);
    frame.texture.generateMipmaps=true;
    frame.texture.minFilter=T.LinearMipmapLinearFilter;
    const flip=new T.Vector3(-1,1,1),size=new T.Vector2(),clip=new T.Plane();
    const plane=new T.Vector4(),corner=new T.Vector4(),previous=new T.Matrix4();
    const floorY={value:0},projection={value:new T.Matrix4()},shine={value:0};
    const clockTime={value:0};
    const touch=window.matchMedia?.('(pointer:coarse)');
    let lastTime=-1,lastShadow=-1,lastFloor=-1,low=false;
    mirror.matrixAutoUpdate=false;
    terrazzo.addEventListener('dispose',()=>{frame.dispose();mask.dispose()});
    // Soft occlusion mask for moving objects. Project each sample along
    // the same direction as the transoms, then widen its penumbra by height.
    const mask=paint(768,640,()=>{});
    mask.generateMipmaps=false;mask.minFilter=T.LinearFilter;
    const ink=mask.image.getContext('2d');
    const shadowPoint=new T.Vector3();
    function cast(body,index){
      body.updateMatrix();
      function sample(x,y,z,r){
        const p=shadowPoint.set(x,y,z).applyMatrix4(body.matrix);
        const radius=r+Math.max(0,p.y)*.085;
        const px=p.x+p.y/.315,pz=p.z+p.y*.33/.315;
        if(px>7.5+radius||pz>14+radius)return;
        const gradient=ink.createRadialGradient(px,pz,0,px,pz,radius);
        gradient.addColorStop(0,'#fff');gradient.addColorStop(r/radius*.7,'#ffffffc0');
        gradient.addColorStop(1,'#ffffff00');ink.fillStyle=gradient;
        ink.fillRect(px-radius,pz-radius,2*radius,2*radius);
      }
      if(index<3){
        for(let k=0;k<=42;k++){
          const a=profile[k];sample(a.x,a.y,0,.094);
        }
      }else{
        for(let k=-3;k<=3;k++)sample(0,.157*k,0,.42-.019*k*k);
        if(index<6)for(let k=-1;k<=1;k++)sample(.22*k,.72,0,.16);
      }
    }
    const prepare=scene.onBeforeRender;
    scene.onBeforeRender=function(renderer,world,camera,...args){
      if(camera===mirror)return;
      prepare?.call(this,renderer,world,camera,...args);
      if(!camera.isPerspectiveCamera||shine.value<=0)return;
      const y=floorY.value;
      if(camera.position.y<=y+.05)return;
      renderer.getDrawingBufferSize(size);
      const ratio=reflectionScale(size.x,size.y,low);
      const w=Math.max(1,Math.round(size.x*ratio)),h=Math.max(1,Math.round(size.y*ratio));
      if(clockTime.value-lastTime<(low?1/18:1/36)&&previous.equals(camera.matrixWorld)&&
        w===frame.width&&h===frame.height)return;
      lastTime=clockTime.value;previous.copy(camera.matrixWorld);frame.setSize(w,h);
      mirror.matrix.makeScale(1,-1,1).multiply(camera.matrixWorld);
      mirror.matrix.elements[13]+=2*y;
      mirror.matrix.scale(flip);mirror.updateMatrixWorld(true);
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      const e=mirror.projectionMatrix.elements;
      clip.normal.set(0,1,0);clip.constant=-y-.019;
      clip.applyMatrix4(mirror.matrixWorldInverse);
      plane.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
      corner.set((Math.sign(plane.x)+e[8])/e[0],(Math.sign(plane.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
      plane.multiplyScalar(2/plane.dot(corner));
      e[2]=plane.x;e[6]=plane.y;e[10]=plane.z+1;e[14]=plane.w;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      projection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const target=renderer.getRenderTarget();
      terrazzo.visible=false;
      try{
        renderer.setRenderTarget(frame);renderer.clear();renderer.render(world,mirror);
      }finally{
        renderer.setRenderTarget(target);terrazzo.visible=true;
      }
    };
    terrazzo.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{floorY,projection,shine,clockTime,castMask:{value:mask},polish:{value:frame.texture}});
      shader.vertexShader='varying vec3 stonePos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 slabPoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          slabPoint=instanceMatrix*slabPoint;
        #endif
        stonePos=(modelMatrix*slabPoint).xyz;`);
      shader.fragmentShader=`varying vec3 stonePos;
        uniform sampler2D polish,castMask;
        uniform mat4 projection;
        uniform float floorY,shine,clockTime;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 sight=normalize(stonePos-cameraPosition);
        float u=stonePos.x+7.38;
        vec2 p=stonePos.xz;
        vec2 local=abs(fract(p/1.5+.5)-.5)*1.5;
        float lip=max(local.x,local.y);
        float edge=smoothstep(0.,1.7,7.43-abs(p.x));
        float z=abs(mod(p.y-u*.33+2.,4.)-2.);
        float patchLight=(1.-smoothstep(1.74,1.91,z))*smoothstep(.018,.092,abs(z-.65));
        float sill=u*.315;
        patchLight*=smoothstep(.2,.36,sill)*(1.-smoothstep(1.81,1.95,sill)*smoothstep(1.67,1.89,length(vec2(z,(sill-1.88)*1.35))));
        patchLight*=smoothstep(.015,.09,abs(sill-1.88));
        vec2 wind=p+vec2(.05,.07)*sin(clockTime*.76+p.y);
        float canopy=sin(dot(wind,vec2(3.,7.))+sin(wind.x*8.))+sin(dot(wind,vec2(11.,-4.)))+.45*sin(wind.y*23.);
        patchLight*=.42+.58*smoothstep(-1.5,.45,canopy);
        float island=length((p-vec2(-.79,4.15))*vec2(.76,1.));
        patchLight*=smoothstep(.89,1.13,island);
        vec2 maskUV=vec2((p.x+7.5)/15.,(14.-p.y)/24.);
        float occ=texture2D(castMask,maskUV).a*shine*(1.-smoothstep(.01,.04,abs(stonePos.y-floorY)));
        patchLight*=1.-occ*.84;
        float stone=diffuseColor.g;
        outgoingLight*=mix(.29,.52,edge)*vec3(.81,.92,1.);
        outgoingLight+=vec3(1.34,.93,.47)*stone*patchLight;
        outgoingLight*=1.-occ*.14;
        float rail=abs(abs(p.x)-4.62);
        float brass=1.-smoothstep(.007,.018+fwidth(rail),min(rail,abs(rail-.088)));
        outgoingLight=mix(outgoingLight,vec3(.59,.34,.11),brass*.76);
        vec4 projected=projection*vec4(stonePos,1.);
        vec2 uv=.5+.5*projected.xy/max(.001,projected.w);
        float angle=1.-abs(sight.y);
        float coat=shine*(1.-smoothstep(.01,.04,abs(stonePos.y-floorY)))*(.13+.49*pow(angle,3.));
        uv+=.0016*sin(p*16.+sin(p.yx*8.))+.0012*(stone-.5);
        vec3 reflected=textureLod(polish,clamp(uv,.005,.995),1.25+1.6*angle).rgb;
        outgoingLight=mix(outgoingLight,reflected,coat*(1.-smoothstep(.731,.75,lip)*.7));
        #include <opaque_fragment>`);
    };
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
    // Curved, folded blades with a central ridge catch the rim light.
    function leafBlade(){
      const points=[],faces=[];
      for(let j=0;j<=6;j++){
        const f=j/6,w=.013+Math.pow(sin(pi*f),.72)*(1.16-.32*f);
        for(const side of [-1,0,1])
          points.push(w*side,2*f-1,.68*f*f-.24*Math.abs(side)*w);
        const k=3*j;
        if(j)for(const n of [k,k+1])faces.push(n-3,n-2,n,n-2,n+1,n);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setIndex(faces);g.computeVertexNormals();return g;
    }
    const sprig=leafBlade(),growth={value:0};
    // Window transoms and trailing vines share a cutout atlas across all levels.
    const transom=paint(1024,512,(c,w,h)=>{
      c.translate(w/2,h-3);c.scale(1,-.94);
      c.beginPath();c.arc(0,0,506,0,pi);c.clip();
      c.lineWidth=9;c.strokeStyle='#493926';
      for(let k=0;k<16;k++){
        c.rotate(pi/16);
        c.beginPath();c.moveTo(0,0);c.arc(0,0,506,-pi/16,0);c.closePath();
        c.fillStyle=k%2?'#c6dfbc9c':'#fdd18aab';c.fill();c.stroke();
        c.beginPath();c.ellipse(364,-36,108,26,-.098,0,tau);
        c.fillStyle=k%2?'#487667':'#cc8740';c.fill();c.stroke();
      }
      for(const r of [162,173,482,502]){
        c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
      }
    });
    const ivy=paint(1024,512,c=>{
      for(let i=0;i<42;i++){
        const x=rnd()*1024,len=55+410*rnd()**2,lean=rnd()*118-59;
        for(let k=0;k<len;k+=10){
          const a=x+lean*k/len+12*sin(k*.021+i);
          c.strokeStyle='#445736';c.lineWidth=2;
          c.beginPath();c.moveTo(a,k);c.lineTo(a+lean*10/len+2.5*cos(k*.021+i),k+11);c.stroke();
          c.save();c.translate(a,k);c.rotate((k%20?1:-1)*(.45+rnd()));
          const l=22+rnd()*18;
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-18,3,-10,l*.86,0,l);
          c.bezierCurveTo(9,l*.85,19,0,0,0);
          c.fillStyle=['#8eaa4d','#506c35','#446440','#aec45b','#d4d875'][Math.floor(rnd()*5)];
          c.fill();c.beginPath();c.moveTo(0,0);c.lineTo(0,l*.89);
          c.strokeStyle='#fef5c581';c.lineWidth=1.4;c.stroke();c.restore();
        }
      }
    });
    const hanging=new T.MeshBasicMaterial({map:ivy,side:T.DoubleSide,alphaTest:.39});
    const enamel=new T.MeshBasicMaterial({map:transom,transparent:true,side:T.DoubleSide,depthWrite:false});
    const panelPlane=new T.PlaneGeometry();
    function gallery(y){
      for(let j=0;j<6;j++){
        const z=-8+4*j;
        shape(panelPlane,'white',-7.32,y+2.565,z,3.68,1.376,1,pi/2,enamel);
        const h=1.12+.38*cos(j*4+y);
        shape(panelPlane,'white',-6.85,y+3.13-h*.5,z-1.72,1.72,h,1,1.43+.19*sin(j*3),hanging);
        box('#264339',-7.07,y+3.13,z-1.68,.49,.16,1.21);
        box(bronze,-6.81,y+3.13,z-1.68,.036,.054,1.24);
        for(const s of [-1,1]){
          box(iron,7.08,y+1.22,z+s*.86,.21,2.45,.103);
          box(bronze,6.963,y+1.22,z+s*.86,.043,2.46,.026);
        }
        box(iron,7.04,y+2.51,z,.28,.17,1.96);
        box(bronze,6.89,y+2.51,z,.03,.043,1.93);
      }
    }

    const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const border=paint(1024,128,(c,w,h)=>{
      c.fillStyle='#24423e';c.fillRect(0,0,w,h);c.strokeStyle='#b78646';
      c.lineWidth=3;
      for(let k=0;k<16;k++){
        c.save();c.translate(64*k+32,64);
        c.beginPath();c.moveTo(-32,0);c.lineTo(0,42);c.lineTo(32,0);c.lineTo(0,-42);c.closePath();c.stroke();
        c.fillStyle='#e7c07e';c.beginPath();c.ellipse(0,0,6,17,0,0,tau);c.fill();c.restore();
      }
      c.fillStyle='#be925e';
      for(const y of [5,14,114,123])c.fillRect(0,y,w,2);
    });
    const frieze=new T.MeshBasicMaterial({map:border,side:T.DoubleSide});
    const stems=new T.MeshLambertMaterial({side:T.DoubleSide});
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
    const storeys=[];
    for(let level=0;level<6;level++){
      const y=level*H;windows(y);gallery(y);
      // Recessed ceiling bays, reading lights and shadow reveals.
      for(const side of [-1,1]){
        for(const [x,h,w,d,tone] of [[7.06,3.25,.4,.16,stone],[6.96,3.14,.18,.044,bronze],[6.87,3.18,.07,.048,ivory]]){
          box(tone,side*x,y+h,2,w,d,23.9);
        }
        for(let j=0;j<6;j++){
          const z=-8+4*j;
          box(stone,side*6.21,y+3.32,z-1.92,2.22,.17,.17);
          box(ash,side*5.15,y+3.365,z,.093,.11,4);
          box(iron,side*6.26,y+3.36,z,.29,.12,1.75);
          box('#fff3cb',side*6.26,y+3.285,z,.16,.04,1.61,0,lit);
        }
      }
      for(let j=0;j<3;j++){
        const z=3.34+3.52*j;
        box(stone,0,y+3.31,z,10.3,.18,.21);
        box(ash,0,y+3.21,z,10.3,.03,.07);
        for(const x of [-3.3,0,3.3]){
          box(ash,x,y+3.385,z+1.76,.079,.07,3.52);
          box(iron,x,y+3.31,z+1.76,.56,.11,.56);
          box(bronze,x,y+3.242,z+1.76,.48,.032,.48);
          box('#fff5cf',x,y+3.218,z+1.76,.41,.022,.41,0,lit);
        }
      }
      for(let j=0;j<6;j++){
        shape(panelPlane,'white',7.034,y+2.95,-8+4*j,3.98,.297,1,-pi/2,frieze);
      }
      for(const z of [1.98,5.98]){
        box(iron,7.028,y+1.49,z, .22,1.13,2.13);
        box(bronze,6.925,y+1.49,z,.066,1.057,2.04);
      }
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
      const storey=new T.Group();root.add(storey);storeys.push(storey);flush(storey);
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
        float grain=fract(sin(dot(floor(room*90.),vec3(7.31,31.27,9.71)))*4125.6);
        outgoingLight*=.971+.058*grain;
        float rib=sin(21.*room.z+sin(room.y*4.)+sin(room.z*17.));
        outgoingLight*=1.+door*.058*(rib+sin(87.*room.z+rib*3.));
        float gate=abs(mod(room.z-(room.x+7.38)*.33+2.,4.)-2.);
        float softSun=(1.-smoothstep(1.69,1.95,gate))*smoothstep(.015,.11,abs(gate-.65));
        softSun*=1.-smoothstep(2.57,3.23,y+.315*(room.x+7.38));
        outgoingLight*=mix(vec3(.78,.86,.97),vec3(1.13,1.01,.88),softSun);
        outgoingLight+=vec3(.23,.14,.052)*softSun;
        float skylight=1.-smoothstep(0.,.55,abs(y-3.29));
        vec2 lamp=vec2(mod(room.x+1.65,3.3)-1.65,mod(room.z-3.34,3.52)-1.76);
        outgoingLight+=vec3(.56,.33,.14)*exp(-length(lamp)*2.2)*skylight*step(3.34,room.z)*step(abs(room.x),4.8);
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
      const h=4+rnd()*14;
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
      g.addColorStop(0,'#132527ee');g.addColorStop(.44,'#1a342d85');g.addColorStop(1,'#30230f00');c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const shadow=new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.87,depthWrite:false});
    for(let i=0;i<6;i++){
      const patch=new T.Mesh(pane,shadow);patch.rotation.x=-pi/2;
      patch.position.set(dais.x,i*H+.326,dais.z);patch.scale.set(1.44,1.44,1);root.add(patch);
    }
    // One pedestal specimen of each kind is reused, never allocate on a landing.
    const colors=new Map();
    function part(parent,g,c,x=0,y=0,z=0,w=1,h=1,d=1){
      if(!colors.has(c))colors.set(c,new T.MeshPhongMaterial({color:c,shininess:42,specular:'#556162'}));
      const mesh=new T.Mesh(g,colors.get(c));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
    }
    const ball=(p,c,x,y,z,r)=>part(p,sphere,c,x,y,z,r,r,r);
    const specimen=()=>{const object=new T.Group();root.add(object);return object};
    const blade=new T.OctahedronGeometry(),ring=new T.TorusGeometry(1,.023,5,48);
    let profile;
    function integral(){
      const object=specimen(),grass=new T.Group();object.add(grass);
      const carpet=part(object,circle,'#52723d',0,.045,0,.817,.09,.817);
      const blades=new T.InstancedMesh(blade,mat,390);grass.add(blades);
      for(let i=0;i<390;i++){
        const a=rnd()*tau,r=.76*Math.sqrt(rnd()),h=.08+rnd()*.108;
        dummy.position.set(sin(a)*r,h*.8,cos(a)*r);dummy.scale.set(.025,h,.013);
        dummy.rotation.set(rnd()-.5,rnd()*pi,rnd()-.5);dummy.updateMatrix();
        blades.setMatrixAt(i,dummy.matrix);blades.setColorAt(i,new T.Color(['#718e33','#97b239','#b9ce5a','#477533'][i%4]));
      }
      grass.position.y=carpet.position.y;
      const body=new T.Group();object.add(body);
      const path=new T.CatmullRomCurve3([[.47,1.47],[.37,1.6],[.18,1.5],[.083,.99],[-.045,.38],[-.15,.085],[-.34,.01],[-.47,.12]].map(([x,y])=>new T.Vector3(x,y,0)));
      profile=path.getSpacedPoints(42);
      const ink='#107568';
      part(body,new T.TubeGeometry(path,60,.078,12,false),ink);
      ball(body,ink,.47,1.47,0,.093);
      const muzzle=ball(body,ink,-.47,.12,0,.116);
      for(const s of [-1,1]){
        ball(body,ivory,-.46,.153,s*.095,.05);
        ball(body,iron,-.472,.159,s*.136,.024);
        ball(body,'#ffffff',-.481,.169,s*.155,.008);
        part(body,blade,bronze,-.388,.235,s*.045,.044,.088,.03).rotation.z=-.45;
      }
      const bite=part(body,blade,'#91b542',-.593,.083,0,.12,.022,.027);
      return {object,body,tick(t){
        const {bend,grass:g}=graze(t);
        grass.scale.y=g;body.position.y=.58-.52*bend+.025*sin(14*t)*bend;
        body.rotation.z=.126*bend;body.rotation.y=.22*sin(t);
        bite.visible=g<.7;bite.rotation.z=.4*sin(16*t);
        muzzle.scale.y=.116+.012*sin(16*t)*bend;
      }};
    }
    function pineapple(){
      const object=specimen();
      const scales=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshPhongMaterial({shininess:14}),90);
      object.add(scales);
      part(object,sphere,'#ad5d19',0,0,0,.39,.594,.39);
      for(let j=0;j<9;j++)for(let i=0;i<10;i++){
        const a=tau*(i+.5*(j%2))/10,y=(j-4)*.125,r=.392*Math.sqrt(1-y*y/.38);
        dummy.position.set(r*sin(a),y,r*cos(a));
        dummy.scale.set(.157,.125,.074);dummy.rotation.set(-y*1.39,a,.39,"YXZ");dummy.updateMatrix();
        scales.setMatrixAt(j*10+i,dummy.matrix);
        scales.setColorAt(j*10+i,new T.Color(['#c67e25','#db9224','#faa735','#f6bd48','#dc982d'][(i+j*3)%5]));
      }
      for(let i=0;i<19;i++){
        const a=i*2.4,s=.16+i*.047;
        part(object,sprig,i%2?'#327656':'#79a849',.24*sin(a)*s,.83-.19*s,.24*cos(a)*s,.084,.38,.26).rotation.set(s*.78,a,0,'YXZ');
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
    // Bake the rigid pieces once. A travelling fruit (scales, crown and all)
    // costs one draw, and copies share buffers across the recycled storeys.
    function bake(group){
      const vertices=[],normals=[],colors=[],v=new T.Vector3(),color=new T.Color();
      const matrix=new T.Matrix4(),local=new T.Matrix4(),normal=new T.Matrix3();
      group.updateMatrixWorld(true);
      group.traverse(p=>{
        if(!p.isMesh)return;
        const {index,attributes:{position,normal:n}}=p.geometry;
        for(let j=0;j<(p.isInstancedMesh?p.count:1);j++){
          matrix.copy(p.matrixWorld);color.copy(p.material.color);
          if(p.isInstancedMesh){p.getMatrixAt(j,local);matrix.multiply(local);if(p.instanceColor)p.getColorAt(j,color)}
          normal.getNormalMatrix(matrix);
          for(let k=0;k<(index?index.count:position.count);k++){
            const id=index?index.getX(k):k;
            v.fromBufferAttribute(position,id).applyMatrix4(matrix);vertices.push(v.x,v.y,v.z);
            v.fromBufferAttribute(n,id).applyNormalMatrix(normal);normals.push(v.x,v.y,v.z);
            colors.push(color.r,color.g,color.b);
          }
        }
      });
      const g=new T.BufferGeometry();
      for(const [name,data] of [['position',vertices],['normal',normals],['color',colors]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,3));
      return g;
    }
    // Soft enamel finish. Reflections of the long gallery windows depend
    // on both the surface normal and the eye, including on the small eyes.
    function glaze(shader){
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        float fres=pow(1.-clamp(dot(normal,V),0.,1.),3.);
        float sky=smoothstep(-.35,.65,R.y);
        float frame=smoothstep(.15,.84,-R.x)*(1.-smoothstep(.36,.49,abs(fract(2.85*R.z)-.5)));
        float strip=1.-smoothstep(.017,.16,abs(R.y-.41));
        vec3 coatTint=mix(vec3(.24,.56,.58),vec3(1.,.72,.38),smoothstep(-.2,.8,-N.x));
        outgoingLight+=coatTint*(.026+.43*fres)*(.42+sky+.4*frame);
        outgoingLight+=vec3(.92,1.,1.)*(frame*.088+strip*.086)*(.24+sky);
        outgoingLight+=.18*diffuseColor.rgb*(1.+N.y);
        #include <opaque_fragment>`);
    }
    const coats=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.065,side:T.DoubleSide});
    coats.onBeforeCompile=glaze;
    for(const material of colors.values())material.onBeforeCompile=glaze;

    const grazer=bake(collection[0].body);
    const fruitGroup=collection[1].object;
    for(const s of [-1,1]){
      ball(fruitGroup,ivory,s*.126,.12,.436,.082);
      ball(fruitGroup,iron,s*.126,.125,.503,.042);
      ball(fruitGroup,ivory,s*.126-.012,.142,.54,.012);
    }
    const fruit=bake(fruitGroup);
    // Share the baked fruit with the plinth as well as the roaming copies.
    fruitGroup.clear();fruitGroup.add(new T.Mesh(fruit,coats));
    const orb=new T.SphereGeometry(1,14,10);
    // A continuous sixfold envelope for the lowest benzene π orbital.
    // The two colours mark opposite phases, not a measured density map.
    const envelope=new T.TorusGeometry(.38,.202,14,72);
    const xyz=envelope.attributes.position;
    for(let i=0;i<xyz.count;i++){
      const x=xyz.getX(i),y=xyz.getY(i),a=Math.atan2(y,x);
      const r=.38+(Math.hypot(x,y)-.38)*(1+.13*cos(6*a));
      xyz.setXYZ(i,r*cos(a),r*sin(a),xyz.getZ(i)*(1+.13*cos(6*a)));
    }
    envelope.computeVertexNormals();
    function cloud(benzene,anti){
      const model=new T.Group(),count=benzene?6:2;
      for(let k=0;k<count;k++){
        const a=tau*k/count,x=.38*cos(a),z=.38*sin(a);
        part(model,orb,iron,x,0,z,.105,.105,.105);
        const link=part(model,twig,ash,(x+.38*cos(a+tau/count))/2,0,(z+.38*sin(a+tau/count))/2,.033,benzene?.38:.76,.033);
        link.rotation.set(pi/2,-a-pi/count,0,'YXZ');
        if(benzene){
          if(!k)for(const side of [-1,1]){
            part(model,envelope,side>0?'#2388b4':'#ea6748',0,.318*side,0,1,1,1.23).rotation.x=pi/2;
          }
          continue;
        }
        for(const s of [-1,1]){
          const phase=(anti&&k?-s:s)>0;
          part(model,orb,phase?'#2388b4':'#ea6748',x,.325*s,z,anti?.28:.41,.29,.245);
        }
      }
      return bake(model);
    }
    const orbitals=[cloud(true,false),cloud(false,false),cloud(false,true)];
    const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,transparent:true,opacity:.88});
    silk.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
        float surface=smoothstep(.26,.43,max(diffuseColor.r,diffuseColor.b));
        outgoingLight+=surface*(diffuseColor.rgb*.28+vec3(.59,.8,.92)*rim);
        diffuseColor.a=mix(1.,.74+.25*rim,surface);
        #include <opaque_fragment>`);
    };
    const labels=new Map();
    function tag(text,result){
      if(!labels.has(text)){
        const map=paint(512,160,(c,w,h)=>{
          c.textAlign='center';c.textBaseline='middle';
          c.font='italic bold 85px Georgia, serif';c.lineJoin='round';
          c.strokeStyle='#fff9dc';c.lineWidth=13;c.strokeText(text,w/2,83,478);
          c.fillStyle=result?'#a34822':'#12564d';c.fillText(text,w/2,83,478);
          if(!result)for(const x of [223,289]){
            c.beginPath();c.arc(x,138,11,0,tau);c.fill();
          }
        });
        labels.set(text,new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
      }
      return labels.get(text);
    }
    const boards=courses.map(dept=>dept.map(([title,formula,line],i)=>{
      const map=paint(1024,512,(c,w,h)=>{
        c.fillStyle=['#163e3c','#163646','#483340'][i%3];c.fillRect(0,0,w,h);
        c.strokeStyle='#e8bd77';c.lineWidth=4;c.strokeRect(14,14,996,484);
        c.textAlign='center';c.fillStyle='#f9d899';c.font='bold 51px sans-serif';
        c.fillText(title,512,105,918);
        c.fillRect(420,145,184,3);
        c.fillStyle='#fff6db';c.font='bold 83px Georgia,serif';c.fillText(formula,512,290,942);
        c.fillStyle='#c7ede1';c.font='42px sans-serif';c.fillText(line,512,422,932);
      });
      return new T.MeshBasicMaterial({map});
    }));
    function residents(){
      const floor=new T.Group();root.add(floor);
      const panels=boards.map((row,i)=>{
        const panel=new T.Mesh(pane,row[0]);floor.add(panel);
        if(i<2){panel.rotation.y=-pi/2;panel.position.set(6.88,1.49,5.98-4*i);panel.scale.set(1.94,.97,1)}
        else{panel.rotation.y=pi;panel.position.set(i===2?-4:4,1.62,13.81);panel.scale.set(3.6,1.8,1)}
        return panel;
      });
      const movers=[grazer,grazer,grazer,fruit,fruit,fruit,...orbitals].map((g,i)=>{
        const body=new T.Mesh(g,i>=6?silk:coats),patch=new T.Mesh(pane,shadow);
        patch.rotation.x=-pi/2;floor.add(body,patch);
        const food=i<3?new T.Sprite(tag(menu[i][0],false)):null;
        if(food)floor.add(food);
        return {body,patch,food};
      });
      const operator=new T.Sprite(tag('Ĥ',false)),wave=new T.Sprite(tag('ψ',false));
      floor.add(operator,wave);
      return {floor,run(t,level,player){
        const cycle=(t*.22+level*.37)%1,hit=cycle>.58;
        const q=3.31*cos(t*.58+level),height=2.31+.12*sin(t*3.5);
        operator.position.set(q,height,6.95);operator.scale.set(2.45,.77,1);
        wave.material=tag(hit?'Eψ':'ψ',hit);
        wave.position.set(q+Math.min(1.55,Math.abs(cycle-.58)*4.8),height+.13*sin(t*5),6.95);
        wave.scale.set(2.21,.69,1);operator.visible=!hit;
        const nearby=(x,z)=>player?Math.min(1,Math.max(0,(Math.hypot(player.x-x,player.z-z)-.76)/.94)):1;
        operator.visible=operator.visible&&nearby(q,6.95)>.4;
        wave.visible=nearby(wave.position.x,6.95)>.4;
        panels.forEach((p,k)=>p.material=boards[k][level%boards[k].length]);
        const casting=level*H===floorY.value&&shine.value>0&&
          (lastFloor!==level||t<lastShadow||t-lastShadow>=(low?1/20:1/40));
        if(casting){
          ink.setTransform(768/15,0,0,640/24,384,640*10/24);
          ink.clearRect(-8,-11,16,26);
        }
        movers.forEach(({body,patch,food},i)=>{
          let x,z,h;
          if(food){
            const p=hunt(t,level,i);x=p.x;z=p.z;
            h=.24+.12*Math.abs(sin(8*t+i))-.16*p.bite;
            body.rotation.set(0,p.yaw,.19*p.bite+.08*sin(8*t+i),'YXZ');
            body.scale.set(.78,.78-.09*p.bite,.78);
            food.material=tag(p.label,p.done);
            food.position.set(x+p.dir*p.lead,p.done?.28+4.8*p.rise:.32+.1*sin(13*t+i)-.16*p.bite,z);
            food.scale.set(1.67*p.size,.522*p.size,1);
          }else if(i<6){
            ({x,z}=drift(t,level,i-3));h=1.32+.32*sin(3*t+i);
            body.rotation.set(.13*cos(t*3),.85*sin(t*2+i)+.6,.24*sin(t*4+i));
            body.scale.setScalar(i===4?.86:.69);
          }else{
            const a=t*.81+level;
            if(i===6)({x,z}=drift(t,level,3));
            else{x=(i===7?-1:1)*(5.72+.09*cos(a));z=-3.1+3.09*sin(a+i)}
            h=1.4+.21*sin(2*a+i);body.rotation.set(.32*sin(a),a,.18);
          }
          const clearance=nearby(x,z);
          if(i>=6)body.scale.setScalar(.86);
          body.scale.multiplyScalar(clearance);
          if(food)food.scale.multiplyScalar(Math.min(clearance,nearby(food.position.x,z)));
          body.position.set(x,h,z);
          if(casting&&clearance>.25&&x<5&&z>1)cast(body,i);
          patch.position.set(x+.11*h,.012,z+.05*h);patch.scale.set(1.65+h*.18,.98+h*.18,1).multiplyScalar(clearance);
        });
        if(casting){mask.needsUpdate=true;lastFloor=level;lastShadow=t}
      }};
    }
    const herds=[residents(),residents()];
    const flecks=new T.BufferGeometry(),dust=[];
    for(let i=0;i<320;i++)dust.push(-6.87+rnd()*8,rnd()*3.1,rnd()*22-9);
    flecks.setAttribute('position',new T.Float32BufferAttribute(dust,3));
    const pollen=new T.Points(flecks,new T.PointsMaterial({color:'#fff2c4',size:.019,opacity:.62,transparent:true,depthWrite:false}));
    root.add(pollen);
    let first=0;
    function sync(start){
      first=start;root.position.y=start*H;bottom.visible=start===0;back.visible=start>0;
      for(const {object} of collection)object.visible=false;
      for(let i=0;i<6;i++){
        const {object}=collection[itemAt(start+i)];
        object.position.x=dais.x;object.position.z=dais.z;
      }
    }
    function update(time,progress,player,quality){
      low=quality==='low'||touch?.matches;
      floorY.value=Math.round(progress)*H;
      shine.value=floorWeight(progress);
      // The first RAF timestamp may predate scene initialization.
      time=reducedMotion?.matches?1.4:Math.max(0,time);
      growth.value=clockTime.value=time;
      pollen.position.set(.18*sin(.56*time),(Math.round(progress)-first)*H+.15+.13*sin(time*.43),.24*cos(.31*time));
      storeys.forEach((g,i)=>g.visible=Math.abs(first+i-progress)<1.95);
      for(const herd of herds)herd.floor.visible=false;
      for(let level=Math.floor(progress);level<=Math.ceil(progress);level++){
        const herd=herds[level%2];
        herd.floor.visible=true;herd.floor.position.y=(level-first)*H;
        herd.run(time,level,player);
      }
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
  window.feFloors=Object.freeze({create,blocked,graze,itemAt,exhibits,hunt,drift,lesson,menu,floorWeight,reflectionScale});
})();
