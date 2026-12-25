// Near bank. u increases into either shop, v runs along its front towards the station.
(() => {
  const solids=[], seats=[], sides=[-1,1];
  const inside=(x,z)=>Math.abs(x)>=13&&Math.abs(x)<=23&&z>=-130.5&&z<=-121.5;
  const tableRows=[2.35,5.1,7.85];
  // A small installation, not an ambient wash: most of the river remains dark.
  // Each entry is x, z, radius, hue. Keep the bridge gap and the bar bank clear.
  const riverLanterns=Object.freeze([
    [-4.6,-140.25,.34,'#eb766c'],[-5.65,-141.15,.28,'#a996ef'],
    [-6.6,-140.56,.33,'#f2ae72'],[-8.05,-141.95,.27,'#7bc9dc'],
    [4.5,-140.48,.37,'#a68cf0'],[5.62,-141.43,.32,'#72c5e3'],
    [6.85,-140.78,.31,'#ed8eaa'],[8.06,-142.05,.29,'#86cfc1']
  ].map(Object.freeze));
  const figurineColors=Object.freeze(['#78bddf','#88d3aa','#eb867a','#e292c2']);
  for(const side of sides){
    function block(u,v,w,d){
      const x=side*(13+u), z=v-126;
      solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
    }
    for(const s of sides){
      block(0,s*2.75,.18,3.5);
      block(5,s*4.5,10,.18);
    }
    block(.41,-1.56,.53,.52);block(.41,1.56,.53,.52);
    block(-6.8,-11.49,.23,.23);
    block(-.3,-11.49,.23,.23);
    block(6.2,-11.49,.23,.23);
    block(12.7,-11.49,.23,.23);
    block(-6,2.8,2.4,2.4);
    if(side===1)for(const v of [-2.84,2.84,10,18])block(v>5?2:.38,v,.58,2.86);
    block(9.67,0,.66,9);
    block(5,4.15,9,.6);
    block(5.1,2.42,6.6,.9);
    for(const u of tableRows){
      block(u,-2.92,1.14,1.14);
      block(u,-1.98,.56,.55);
      seats.push({x:side*(13+u),z:-127.98,yaw:side*.38});
    }
  }
  function interaction(p){
    const s=seats.find(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.22);
    if(!s)return null;
    return {label:'坐下 · '+(s.x<0?'勿忘草咖啡馆':'河畔书房'),action(){
      p.seated={x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch};
      Object.assign(p,s,{pitch:.04,vx:0,vz:0});
    }};
  }

  function build(T,parent,detail){
    const root=new T.Group(),pi=Math.PI;
    root.name='河畔书房 · 勿忘草';parent.add(root);
    let seed=8326;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12);
    const bulb=new T.SphereGeometry(1,8,5),diamond=new T.OctahedronGeometry();
    const brass='#d69952',oak='#8b4e33',dark='#38232a',iron='#252939',gold='#ffcd7a',cream='#fff2cd';
    const palette=['#873d48','#c38c52','#588582','#aa6041','#415575','#ead3ab','#904844'];
    const pick=()=>palette[Math.floor(rand()*palette.length)];
    const lit=new T.MeshBasicMaterial({toneMapped:false});
    const glass=new T.MeshBasicMaterial({transparent:true,opacity:.13,depthWrite:false});
    const castResin=new T.MeshStandardMaterial({color:'white',roughness:.31,
      emissive:'#6b4350',emissiveIntensity:.27,transparent:true,opacity:.71,depthWrite:false});
    const frostedResin=new T.MeshBasicMaterial({color:'white',transparent:true,opacity:.65,
      depthWrite:false,toneMapped:true});
    // Baked local falloff. Keep the light count constant when crossing a threshold.
    const surface=new T.MeshLambertMaterial({emissive:0x000000});
    surface.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 quayPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nquayPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 quayPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 p=vec3(abs(quayPos.x)-13.,quayPos.y,quayPos.z+126.);
        vec3 tint=vec3(.12,.129,.175);
        float light=0.;
        for(int i=0;i<3;i++){
          vec3 q=p-vec3(2.35+float(i)*2.75,2.36,-2.92);
          vec3 r=p-vec3(2.35+float(i)*2.75,2.7,2.65);
          light+=1.9/(.75+dot(q,q))+1.56/(1.+dot(r,r));
        }
        vec3 entry=p-vec3(-.45,2.45,sign(p.z)*1.25);
        light+=1.3/(.35+dot(entry,entry));
        float grain=fract(sin(dot(floor(quayPos*82.),vec3(17.2,31.73,8.7)))*4157.);
        outgoingLight+=diffuseColor.rgb*(tint+vec3(1.,.63,.32)*light)*(.87+.19*grain);
        if(p.y<.105 && p.x>0. && p.x<10. && abs(p.z)<4.5){
          float legs=length(vec2(mod(p.x-.975,2.75)-1.375,p.z+2.92));
          outgoingLight*=.4+.6*smoothstep(.22,1.,legs);
          outgoingLight*=.44+.56*smoothstep(0.,.8,abs(p.z-2.42));
        }
        #include <opaque_fragment>`);
    };
    function texture(w,h,draw){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      draw(c.getContext('2d'),w,h);
      const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
    }
    const halo=texture(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      for(const [x,a] of [[0,1],[.18,.51],[.52,.13],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const spill=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.49});
    const plane=new T.PlaneGeometry(),obj=new T.Object3D();
    let side=1;
    const batches=new Map();
    function add(g,m,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
      const key=side+"-"+g.id+'-'+m.id;
      if(!batches.has(key))batches.set(key,{g,m,items:[]});
      obj.position.set(side*(13+x),y,z-126);
      obj.rotation.set(rx,side*ry,side*rz);
      obj.scale.set(w,h,d);obj.updateMatrix();
      batches.get(key).items.push([obj.matrix.clone(),new T.Color(color)]);
    }
    const box=(...a)=>add(cube,surface,...a),glow=(...a)=>add(cube,lit,...a);
    const disk=(x,y,z,r,h,c,m=surface)=>add(round,m,x,y,z,r,h,r,c);
    const pool=(x,y,z,w,h,c)=>add(plane,spill,x,y,z,w,h,1,c,-pi/2);
    function lamp(x,y,z,h){
      disk(x,y+h/2,z,.013,h,iron);
      disk(x,y+.12,z,.065,.15,brass);
      add(bulb,lit,x,y,z,.146,.176,.146,cream);
      for(let i=0;i<8;i++){
        const a=i*pi/4;
        add(bulb,lit,x+.147*Math.cos(a),y+.025,z+.147*Math.sin(a),.088,.15,.088,i%2?gold:'#ffae52');
      }
      disk(x,y-.06,z,.241,.018,brass);
      for(const a of [0,pi/2])add(plane,spill,x,y,z,1.9,1.9,1,'#fc983f',0,a);
      pool(x,.062,z,4,4,'#b16532');
    }
    function sign(x,y,z,w,h,name,sub){
      const map=texture(1024,256,(c,W,H)=>{
        c.fillStyle='#222331';c.fillRect(0,0,W,H);
        c.strokeStyle='#e3ad65';c.lineWidth=5;c.strokeRect(9,9,W-18,H-18);
        c.strokeRect(20,20,W-40,H-40);
        c.textAlign='center';c.fillStyle='#ffdfa0';c.font='italic bold 112px serif';
        c.fillText(name,W/2,141);c.font='38px serif';c.fillText(sub,W/2,208);
        for(const a of [107,917])for(let i=0;i<8;i++){
          c.save();c.translate(a,128);c.rotate(pi*i/4);c.beginPath();c.ellipse(0,28,6,22,0,0,pi*2);c.fill();c.restore();
        }
      });
      box(x,y,z,.13,h+.07,w+.07,dark);
      add(plane,new T.MeshBasicMaterial({map,toneMapped:false}),x-.07,y,z,w,h,1,'white',0,-pi/2);
    }
    function flowers(x,y,z,size){
      disk(x,y+.11*size,z,.145*size,.22*size,'#835044');
      disk(x,y+.22*size,z,.16*size,.032*size,brass);
      for(let i=0;i<14;i++){
        const a=i*2.4,r=.17*size;
        add(diamond,surface,x+r*Math.cos(a),y+size*(.34+rand()*.13),z+r*Math.sin(a),.09*size,.2*size,.075*size,i%2?'#608355':'#3e6747',.96,a);
        if(i%2)add(bulb,surface,x+r*Math.cos(a),y+size*(.5+.12*rand()),z+r*Math.sin(a),.09*size,.086*size,.09*size,i%3?'#c89bda':'#fff0cb');
      }
    }
    function lucidDisplay(){
      // The case is a wall-constrained shop-window detail, not a floor obstacle.
      const u=.28,v=-3.17;
      box(u,1.075,v,.44,.087,1.70,dark);
      glow(u-.238,1.10,v,.012,.023,1.63,'#9f7b63');
      for(const [j,hue] of figurineColors.entries()){
        const z=v+(j-1.5)*.35, y=1.118;
        const h=[.32,.26,.30,.28][j];
        glow(u,y+.014,z,.245,.025,.26,hue);
        add(bulb,castResin,u,y+.30*h,z,.115,.52*h,.119,hue);
        add(bulb,frostedResin,u-.01,y+.76*h,z,.099,.39*h,.106,hue);
        for(const a of [-1,1]){
          add(bulb,castResin,u+.01,y+.99*h,z+a*.071,.036,.061,.036,hue,0,a*.25);
          add(bulb,frostedResin,u-.082,y+.29*h,z+a*.081,.046,.073,.043,hue,0,0,a*.16);
          add(bulb,lit,u-.094,y+.79*h,z+a*.027,.009,.012,.009,'#393348');
        }
        pool(u,.047,z,.91,.71,hue);
      }
    }
    function books(x,y,z,n,alongX){
      for(let i=0;i<n;i++){
        const a=x+(alongX?i*.109:0),b=z+(alongX?0:i*.109),h=.24+rand()*.15;
        box(a,y+h/2,b,alongX?.097:.23,h,alongX?.23:.097,pick());
        if(i%3===0)box(a,y+h*.76,b,alongX?.1:.237,.016,alongX?.237:.1,brass);
      }
    }
    const carpet=texture(1024,256,(c,w,h)=>{
      c.fillStyle='#56202c';c.fillRect(0,0,w,h);
      for(const v of [4,12,33,38]){
        c.strokeStyle='#d7a467';c.lineWidth=v===12?4:2;c.strokeRect(v,v,w-2*v,h-2*v);
      }
      for(let i=0;i<49;i++)for(const y of [22,234]){
        c.fillStyle=i%2?'#9c623e':'#dca57a';c.fillRect(29+20*i,y-4,8,8);
      }
      for(let i=0;i<9;i++){
        c.save();c.translate(110+i*100,128);c.rotate(pi/4);
        for(const r of [34,29,16,11]){
          c.strokeStyle=r%2?'#ca9f6c':'#854047';c.lineWidth=3;c.strokeRect(-r,-r,r*2,r*2);
        }
        c.restore();
      }
    });
    const rug=new T.MeshBasicMaterial({map:carpet});
    function room(cafe){
      add(plane,rug,5,.063,.12,7.7,1.77,1,'#e8c6a4',-pi/2);

      const accent=cafe?'#384e4b':'#703338';
      box(5,.033,0,10,.031,9,dark);
      for(let i=0;i<36;i++)box(5,.05,-4.375+i*.25,10,.016,.243,i%3?'#724331':'#784936');
      box(9.93,1.7,0,.14,3.4,9,dark);
      box(5,1.7,4.5,10,3.4,.16,accent);
      // River-facing glazed gallery, deep mullions and brass kick plates.
      for(const edge of sides){
        const front=edge===1;
        for(const y of [.23,1.03,2.61,3.24]){
          const h=y===.23?.46:.075,c=y===.23?accent:dark;
          if(front)for(const s of sides)box(0,y,2.75*s,.21,h,3.5,c);
          else box(5,y,-4.5,10,h,.21,c);
        }
        for(let i=0;i<=10;i++){
          const d=i%5?.07:.17;
          if(front)for(const s of sides)box(0,1.65,s*(1+3.5*i/10),.17,3.3,d,dark);
          else box(i,1.65,-4.5,d,3.3,.19,dark);
        }
      }
      add(cube,glass,5,1.85,-4.5,10,2.8,.032,'#9bbfea');
      for(const s of sides){
        add(cube,glass,0,1.85,2.75*s,.035,2.8,3.5,'#a7d8e9');
        box(-.09,1.38,s*1.06,.26,2.76,.19,accent);
        for(const y of [.26,2.35,2.64])box(-.09,y,s*1.06,.3,.056,.24,brass);
        lamp(-.4,2.24,s*1.24,.57);
        flowers(.45,.06,s*1.56,1.6);
      }
      // Segmented barrel vault, each rib follows the same elliptical profile as the panes.
      const roof=a=>[4.52*Math.sin(a),3.29+(cafe?1.88:1.08)*Math.cos(a)];
      for(let i=0;i<16;i++){
        const [z,y]=roof(pi*(i/16-.5)),[b,h]=roof(pi*((i+1)/16-.5));
        const angle=-Math.atan2(h-y,b-z),span=Math.hypot(b-z,h-y);
        add(cube,cafe?glass:surface,5,(y+h)/2,(z+b)/2,10.4,.069,span+.01,cafe?'#99cedd':'#404252',angle);
        for(const x of [-.12,2,4,6,8,10.12])box(x,(y+h)/2,(z+b)/2,.092,.14,span+.03,dark,angle);
        box(5,y,z,10.43,.056,.058,iron);
        for(const x of [0,10]){
          const rise=(y+h)/2-3.23;
          add(cube,cafe?glass:surface,x,3.23+rise/2,(z+b)/2,.05,rise,b-z,accent);
          box(x,3.23+rise/2,(z+b)/2,.08,rise,.045,dark);
        }
      }
      for(let i=0;i<24;i++){
        const z=(i-11.5)*.39,c=i%2?accent:cafe?'#52655b':'#954a3b';
        box(-.56,2.92,z,1.23,.077,.39,c,0,0,.28);
        box(-1.14,2.68,z,.07,.18,.39,c);
        add(round,surface,-1.14,2.61,z,.193,.065,.193,c,0,0,pi/2);
      }
      sign(-.16,3.55,0,4.3,1.02,cafe?'Glasshouse':'River Books',cafe?'F O R G E T   M E   N O T    /    C A F É':'O L D   B O O K S    /    R E A D I N G');
      pool(-1,.025,0,6.9,5,'#df8343');
      // Cabinetry, a backlit book wall or a coffee bar with jars and a pastry case.
      box(5.1,.57,2.42,6.6,1.08,.9,oak);
      for(let i=0;i<8;i++){
        box(2.3+i*.8,.59,1.958,.74,.84,.04,dark);
        box(2.3+i*.8,.59,1.93,.66,.76,.033,'#764432');
        disk(2.3+i*.8,.93,1.9,.029,.054,brass);
      }
      box(5.1,1.12,2.42,6.75,.1,1.03,dark);
      box(5.1,1.064,2.42,6.73,.023,1,brass);
      for(let j=0;j<6;j++){
        const y=.44+j*.469;
        box(5,y,4.14,9,.057,.55,oak);
        box(9.6,y,0,.49,.057,8.8,oak);
        glow(5,y-.05,3.94,8.89,.015,.04,'#ffb35d');
        books(9.6,y+.03,-4.08,75,false);
        if(!cafe||j<2)books(.68,y+.03,4.12,80,true);
        else for(let k=0;k<24;k++){
          const x=.9+.35*k,h=.19+rand()*.14;
          disk(x,y+h/2+.03,4.15,.112,h,pick());
          disk(x,y+h+.035,4.15,.115,.038,brass);
          disk(x,y+.15,4.15,.115,.074,cream);
        }
      }
      for(let i=0;i<7;i++){
        box(.52+i*1.49,1.58,4.13,.058,3.13,.56,dark);
        box(9.6,1.58,-4.3+i*1.43,.55,3.13,.067,dark);
      }
      if(cafe){
        box(6.7,1.53,2.55,1.32,.68,.61,iron);
        for(let j=0;j<5;j++)disk(6.21+j*.24,1.94,2.54,.09,.14,cream);
        for(const u of [6.4,7]){
          disk(u,1.53,2.15,.035,.32,brass);
          disk(u,1.27,2.11,.1,.18,cream);
        }
        box(6.7,1.72,2.18,1.36,.17,.24,brass);
        add(cube,glass,3.82,1.59,2.43,3.26,.83,.82,'#bbdeff');
        for(const u of [2.19,5.45])for(const v of [2.02,2.84])box(u,1.59,v,.032,.84,.032,brass);
        for(const y of [1.19,1.59,2]){
          box(3.82,y,2.43,3.31,.033,.86,brass);
          glow(3.82,y-.02,2.08,3.21,.016,.03,cream);
          if(y<2)for(let k=0;k<7;k++){
            const u=2.49+k*.44;
            disk(u,y+.045,2.36,.2,.024,cream);
            disk(u,y+.137,2.36,.158,.16,k%2?'#ffbe88':'#ffcda3');
            disk(u,y+.21,2.36,.16,.045,cream);
            for(let n=-1;n<2;n++)add(bulb,surface,u+n*.075,y+.255,2.34,.047,.057,.047,'#db3644');
          }
        }
      }else{
        for(let k=0;k<6;k++)books(2.1+k,1.17,2.29,7,true);
        for(const v of [-2.84,2.84]){
          box(.38,.51,v,.57,1,2.68,oak);
          books(.39,1.03,v-1.18,22,false);
        }
      }
      for(const u of tableRows){
        lamp(u,2.36,-2.92,cafe?2.37:1.75);
        lamp(u,2.7,2.65,cafe?2.07:1.42);
        disk(u,.11,-2.92,.28,.082,dark);
        disk(u,.45,-2.92,.072,.68,brass);
        disk(u,.78,-2.92,.57,.072,brass);
        disk(u,.824,-2.92,.56,.027,oak);
        flowers(u,.84,-3.15,.72);
        disk(u+.21,.86,-2.73,.124,.018,cream);
        disk(u+.21,.924,-2.73,.081,.112,cream);
        disk(u+.21,.982,-2.73,.066,.008,dark);
        disk(u-.24,.94,-2.98,.075,.205,gold,lit);
        pool(u-.24,.843,-2.98,.56,.56,'#ffbc57');
        for(const a of sides)for(const b of sides)box(u+a*.18,.3,-1.98+b*.18,.045,.48,.045,dark,0,0,a*.14);
        disk(u,.54,-1.98,.287,.12,accent);
        for(let i=-4;i<=4;i++){
          const a=i*.31;
          box(u+.27*Math.sin(a),.77,-1.98+.27*Math.cos(a),.089,.46,.08,accent,0,a);
        }
        if(!cafe)box(u-.23,.865,-2.76,.21,.043,.24,pick(),0,-.32);
      }
      if(cafe)for(let j=0;j<32;j++){
        const x=.3+rand()*9.3,z=(j%2?1:-1)*(2.9+rand()*1.44);
        const top=roof(Math.asin(z/4.52))[1];
        for(let k=0;k<12;k++){
          if(detail<.6&&k%3===0)continue;
          add(diamond,surface,x+.12*Math.cos(k*2.3),top-k*.085,z+.12*Math.sin(k*2.3),.094,.177,.075,k%2?'#55874c':'#86a24b',.58,k,.69);
        }
        if(j%2){
          disk(x,top-.7,z,.009,1.4,brass);
          add(diamond,lit,x,top-1.42,z,.073,.17,.073,['#a7e3ff','#ffd7a4','#c8b6fa'][j%3]);
          for(let k=0;k<6;k++)pool(x+k*.07,.065,z*.49,.32,.53,['#df5265','#eaa648','#eed56e','#65d778','#4e83f2','#bf68ea'][k]);
        }
      }
    }
    function apartment(x,z,floors){
      const h=floors*3.1;
      box(x+4,h/2,z,8,h,13.8,floors===2?'#bcab99':'#9ea4a9');
      box(x+4,h,z,9,.23,14.55,iron);
      box(x+4,h+.4,z+2.5,3,.8,3,'#878581');
      for(let i=0;i<floors;i++){
        const y=i*3.1;
        box(x-.7,y+.1,z,1.53,.19,13.86,'#ada298');
        for(let k=0;k<5;k++){
          const v=z-5.5+k*2.75;
          box(x-.06,y+1.42,v,.17,1.95,1.82,dark);
          glow(x-.16,y+1.42,v,.04,1.73,1.63,rand()<.47?(k%2?'#e2a46b':'#ffe1ac'):'#334054');
          box(x-.2,y+1.42,v,.06,1.78,.067,iron);
          box(x-.2,y+1.84,v,.06,.064,1.66,iron);
          box(x-.2,y+.48,v,.37,.086,2,iron);
          box(x-1.4,y+1.5,v,.074,3, .074,iron);
          if(i&&k%3===1)box(x-1.43,y+.96,v+.49,.06,.78,.77,pick());
        }
        if(i){
          for(let j=0;j<61;j++)box(x-1.41,y+.64,z-6.6+j*.22,.029,1,.029,iron);
          box(x-1.41,y+1.15,z,.065,.073,13.8,iron);
        }
        glow(x-.28,y+2.58,z-3,.34,.16,.24,gold);
      }
      for(let i=0;i<18;i++){
        const y=(i+1)*3.1/18,v=z+.64-i*.28;
        box(x-2.15,y,v,1.4,.095,.31,iron);
        for(const a of [x-2.8,x-1.51])box(a,y+.45,v,.04,.93,.04,iron);
      }
      for(const a of [x-2.8,x-1.51])box(a,2.56,z-1.73,.063,.06,5.84,iron,.552);
      box(x-2.12,3.12,z-5.1,1.5,.15,1.72,iron);
    }
    function waterside(){
      for(let j=0;j<3;j++)if(side===1&&j===0)apartment(33,4,2);
      else apartment(20.2+j%2,-6+j*14.7,j===0?2:3+j);
      apartment(20,side===1?-37:-28,4);
      // Each promenade terminates at the stairs of a riverside apartment.
      box(21,-.08,12.1,9.2,.16,48);
      box(21,-.08,-27,9.2,.16,10);
      box(-6,.23,2.8,2.4,.45,2.4,'#695556');
      box(-6,.47,2.8,2.48,.07,2.48,brass);
      for(let j=0;j<9;j++)flowers(-6.75+j%3*.75,.52,2.05+Math.floor(j/3)*.75,1.2);
      for(let i=0;i<6;i++){
        const z=-21.45+i*1.78;
        add(cube,glass,-10.85,.65,z,.044,.88,1.72,'#ffdfaa');
        glow(-10.85,.26,z,.081,.058,1.72,gold);
        glow(-10.85,.91,z,.081,.031,1.72,'#e7b36d');
        box(-10.85,1.13,z,.127,.08,1.78,dark);
        pool(-11.36,.13,z,2,2.8,'#ffb563');
      }
      for(let j=0;j<23;j++)box(-8.4+j*1.1,.012,-10.45,1.084,.024,3.25,j%2?'#9f7056':'#84604c');
      for(let i=0;i<4;i++){
        const u=-6.8+i*6.5;
        disk(u,1.32,-11.49,.048,2.64,iron);
        disk(u,.29,-11.49,.126,.58,iron);
        disk(u,2.61,-11.49,.16,.087,brass);
        disk(u,2.83,-11.49,.143,.38,cream,lit);
        disk(u,3.04,-11.49,.218,.075,iron);
        add(plane,spill,u,2.83,-11.49,2.4,2.4,1,'#ffa854');
        pool(u,.034,-10.55,5.4,4.4,'#f7b675');
      }
    }
    const paving=texture(512,512,c=>{
      c.fillStyle='#333541';c.fillRect(0,0,512,512);
      for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
        const k=rand()*13;
        c.fillStyle='rgb('+(66+k)+','+(66+k)+','+(73+k)+')';
        c.fillRect(i*64+(j%2)*32,j*32,63,31);
      }
      for(let i=0;i<35000;i++){
        c.fillStyle=rand()<.5?'#ffffff11':'#00000021';
        c.fillRect(rand()*512,rand()*512,1.5,1);
      }
    });
    paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(6,2);
    const plaza=new T.Mesh(plane,new T.MeshLambertMaterial({map:paving,emissive:'#111622'}));
    plaza.rotation.x=-pi/2;plaza.scale.set(59.5,18.4,1);plaza.position.set(0,.017,-128.6);root.add(plaza);
    for(side of sides){
      room(side<0);waterside();if(side<0)lucidDisplay();
    }
    // End caps facing the store entrance. Products on the old opaque shelf were hidden.
    for(const v of [10.8,13.8,16.8]){
      for(let j=0;j<3;j++){
        box(7.83,.25+j*.414,v,.25,.044,.98,cream);
        for(let i=0;i<5;i++){
          glow(7.81,.411+j*.414,v-.37+i*.184,.155,.282,.166,pick());
          glow(7.81,.44+j*.414,v-.37+i*.184,.161,.058,.17,cream);
        }
      }
      glow(7.92,1.4,v,.24,.09,1,'#f7c680');
    }
    for(let i=0;i<36;i++)box(-13,.102,-22.22+i*.299,4.1,.04,.29,i%3?'#946348':'#81543d');
    for(const [k,c] of [gold,'#e47751','#69c7aa'].entries())glow(.83,3.26-k*.134,14,.073,.125,11.7,c);
    sign(.19,3.09,14,3.86,.55,'Night Market','O P E N    /    2 4 H');
    for(const v of [10,18]){
      for(let i=0;i<4;i++){
        box(2,.88+i*.4,v,.58,.045,2.86,cream);
        for(let k=0;k<15;k++)disk(2,1.04+i*.4,v-1.27+k*.18,.071,.27,pick(),lit);
      }
      for(const u of [3,7,9])glow(u,3.17,v,.17,.043,2.7,cream);
    }
    // The last customer left a step-through bike against the solid window bay.
    // In the plane of the wheels, u is the distance along the street, y is height.
    const bike=(u,y,v,h,r,c=iron,x=.44)=>{
      const a=Math.atan2(h-y,v-u);
      box(x,(y+h)/2,17.64+(u+v)/2,r,r,Math.hypot(v-u,h-y)+r*.4,c,-a);
    };
    for(const u of [-.54,.54]){
      for(let i=0;i<36;i++){
        const a=i*pi/18,b=a+pi/18;
        for(const [r,w,c] of [[.319,.039,'#0d1320'],[.294,.012,'#b6b3a0']])
          bike(u+r*Math.cos(a),.35+r*Math.sin(a),u+r*Math.cos(b),.35+r*Math.sin(b),w,c);
        if(i%3===0)bike(u,.35,u+.29*Math.cos(a),.35+.29*Math.sin(a),.006,'#858787');
      }
      box(.44,.35,17.64+u,.11,.055,.055,brass);
    }
    for(const [u,y,v,h] of [[-.54,.35,-.2,.79],[-.54,.35,.02,.33],[.02,.33,-.23,.87],
      [.02,.33,.37,.76],[-.12,.54,.36,.83],[.54,.35,.32,1.04],[.32,1.04,.14,1.08]])
      bike(u,y,v,h,.036,'#3b6568');
    bike(-.57,.73,-.22,.73,.024);
    bike(.02,.33,.11,.18,.022,brass,.36);
    bike(.02,.33,-.07,.48,.022,brass,.52);
    bike(-.14,.4,-.26,.02,.019);
    box(.44,1.08,17.78,.53,.037,.046,iron);
    add(bulb,surface,.44,.887,17.39,.098,.047,.167,'#793d26');
    glow(.44,.686,17.05,.071,.044,.031,'#d25236');
    for(const x of [.265,.615]){
      for(const h of [.79,.86,.93,1])bike(.405,h,.758,h,.013,iron,x);
      for(let i=0;i<6;i++)bike(.41+i*.068,.79,.41+i*.068,1,.011,iron,x);
    }
    for(const z of [18.05,18.39])for(const h of [.79,.9,1])box(.44,h,z,.36,.015,.014,iron);
    // A folded paper bag and a baguette protrude above the wire rim.
    box(.44,.963,18.23,.215,.324,.17,'#c69659');
    add(bulb,surface,.43,1.147,18.23,.041,.208,.047,'#efbf76',.25);
    // Refrigerators against the rear wall leave the existing shopping aisles clear.
    for(let k=0;k<6;k++){
      const v=9.55+1.77*k;
      box(10.79,1.19,v,.34,2.36,1.74,iron);
      glow(10.59,1.22,v,.024,1.98,1.62,'#766653');
      glow(10.49,2.23,v,.16,.075,1.61,'#ffe5ae');
      for(let j=0;j<4;j++){
        box(10.48,.36+.44*j,v,.29,.046,1.61,cream);
        for(let i=0;i<8;i++){
          const z=v+(i-3.5)*.188;
          disk(10.48,.543+.44*j,z,.073,.302,palette[(k+j+Math.floor(i/3))%palette.length],lit);
          glow(10.405,.533+.44*j,z,.018,.063,.119,'#dfcfac');
        }
      }
      box(10.34,1.19,v-.7,.053,.58,.038,brass);
      add(cube,glass,10.39,1.22,v,.016,1.98,1.61,'#a8c6ce');
    }
    // Warm bands reflected outside the doorway break up into short wet glints.
    const threshold=texture(512,512,c=>{
      const g=c.createRadialGradient(256,335,0,256,335,251);
      g.addColorStop(0,'#ffd194bf');g.addColorStop(.6,'#fca55c41');g.addColorStop(1,'#ffbf8000');
      c.fillStyle=g;c.fillRect(0,0,512,512);
      for(let i=0;i<1800;i++){
        const u=rand()*512,v=rand()*512;
        c.fillStyle='rgba(255,218,152,'+(.49*Math.exp(-((u-256)**2)/15000)*v/512)+')';
        c.fillRect(u,v,rand()*17+2,rand()*1.8);
      }
    });
    const lightMat=new T.MeshBasicMaterial({map:threshold,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,opacity:.65});
    add(plane,lightMat,-1.65,.021,14,6.7,7.4,1,'#ffffff',-pi/2,0,pi/2);
    for(const v of [10,18]){
      pool(-.06,.023,v,3.95,3.8,'#ffae58');
      add(plane,spill,1,1.78,v,3.4,2.8,1,'#f9b864',0,-pi/2);
    }

    // The westward view ends in two low, overlapping ridges beyond the last houses.
    for(let j=0;j<8;j++){
      add(bulb,lit,-99-j%2*16,-6,-68+j*14,18,13+4*Math.sin(1.7*j),23,j%2?'#233143':'#172832');
    }
    // Above the waterline: low-poly petal shells surround tiny diffused cores.
    // Batching keeps the repeated flowers a handful of draw calls.
    side=1;
    for(const [i,[x,z,size,hue]] of riverLanterns.entries()){
      const u=x-13,v=z+126,y=.065;
      disk(u,y+.026,v,size*.40,.05,'#493f53',surface);
      for(let j=0;j<6;j++){
        const a=j*pi/3+i*.31;
        add(bulb,castResin,u+size*.50*Math.cos(a),y+.08,v+size*.50*Math.sin(a),
          size*.61,size*.27,size*.33,hue,0,-a,.18);
        add(bulb,frostedResin,u+size*.45*Math.cos(a),y+.108,v+size*.45*Math.sin(a),
          size*.45,size*.14,size*.21,hue,0,-a,.18);
      }
      add(bulb,lit,u,y+.139,v,size*.22,size*.15,size*.22,'#fae3bb');
    }
    for(const {g,m,items} of batches.values()){
      const mesh=new T.InstancedMesh(g,m,items.length);
      items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
      mesh.computeBoundingSphere();root.add(mesh);
    }
    batches.clear();
    const uniforms={time:{value:0},night:{value:0},homes:{value:new Float32Array(4)},
      lanternSites:{value:riverLanterns.map(([x,z])=>new T.Vector2(x,z))},
      lanternColors:{value:riverLanterns.map(([, , , hue])=>new T.Color(hue))}};
    const water=new T.Mesh(new T.PlaneGeometry(82,10),new T.ShaderMaterial({
      uniforms,vertexShader:`varying vec3 pos;
        void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader:`varying vec3 pos;uniform float time,night,homes[4];
        uniform vec2 lanternSites[${riverLanterns.length}];
        uniform vec3 lanternColors[${riverLanterns.length}];
        ${window.nightHaven.waterGLSL}
        void main(){
          vec3 d=normalize(pos-cameraPosition);
          vec3 n=waterNormal(pos.xz,time);
          vec3 ray=reflect(d,n);
          float wave=clamp(5.*n.z+2.*n.x,-.28,.28);
          float edge=ray.z<0.?-152.:-137.;
          float x=abs(pos.x+ray.x*(edge-pos.z)/((ray.z<0.?-1.:1.)*max(.08,abs(ray.z))));
          float dist=abs(mod(x-6.2+3.25,6.5)-3.25);
          float lights=(.047/(.043+dist*dist))*(.35+wave*1.5)*smoothstep(0.,.38,abs(d.z));
          float rail=abs(abs(pos.x)-2.17+wave);
          vec3 rgb=riverSky(d,n,night)+vec3(.95,.59,.29)*(.63*lights+.009/(.1+rail*rail));
          // Project the lights on the far bank through the view ray, then break
          // their reflections into interrupted strands below each warm window.
          if(ray.z<-.06){
            float hit=pos.x+ray.x*(-158.8-pos.z)/ray.z;
            float level=abs(ray.y*(-158.8-pos.z)/ray.z);
            float band=abs(mod(abs(hit)-6.+3.35,6.7)-3.35);
            float house=floor((abs(hit)-6.+3.35)/6.7);
            float light=homes[int(mod(house+(hit>0.?2.:0.),4.))];
            float ripple=.5+.5*sin(wave*9.+n.x*33.);
            float strand=band+1.78*wave;
            float tail=exp(-.23*level)*smoothstep(.06,.54,-ray.z);
            rgb+=vec3(.87,.45,.16)*tail*(.16+light)*(.1+.66*ripple)/ (1.+6.*strand*strand);
          }
          rgb+=vec3(.013,.032,.043)*(1.-night*.66)*(.8+wave);
          for(int i=0;i<${riverLanterns.length};i++){
            vec2 r=pos.xz-lanternSites[i];
            vec2 along=normalize(vec2(d.x,d.z-.00001));
            vec2 across=vec2(along.y,-along.x);
            float streak=abs(dot(r,across)+wave*.77);
            float tail=dot(r,along);
            float gleam=exp(-streak*streak*13.-tail*tail*1.65)*(.61+wave*1.54);
            rgb+=lanternColors[i]*gleam*.29;
          }
          gl_FragColor=vec4(rgb,1.);
          #include <colorspace_fragment>
        }`
    }));
    const still=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    water.rotation.x=-pi/2;water.position.set(0,.025,-143);root.add(water);
    root.visible=false;
    return {update(p,d,dt,homes){
      for(let i=0;i<4;i++)uniforms.homes.value[i]=homes[i].emissiveIntensity;
      root.visible=p.z< -62;
      uniforms.time.value=still?.matches?0:uniforms.time.value+dt;uniforms.night.value=d;
    }};
  }
  window.nightQuay=Object.freeze({build,inside,interaction,solids,riverLanterns,figurineColors});
})();
