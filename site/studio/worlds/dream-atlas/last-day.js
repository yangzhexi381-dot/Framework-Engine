// 002 • A summer afternoon running downhill from the station to the inlet.
(()=>{
  'use strict';
  const pier=-8.12;
  // Tangent to the level quay at -108. A single height field drives walking and meshes.
  const height=(_,z)=>{
    const s=Math.max(0,z+108);
    return pier+(s<18?s*s/36:s-9)*.059;
  };
  const blocked=(x,z)=>z< -115.5&&(Math.abs(x+3)>4.25||z< -131.55);
  const seats=[{x:-7.6,z:-46,yaw:-1.57,name:'等一班车'},{x:-4.72,z:-128.6,yaw:-.12,name:'听海'}];
  const trees=[[-1,31],[1,26],[-1,22],[-1,12],[1,6],[-1,1],[1,-4],[-1,-13],[1,-17],
    [-1,-20],[1,-24],[-1,-31],[1,-36],[-1,-39],[1,-46],[-1,-55],[1,-60],[-1,-67],[1,-69],
    [-1,-76],[1,-84],[-1,-89],[1,-95],[-1,-103]];
  const rect=(x,z,w,d)=>({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  const fixtures=[rect(-7.97,-46,1.46,6.05),rect(3.47,-44,2.03,7.64),rect(-4.72,-128.6,2.13,.68),
    rect(-1,-120,1.04,1.25),rect(-5.8,-117,1.02,.94)];
  function interaction(p){
    if(p.seated||p.mode==='bike')return null;
    const seat=seats.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<1.64);
    if(!seat)return null;
    return {label:'坐下 · '+seat.name,action(){
      p.seated={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
      Object.assign(p,{x:seat.x,z:seat.z,y:height(seat.x,seat.z),pitch:-.035,yaw:seat.yaw,vx:0,vz:0});
    }};
  }
  function build(T,scene,root,quality,{road,sky,sun,fill,axis,blocks,lots}){
    blocks.push(...fixtures);
    const pi=Math.PI,tau=2*pi,low=(quality.vegetation??1)<.65;
    const still=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let seed=2751;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const t={value:0},cream='#fff2d1',ink='#35495a',copper='#429494',gold='#e8ae52',wood='#915342';
    const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,7),round=new T.CylinderGeometry(1,1,1,24);
    const oval=new T.SphereGeometry(1,14,9),leaf=new T.OctahedronGeometry(),plane=new T.PlaneGeometry();
    const basic=new T.MeshBasicMaterial({side:T.DoubleSide}),lit=new T.MeshLambertMaterial({side:T.DoubleSide});
    const batches=new Map(),obj=new T.Object3D(),up=new T.Vector3(0,1,0);
    function add(geo,c,x,y,z,w,h,d,mat=lit,rot){
      const key=geo.id+'/'+mat.id;
      if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,0);
      if(rot?.isVector3)obj.quaternion.setFromUnitVectors(up,rot);
      else if(rot)obj.rotation.set(...rot);
      obj.updateMatrix();batches.get(key).items.push([obj.matrix.clone(),new T.Color(c)]);
    }
    const box=(...a)=>add(cube,...a);
    function line(a,b,r,c,mat=lit){
      const v=new T.Vector3(...b).sub(new T.Vector3(...a)),len=v.length();
      add(rod,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,mat,v.normalize());
    }
    function canvas(w,h,draw){
      const el=document.createElement('canvas');el.width=w;el.height=h;
      draw(el.getContext('2d'),w,h);const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;return map;
    }
    function sign(x,y,z,yaw,w,h,words,bg){
      const map=canvas(768,144,(g,W,H)=>{
        g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=cream;g.lineWidth=4;g.strokeRect(9,9,W-18,H-18);
        g.fillStyle=cream;g.textAlign='center';g.textBaseline='middle';g.font='bold 72px serif';g.fillText(words,W/2,H/2+4,W-52);
      });
      const m=new T.Mesh(plane,new T.MeshBasicMaterial({map}));m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);
    }
    // Blue atmospheric perspective, high sun and a band of convective cloud.
    scene.fog.color.set('#c4dfef');scene.fog.density=.0073;
    sun.position.set(-31,40,-26);sun.color.set('#fff0d1');sun.intensity=2.46;
    fill.color.set('#f1f9ff');fill.groundColor.set('#b7b1ab');fill.intensity=1.93;
    sky.material.fragmentShader=`
      varying vec3 direction;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(direction);
        float h=smoothstep(-.075,.49,d.y);
        vec3 c=mix(vec3(1.,.923,.782),vec3(.048,.425,.945),pow(h,.43));
        vec2 p=vec2(atan(d.x,-d.z)*4.8,d.y*8.);
        float a=noise(p)+.47*noise(p*2.2)+.21*noise(p*5.2)+.098*noise(p*11.);
        float f=smoothstep(.94,1.13,a)*smoothstep(.01,.19,d.y);
        c=mix(c,mix(vec3(1.,.985,.93),vec3(.792,.88,.97),smoothstep(1.04,1.52,a)),f);
        float l=max(0.,dot(d,normalize(vec3(-.31,.33,-1.))));
        gl_FragColor=vec4(c+vec3(1.,.75,.36)*(.21*pow(l,16.)+.76*pow(l,290.)+.84*pow(l,2500.)),1.);
      }`;
    // The shadow mask follows the same bend and elevation as the asphalt.
    const shade=canvas(384,4096,(g,w,h)=>{
      g.fillStyle='#fff';g.fillRect(0,0,w,h);
      for(const [s,z] of trees){
        const py=(53-z)*h/168;
        const x=w*(s<0?.16:.91);
        const grad=g.createRadialGradient(x,py,0,x,py,187);
        grad.addColorStop(0,'#536786b0');grad.addColorStop(1,'#7285a000');
        g.fillStyle=grad;g.fillRect(0,py-187,w,374);
        for(let j=0;j<72;j++){
          const a=x+rand()*290-125,b=py+rand()*236-115;
          g.fillStyle=rand()<.24?'#fff9cf8a':'#4558746b';
          for(let k=0;k<15;k++){
            g.beginPath();g.ellipse(a+rand()*38,b+rand()*21,2+rand()*8,1+rand()*3,rand()*2,0,tau);g.fill();
          }
        }
      }
    });
    const rp=road.geometry.attributes.position,mask=[];
    for(let i=0;i<rp.count;i++)mask.push(i%2,(rp.getZ(i)+115)/168);
    road.geometry.setAttribute('dapple',new T.Float32BufferAttribute(mask,2));
    road.material.color.set('#aea8a2');road.material.metalness=.025;road.material.roughness=.71;
    road.material.onBeforeCompile=shader=>{
      shader.uniforms.shadeMap={value:shade};
      shader.vertexShader='attribute vec2 dapple;varying vec2 maskUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmaskUv=dapple;');
      shader.fragmentShader='uniform sampler2D shadeMap;varying vec2 maskUv;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 tint=texture2D(shadeMap,maskUv).rgb;
        float wet=smoothstep(.46,.71,texture2D(shadeMap,maskUv*vec2(.95,1.7)).g);
        float flash=exp(-55.*pow(abs(maskUv.x-.31-.043*sin(maskUv.y*93.)),2.));
        outgoingLight=mix(outgoingLight*vec3(.82,.95,1.06),vec3(.42,.7,.92),.12*wet)*(.16+.84*tint);
        outgoingLight+=vec3(.63,.394,.13)*flash*wet*tint.r*.65;
        #include <opaque_fragment>`);
    };
    // Small, folded leaf clusters break the silhouette at eye level.
    const vertices=[];
    for(let i=0;i<(low?18:39);i++){
      const a=i*2.4,r=Math.sqrt(rand()),x=r*Math.cos(a),z=r*Math.sin(a),y=rand()*1.35-.66;
      const dx=.235*Math.sin(a),dz=.235*Math.cos(a);
      vertices.push(x-dx,y,z-dz,x+dz*.55,y+.14,z-dx*.55,x+dx,y+.04,z+dz,
        x-dx,y,z-dz,x+dx,y+.04,z+dz,x-dz*.55,y-.08,z+dx*.55);
    }
    const spray=new T.BufferGeometry();
    spray.setAttribute('position',new T.Float32BufferAttribute(vertices,3));spray.computeVertexNormals();
    function tree(x,z,h,autumn){
      const y=height(x,z),lean=-Math.sign(x)*.78;
      const hues=autumn?['#cf893c','#ecb643','#cc6641','#edcf71']:['#39694a','#628b39','#769b43','#a5b94e','#46805c'];
      line([x,y,z],[x+lean,y+h*.63,z+.3],.214,'#615445');
      for(let j=0;j<10;j++){
        const a=j*2.4,x1=x+lean*1.55+Math.cos(a)*2.04,z1=z+Math.sin(a)*2.24,y1=y+h*(.68+rand()*.32);
        line([x+lean*.72,y+h*.44,z+.14],[x1,y1,z1],.079,'#66513a');
        add(leaf,pick(hues),x1,y1,z1,1.55,1.18,1.58,lit,[.2,a,.1]);
        for(let k=0;k<3;k++)add(spray,pick(hues),x1+Math.sin(k*2)*.86,y1+.76-k*.62,z1+Math.cos(k*2)*.97,1.68,1.24,1.64,basic,[.46,a+k,.32]);
      }
    }
    // Keep trunk obstacles at the new planting positions.
    for(const [s,z] of trees){
      const x=axis(z)+s*5.78;
      tree(x,z,6.55+rand()*2.4,z< -83);
      blocks.push(rect(x,z,.52,.52));
    }
    for(let z=26;z>=-97;z-=5.7){
      const x=axis(z)+(rand()-.5)*2.2;
      box('#f7e5ac',axis(z),height(x,z)+.024,z,.085,.009,1.63,lit,[-.059,0,0]);
      for(let j=0;j<28;j++){
        const q=z+rand()*5,u=axis(q)+(rand()<.5?-1:1)*(3.1+rand()*1.3);
        add(leaf,pick(['#ffdac9','#eba369','#cf8b4d','#d7cf75']),u,height(u,q)+.028,q,.035,.007,.079,basic,[0,rand()*pi,0]);
      }
    }
    // Layers of shutters, climbing roses and turquoise copperwork.
    function flowers(x,y,z,r){
      for(let j=0;j<7;j++){
        const a=j*2.4,cx=x+r*Math.sin(a),cz=z+r*Math.cos(a),cy=y+rand()*.46;
        add(spray,pick(['#4a783d','#5e8f56','#305a42']),cx,cy,cz,.53,.45,.44,basic,[0,a,0]);
        add(leaf,pick(['#ffbdab','#f18795','#f6e1ec','#afabef']),cx+.15*Math.sin(a),cy+.19,cz+.14*Math.cos(a),.14,.12,.16,basic);
      }
    }
    for(const lot of lots){
      const {x,z,width,depth,floors}=lot,s=Math.sign(x),front=x-s*depth/2,y=height(x,z);
      const top=y+.58+floors*3.04;
      box(cream,front-s*.18,top,z,.62,.26,width+.68);
      for(let f=1;f<floors;f++){
        const Y=y+f*3.04+.68;
        box(cream,front-s*.15,Y,z,.35,.14,width);
        if((f+floors)%2)continue;
        for(const j of [-1,1]){
          const Z=z+j*width*.29;
          box('#a36351',front-s*.35,Y+.16,Z,.58,.31,2.1);
          flowers(front-s*.59,Y+.24,Z,.47);
        }
      }
      if(z>0||z< -65)for(let i=0;i<5;i++)flowers(front-s*.32,y+.46+i*.66,z+width*.44+.27*Math.sin(i),.39);
      if(z< -20&&z> -57)continue;
      for(let j=-1;j<=1;j++)for(let f=0;f<floors;f++){
        const X=x+j*depth*.29,Y=y+1.58+f*3.04,Z=z+width*.5;
        box('#40576a',X,Y,Z+.045,1.19,1.92,.084);
        for(const b of [-1,1]){
          box(copper,X+b*.89,Y,Z+.09,.49,1.98,.085);
          for(let k=0;k<6;k++)box('#376263',X+b*.89,Y+.29*k-.77,Z+.14,.46,.047,.06);
        }
        box(cream,X,Y-.96,Z+.09,1.55,.13,.23);
        box(cream,X,Y+.24,Z+.12,1.22,.059,.06);box(cream,X,Y,Z+.13,.06,1.9,.05);
      }
    }
    function belvedere(x,z,y,r,h,roof){
      add(round,'#f4dec3',x,y+h/2,z,r,h,r);
      for(let j=0;j<12;j++){
        const a=j*tau/12,dx=Math.sin(a),dz=Math.cos(a);
        for(let k=0;k<3;k++){
          const Y=y+(k+.5)*h/3;
          add(cube,'#4e697a',x+dx*r,Y,z+dz*r,r*.29,h*.19,.095,lit,[0,a,0]);
          add(cube,cream,x+dx*(r+.09),Y,z+dz*(r+.09),.067,h*.19,.07,lit,[0,a,0]);
        }
      }
      for(let j=0;j<=3;j++)add(round,cream,x,y+j*h/3,z,r*1.09,.23,r*1.09);
      add(oval,roof,x,y+h,z,r*1.04,r*1.23,r*1.04);
      add(round,copper,x,y+h+r*1.2,z,r*.24,r*.47,r*.24);
      add(oval,gold,x,y+h+r*1.5,z,r*.24,r*.28,r*.24);
      line([x,y+h+r,z],[x,y+h+r*2,z],.042,gold);
      for(let i=0;i<8;i++){
        const a=i*pi/4;
        add(oval,cream,x+r*.93*Math.cos(a),y+h+r*.52,z+r*.93*Math.sin(a),.31,.39,.31);
      }
    }
    belvedere(18.91,25.24,height(19,25)-.18,2.83,10.4,'#e68c76');
    blocks.push(rect(18.91,25.24,5.54,5.54));
    belvedere(-13.87,-63.1,height(-14,-63)-.31,2.56,11.3,copper);
    blocks.push(rect(-13.87,-63.1,4.98,4.98));
    // Curved contact wires lead through the valley town.
    for(const s of [-1,1]){
      const pole=i=>[axis(-57-i*12)+s*6.77,height(0,-57-i*12)+6.37,-57-i*12];
      for(let i=0;i<5;i++){
        const a=pole(i);line([a[0],a[1]-6.4,a[2]],a,.093,'#514944');
        line([a[0]-.86,a[1]-.24,a[2]],[a[0]+.86,a[1]-.24,a[2]],.068,ink);
        blocks.push(rect(a[0],a[2],.22,.22));
        if(i===4)break;
        const b=pole(i+1);
        for(const u of [-.64,.64]){
          const at=q=>[a[0]+(b[0]-a[0])*q+u,a[1]+(b[1]-a[1])*q-.14-2.76*q*(1-q),a[2]-12*q];
          for(let j=0;j<10;j++)line(at(j/10),at((j+1)/10),.018,ink);
        }
      }
    }
    function bench(x,z,side){
      const y=height(x,z)+(side ? .075 : .04);
      function part(a,h,b,w,v,d,c){box(c,x+(side?b:a),y+h,z+(side?a:(-b)),side?d:w,v,side?w:d)}
      for(let j=-2;j<=2;j++)part(0,.4,j*.122,2.14,.075,.112,wood);
      for(let j=0;j<3;j++)part(0,.62+.155*j,-.285,2.14,.12,.075,wood);
      for(const j of [-1,1]){
        part(j*.85,.46,-.29,.078,.92,.078,ink);
        part(j*.85,.19,.23,.078,.38,.078,ink);
      }
    }
    bench(-7.6,-46,true);bench(-4.72,-128.6,false);
    // A parked bus and shelter outside the central riding line.
    const stop=height(0,-46);
    for(const z of [-48.88,-43.12]){
      for(const x of [-8.63,-6.91])box(ink,x,stop+1.68,z,.083,3.35,.083);
    }
    box('#275756',-7.84,stop+3.32,-46,2.64,.19,6.75);
    box(cream,-6.53,stop+3.24,-46,.071,.22,6.68);
    sign(-6.43,stop+2.77,-46,pi/2,3.76,.72,'山麓站   ·   往旧港','#2c625a');
    box(ink,-8.66,stop+1.58,-46,.08,2.94,6);
    for(let j=0;j<5;j++)box(j%2?'#7db4aa':'#d6c997',-8.6,stop+1.75,-48.32+j*1.16,.05,1.77,1.06);
    const bus=(c,x,y,z,w,h,d,m)=>add(cube,c,3.47+x,height(x,-44+z)+y,-44+z,w,h,d,m,[-.059,0,0]);
    bus('#608c7e',0,.76,0,2,1.06,7.52);bus('#fff2cc',0,1.99,0,2.04,1.72,7.55);
    bus('#f5b244',0,1.21,0,2.08,.17,7.61);bus('#e2e4d5',0,2.93,0,2.13,.17,7.67);
    for(const s of [-1,1]){
      bus('#274858',0,2,s*3.79,1.82,1.07,.06);
      bus(cream,s*.72,.73,3.8,.29,.18,.09,basic);
      for(let i=-3;i<=3;i++){
        bus('#314e5a',s*1.03,2.04,i*1.04,.052,1.16,.93);
        bus('#81b0b3',s*1.065,2.4,i*1.04,.018,.26,.9);
      }
      for(const z of [-2.42,2.42])for(const [r,c] of [[.46,ink],[.23,'#abaea5']])
        add(round,c,3.47+s*(r>.3?1:1.05),height(0,-44+z)+.46,-44+z,r,.16,r,lit,[0,0,pi/2]);
    }
    sign(3.47,height(0,-40.17)+2.65,-40.13,0,1.56,.28,'02  ·  山 麓','#233b45');
    // Wooden pier with a landing that can be reached without opening the fields portal.
    box(wood,-3,pier-.26,-123.84,9.24,.49,16.36);
    for(let i=0;i<62;i++)box(i%3?'#c38b61':'#b57e5e',-3,pier+.009,-115.81-i*.265,9.24,.075,.253);
    for(const x of [-7.48,1.47]){
      for(let i=0;i<=6;i++)box(wood,x,pier+.13,-116-i*2.64,.19,1.62,.19);
      box(ink,x,pier+.8,-124,.085,.075,16.22);
    }
    for(const [x,z] of [[-1,-120],[-5.8,-117]]){
      box(wood,x,pier+.44,z,1,.81,.88);
      for(const k of [-1,1])box(cream,x+k*.37,pier+.45,z,.058,.825,.905);
    }
    sign(-4.48,pier+2.13,-115.38,0,3.21,.64,'栈桥  ↑    ·    麦田  →','#2f6a72');
    box(ink,-5.89,pier+1.06,-115.5,.099,2.12,.099);
    blocks.push(rect(-5.89,-115.5,.12,.12));
    for(const s of [-1,1])for(let x=2;x<=35;x+=2){
      const X=s<0?-6-x:x;
      box('#dac9ab',X,pier+.23,-115.82,1.98,.55,.42);
      box(cream,X,pier+.56,-115.82,2,.11,.49);
    }
    const water=new T.Mesh(new T.PlaneGeometry(312,112),new T.ShaderMaterial({
      uniforms:{time:t},vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 p;uniform float time;
        void main(){
          vec3 v=normalize(p-cameraPosition);
          float a=sin(p.x*2.3+sin(p.z*12.+time)*3.+time)+sin(p.z*27.+p.x*2.+sin(p.x*6.)-time);
          float b=sin(p.z*51.+sin(p.x*11.+time)+a);
          float shine=pow(max(0.,dot(normalize(vec3(v.x+.058*a,.02,v.z)),normalize(vec3(-.28,.02,-1.)))),48.);
          vec3 c=mix(vec3(.024,.39,.51),vec3(.19,.64,.82),smoothstep(.01,.62,1.-abs(v.y)));
          c+=.043*a+.046*b+shine*vec3(.94,.82,.6)*smoothstep(.42,1.39,b+.43*a);
          c=mix(c,vec3(.11,.38,.48),.56*exp(-.37*abs(p.x+3.))*(1.-smoothstep(0.,5.,-132.-p.z)));
          gl_FragColor=vec4(c,1.);
        }`
    }));
    water.rotation.x=-pi/2;water.position.set(0,pier-.61,-171.76);root.add(water);
    // Tapered hulls, wheelhouses, a foremast and mooring lines.
    function boat(x,z,c){
      const y=pier-.54;
      for(let i=0;i<22;i++){
        const a=i/21,w=1.41*(1-.94*Math.pow(Math.abs(2*a-1),2.3));
        box(c,x,y+.21,z+i*.42-4.41,2*w,.84,.423);
        box(cream,x,y+.59,z+i*.42-4.41,2*w+.07,.11,.43);
        box(wood,x,y+.65,z+i*.42-4.41,1.87*w,.04,.43);
      }
      box(cream,x,y+1.45,z-.68,1.88,1.7,2.67);
      box('#2d6571',x,y+1.75,z-.68,1.92,.69,2.69);
      box(c,x,y+2.38,z-.68,2.28,.16,2.98);
      for(const s of [-1,1])for(let j=-1;j<2;j++)box(cream,x+s*.966,y+1.75,z-.68+j*1.21,.08,.87,.084);
      line([x,y,z-2.3],[x,y+6.42,z-2.3],.049,wood);
      for(const s of [-1,1])line([x,y+6.22,z-2.3],[x,y+.83,z+s*4],.016,ink);
      box(c,x+.59,y+5.87,z-2.3,1.2,.62,.03);
    }
    boat(4.21,-123.64,'#bd5440');boat(-11.1,-129,copper);boat(19,-142,'#d78b50');
    // A terraced town on the opposite shore, visible through the street canyon.
    for(let i=-15;i<=15;i++){
      const x=i*7,z=-171-rand()*12,h=6+rand()*7;
      const y=pier-1+Math.abs(i)*.41;
      box('#b4ac94',x,(y+pier-2)/2,z-3,7.12,y-pier+2,16);
      box(pick(['#f5d0a1','#f4e2cd','#efb8a2','#c3deda']),x,y+h/2,z,6.8,h,8);
      for(const s of [-1,1])add(cube,'#bd6b53',x+s*1.81,y+h+.54,z,4.11,.24,8.61,lit,[0,0,-s*.36]);
      for(let j=-1;j<=1;j++)for(let f=1;f<h/2.5;f++)box(ink,x+j*1.73,y+2.45*f,z+4.04,.79,1.29,.09);
      add(oval,pick(['#669586','#71998c','#5a8982']),x,pier-5,z-22,21,13+rand()*19,22);
    }
    belvedere(-6,-155,pier-.9,3.75,17.6,'#609caa');
    box('#e2cdae',12,pier,-172,6.3,4.1,6.3);
    belvedere(12,-172,pier+2,2.65,21.4,'#bd8253');
    for(let i=-6;i<=6;i++){
      const x=i*7.2;
      box('#efe3ce',x,pier+2,-149,7.26,.56,2.04);
      box('#dbceac',x+3.6,pier+.44,-149,1.13,3.2,2);
      for(let k=0;k<12;k++){
        const pt=j=>[x+3.55*Math.cos(j*pi/12),pier-.31+2.13*Math.sin(j*pi/12),-147.98];
        line(pt(k),pt(k+1),.28,cream);
      }
    }
    for(const s of [-1,1])for(let k=0;k<15;k++){
      const z=41-k*10.9,x=s*(54+rand()*16);
      add(oval,pick(['#639887','#548d81','#81a075']),x,-11,z,21,17+rand()*18,25);
      if(z< -49){
        const u=s*(25+rand()*7),y=height(u,z)-1,h=7+rand()*7;
        box('#eee1cd',u,y+h/2,z,7,h,8.72);
        box('#526478',u,y+h,z,7.35,.28,9.1);
        for(let f=1;f<4;f++)for(const j of [-1,0,1])box('#5d8290',u-s*3.51,y+f*1.74,z+j*2.1,.08,1.12,1.25);
        blocks.push(rect(u,z,7,8.72));
      }
    }
    // A few bubbles cross the route even after leaving the old fountain.
    const film=new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:'varying vec3 n; varying vec3 eye;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:`varying vec3 n;varying vec3 eye;void main(){
        vec3 N=normalize(n);float rim=pow(1.-abs(dot(N,normalize(eye))),1.8);
        float glint=pow(max(0.,dot(N,normalize(vec3(-.48,.6,.64)))),79.);
        vec3 tint=.65+.35*cos(9.*N.y+N.x*3.+vec3(0.,2.,4.));
        gl_FragColor=vec4(tint+glint,.045+.86*rim+glint);
      }`});
    const bubbles=[];
    for(let i=0;i<(low?9:22);i++){
      const m=new T.Mesh(oval,film);root.add(m);m.scale.setScalar(.083+rand()*.18);
      bubbles.push({m,x:rand()*8-4,z:30-i*6.72,phase:rand()*tau});
    }
    for(const {geo,mat,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)});
      mesh.computeBoundingSphere();root.add(mesh);
    }
    function update(time){
      const u=still?0:time;t.value=u;
      for(const {m,x,z,phase} of bubbles){
        m.position.set(x+1.47*Math.sin(phase+u*.41),height(x,z)+2.38+1.14*Math.cos(phase+u*.55),z+.91*Math.sin(phase+u*.33));
      }
    }
    update(0);
    return {update,interaction,blocked};
  }
  window.lastDay=Object.freeze({height,blocked,interaction,seats,fixtures,build});
})();
