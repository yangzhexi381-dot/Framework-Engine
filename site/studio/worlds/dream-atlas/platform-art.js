// FE / Dream Atlas: procedural architectural set.
export function buildPlatform(T, scene, routes, tex, box, mat) {
  const palette={concrete:0xb7b6a8, coping:0xc4c2ae, steel:0x43534f, enamel:0x344e46,
    tile:0xcfcbad, wood:0x947059, ballast:0x625f56, rust:0x6e5547, brass:0xc7a558};
  let seed=3976754;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const noise=(ctx,w,h,c,amplitude)=>{
    const pix=ctx.createImageData(w,h);
    for(let i=0;i<pix.data.length;i+=4){
      const v=(rng()-.5)*amplitude;
      for(let j=0;j<3;j++)pix.data[i+j]=c[j]+v;
      pix.data[i+3]=255;
    }
    ctx.putImageData(pix,0,0);
  };
  const paving=tex(512,512,(ctx,w,h)=>{
    noise(ctx,w,h,[201,199,184],38);
    for(let j=0;j<4;j++)for(let i=-1;i<4;i++){
      const x=i*128+(j%2)*64,y=j*128;
      ctx.fillStyle=`rgba(${rng()<.48?'78,75,66':'239,227,197'},${.05+rng()*.13})`;
      ctx.fillRect(x+2,y+2,126,126);
      ctx.fillStyle='#77776c';ctx.fillRect(x,y,128,2);ctx.fillRect(x,y,2,128);
      ctx.fillStyle='#c7c3b4';ctx.fillRect(x+3,y+3,122,1);
    }
    for(let i=0;i<1850;i++){
      ctx.fillStyle=rng()<.6?'#7f766530':'#e8e4cb45';
      ctx.fillRect(rng()*w,rng()*h,1+rng()*4,1+rng()*1.6);
    }
  });
  const jointHeight=tex(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#777777';ctx.fillRect(0,0,w,h);
    for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
      const x=col*128+(row%2)*64,y=row*128;
      ctx.fillStyle='#b8b8b8';ctx.fillRect(x+1,y+1,126,126);
      ctx.fillStyle='#d1d1d1';ctx.fillRect(x+3,y+3,122,122);
    }
  });jointHeight.colorSpace=T.NoColorSpace;
  const gravel=tex(256,256,(ctx,w,h)=>{
    noise(ctx,w,h,[83,79,71],44);
    for(let i=0;i<3300;i++){
      const x=rng()*w,y=rng()*h,s=1+rng()*4;
      ctx.fillStyle=['#7c756a','#62584c','#403e37','#95887a'][i%4];
      ctx.beginPath();ctx.moveTo(x-s,y);ctx.lineTo(x,y-s);ctx.lineTo(x+s,y-1);ctx.lineTo(x+1,y+s);ctx.fill();
    }
  });
  function repeating(map,x,y){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(x,y);map.anisotropy=4;return map;}
  const concrete=mat(palette.concrete),coping=mat(palette.coping), steel=mat(palette.steel,{metalness:.35});
  const enamel=mat(palette.enamel), wood=mat(palette.wood), rust=mat(palette.rust), brass=mat(palette.brass);
  const floor=mat(0xfff7ed,{map:repeating(paving,3,17),bumpMap:repeating(jointHeight,3,17),
    bumpScale:.017,roughness:.81,vertexColors:true});
  const trackbed=mat(0xffffff,{map:repeating(gravel,1,15)});
  const benchSteel=mat(0x343d37), rail=mat(0x92918b,{metalness:.48,roughness:.58});
  const glow=mat(0xffe3ad,{emissive:0xffcc70,emissiveIntensity:.52});
  const dark=mat(0x2f342c),cream=mat(palette.tile);
  const unit=new T.BoxGeometry(1,1,1), t=new T.Object3D();
  const instances=(material,entries)=>{
    if(!entries.length)return;
    const m=new T.InstancedMesh(unit,material,entries.length);
    entries.forEach(([x,y,z,w,h,d,ry=0],i)=>{
      t.position.set(x,y,z);t.rotation.set(0,ry,0);t.scale.set(w,h,d);t.updateMatrix();m.setMatrixAt(i,t.matrix);
    });
    scene.add(m);return m;
  };
  const bar=(a,b,w,m)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
    const o=new T.Mesh(unit,m);o.scale.set(w,v.length(),w);o.position.copy(p.addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());scene.add(o);
  };
  const plane=(w,h,m,x,y,z,ry=0)=>{
    const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);return o;
  };
  const face=(w,h,x,y,z,ry,draw)=>plane(w,h,new T.MeshBasicMaterial({map:tex(768,Math.round(768*h/w),draw),side:T.DoubleSide}),x,y,z,ry);
  const sign=(large,small,w,h,x,y,z,ry=0)=>face(w,h,x,y,z,ry,(c,W,H)=>{
    c.fillStyle='#253b35';c.fillRect(0,0,W,H);c.strokeStyle='#c4b382';c.lineWidth=3;c.strokeRect(13,13,W-26,H-26);
    c.fillStyle='#f0e4bf';c.textAlign='center';c.textBaseline='middle';c.font=`600 ${H*.36}px sans-serif`;c.fillText(large,W/2,H*.45,W-56);
    c.fillStyle='#c9b789';c.font=`${H*.15}px sans-serif`;c.fillText(small,W/2,H*.75,W-60);
  });
  // Deck, drainage and safety dimensions follow train rather than the dream portals.
  box(scene,0,-.14,-6,15.6,.68,57,concrete);
  const deckGeometry=new T.PlaneGeometry(15.6,57,22,66);
  const deckPosition=deckGeometry.attributes.position, deckColors=[];
  for(let i=0;i<deckPosition.count;i++){
    const x=deckPosition.getX(i),z=-deckPosition.getY(i)-6;
    const broad=Math.sin(x*.93+z*.12)*Math.sin(z*.41-x*.39);
    const worn=Math.exp(-Math.pow((x+2.6)/1.55,2));
    const edge=Math.exp(-Math.pow((x-7.2)/.68,2));
    const shade=.939+.041*broad+.035*worn-.074*edge;
    deckColors.push(shade,shade*.997,shade*(1-.022*worn));
  }
  deckGeometry.setAttribute('color',new T.Float32BufferAttribute(deckColors,3));
  const deck=new T.Mesh(deckGeometry,floor);
  deck.rotation.x=-Math.PI/2;deck.position.set(0,.203,-6);scene.add(deck);
  const shadow=tex(128,128,(c,W,H)=>{
    const gradient=c.createRadialGradient(W/2,H/2,W*.12,W/2,H/2,W*.48);
    gradient.addColorStop(0,'rgba(38,41,33,.32)');gradient.addColorStop(.65,'rgba(44,46,38,.18)');gradient.addColorStop(1,'rgba(44,46,38,0)');
    c.fillStyle=gradient;c.fillRect(0,0,W,H);
  });
  const shade=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const shadeGeometry=new T.PlaneGeometry(1,1);
  function contact(x,y,z,w,d){
    const o=new T.Mesh(shadeGeometry,shade);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.scale.set(w,d,1);scene.add(o);
  }
  contact(-2.35,.207,9.8,13.3,29);
  contact(9.28,.211,14.4,4.1,12.4);
  // The narrow oxide-red ribbon draws the eye through successive bays.
  const way=tex(128,256,(c,W,H)=>{
    noise(c,W,H,[142,104,88],30);
    c.fillStyle='#e2c9a9';c.fillRect(0,0,2,H);c.fillRect(W-2,0,2,H);
    for(let j=0;j<470;j++){
      c.fillStyle=j%3===0?'#58332430':'#b58c6e50';c.fillRect(rng()*W,rng()*H,1+rng()*2,1);
    }
  });
  const path=new T.Mesh(new T.PlaneGeometry(1.24,52.2),mat(0xffffff,{map:repeating(way,1,36)}));
  path.rotation.x=-Math.PI/2;path.position.set(-2.6,.206,-5.4);scene.add(path);
  const joints=[], sleepers=[], fasteners=[], tactile=[];
  for(let z=-34.25;z<22.6;z+=.49){
    joints.push([7.76,.222,z,.57,.035,.477]);
    for(const x of [7.34,7.44,7.54]) tactile.push([x,.214,z,.031,.033,.45]);
  }
  for(let z=-54;z<=32;z+=.64){
    sleepers.push([9.96,-.076,z,2.7,.114,.229]);
    for(const x of [9.22,10.68])fasteners.push([x,-.001,z,.23,.028,.14]);
  }
  instances(coping,joints);instances(brass,tactile);instances(wood,sleepers);instances(rust,fasteners);
  const track=new T.Mesh(new T.PlaneGeometry(4,88),trackbed);track.rotation.x=-Math.PI/2;track.position.set(10,-.135,-11);scene.add(track);
  for(const x of [9.22,10.68]){
    box(scene,x,-.021,-11,.13,.031,88,rust);box(scene,x,.039,-11,.053,.105,88,rail);
  }
  // Deep cantilever canopy. Laminate roof, visible trusses, ribs, gutter and fascia.
  const frames=[-.1,4.9,9.9,14.9,19.9];
  const sheet=mat(0x54706a,{metalness:.30});
  const ceiling=mat(0x888977,{metalness:.25});
  const window=mat(0xafcfc5,{transparent:true,opacity:.27,depthWrite:false});
  for(const z of frames){
    const x=-5.9;
    box(scene,x,.35,z,.49,.29,.49,concrete);box(scene,x,2.15,z,.18,3.37,.18,steel);
    box(scene,x,3.83,z,.38,.13,.35,steel);
    bar([x,3.86,z],[5.65,3.44,z],.105,steel);
    bar([x,4.49,z],[5.65,3.44,z],.123,steel);
    for(let i=0;i<5;i++){
      const a=i/5,b=(i+1)/5,x1=x+a*11.55,x2=x+b*11.55;
      bar([x1,4.49-a*1.05,z],[x2,3.86-b*.42,z],.069,steel);
    }
    box(scene,-2.2,3.62,z,.48,.08,.17,glow);
    box(scene,2.4,3.45,z,.48,.08,.17,glow);
  }
  function roofPanel(x,z,w,d,m,base=4.53){
    const o=box(scene,x,base-(x+5.9)*.091,z,w,.067,d,m);o.rotation.z=-.091;
  }
  roofPanel(-3.08,2.19,5.7,6.83,sheet);
  roofPanel(-3.08,8.64,5.7,6.06,window);
  roofPanel(-3.08,16.3,5.7,9.22,sheet);
  for(const z of [5.61,11.67])roofPanel(-3.08,z,5.75,.072,steel);
  for(const x of [-5.48,-4.28,-3.08,-1.88,-.68])roofPanel(x,8.64,.048,6.08,steel);
  roofPanel(2.75,2.45,5.85,7.31,sheet);
  roofPanel(2.75,8.95,5.85,5.72,window);
  roofPanel(2.75,16.88,5.85,10.12,sheet);
  const ribs=[];
  for(let z=-1;z<=20.6;z+=.41){
    ribs.push([2.75,3.67,z,5.85,.04,.025],[-3.08,4.25,z,5.7,.036,.027]);
  }
  const ribMesh=instances(ceiling,ribs);
  const m=new T.Matrix4();
  for(let i=0;i<ribs.length;i++){
    ribMesh.getMatrixAt(i,m);m.decompose(t.position,t.quaternion,t.scale);t.rotation.z=-.091;t.updateMatrix();ribMesh.setMatrixAt(i,t.matrix);
  }
  box(scene,5.69,3.48,9.84,.19,.19,22.4,steel);
  for(const z of [.3,19.9]){
    box(scene,-6.11,2.05,z,.078,3.69,.082,rust);
    bar([-6.11,3.86,z],[-5.82,4.16,z],.080,rust);
  }
  const woodSlats=[], metal=[], footprints=[];
  // View-side café deck, planting beds, worn timber seats and warm fixtures.
  const planks=tex(512,256,(c,W,H)=>{
    noise(c,W,H,[139,108,83],25);
    for(let i=0;i<170;i++){c.fillStyle=i%2?'#45322421':'#ffdfba35';c.fillRect(rng()*W,rng()*H,70+rng()*120,1);}
    for(let j=0;j<H;j+=32){c.fillStyle='#3b3027';c.fillRect(0,j,W,2);}
  });
  const terrace=box(scene,-7.02,.198,13.3,1.52,.041,11.8,mat(0xffffff,{map:repeating(planks,2,6)}));
  terrace.name='Timber café terrace';
  for(const z of [7.9,10.5,16.5,19.1,-5.7,-17.4]){
    const x=z>0?-5.64:4.4;
    footprints.push([x,z,.64,1.95,.35,.17]);
    for(let i=0;i<4;i++)woodSlats.push([x-.23+i*.14,.69,z,.125,.076,1.86]);
    for(let i=0;i<3;i++)woodSlats.push([x-.30,.86+i*.12,z,.064,.096,1.86]);
    for(const dz of [-.61,.61]){
      metal.push([x,.455,z+dz,.41,.45,.075],[x-.30,.90,z+dz,.055,.34,.064]);
    }
  }
  for(const z of [11.9,17.55]){
    const x=-6.9;
    box(scene,x,1.00,z,1.13,.065,.65,wood);
    box(scene,x,.57,z,.083,.80,.083,steel);
    box(scene,x,.25,z,.45,.07,.44,steel);
    for(const dz of [-.64,.61]){
      box(scene,x,.65,z+dz,.49,.06,.43,wood);
      box(scene,x,1.01,z+dz*1.32,.49,.37,.055,wood);
      for(const dx of [-.19,.19])metal.push([x+dx,.41,z+dz,.04,.43,.34]);
    }
  }
  instances(wood,woodSlats);instances(benchSteel,metal);
  // Vending machine at the terrace corner, modelled face and recessed dispenser.
  box(scene,-6.87,1.13,19.7,.86,1.86,.72,mat(0x8b5846));
  face(.75,1.45,-6.87,1.32,20.073,0,(c,W,H)=>{
    c.fillStyle='#d3c8a7';c.fillRect(0,0,W,H);c.fillStyle='#34433b';c.fillRect(46,52,W-183,H*.69);
    for(let j=0;j<4;j++)for(let i=0;i<7;i++){
      c.fillStyle=['#d6b66e','#9aa48a','#a76750','#d8c9a1','#5b786a'][(j*3+i)%5];c.fillRect(73+i*80,98+j*220,53,152);
      c.fillStyle='#e6ddc9';c.fillRect(74+i*80,149+j*220,50,24);
    }
    c.fillStyle='#383b32';c.fillRect(120,H*.81,W*.48,H*.10);c.fillRect(W*.85,H*.19,W*.06,H*.14);
  });
  const foliage=mat(0x668247),flower=mat(0xffffff);
  const flowers=new T.InstancedMesh(new T.IcosahedronGeometry(.10,1),flower,252);
  const stems=[];let index=0;
  for(const [x,z,len] of [[-7.33,7.2,2.4],[-7.33,14,2.4],[-7.33,20,1.64],[-7.41,-11,4.0],[-7.41,-22,4.5],[-7.41,-30,3.1]]){
    footprints.push([x,z,.72,len]);
    box(scene,x,.37,z,.72,.34,len,concrete);box(scene,x,.552,z,.64,.035,len-.09,dark);
    for(let i=0;i<42;i++){
      const xx=x+(rng()-.5)*.52, zz=z+(rng()-.5)*(len-.14), scale=.65+rng()*.65;
      const y=.60+rng()*.25;
      stems.push([xx,(y+.55)/2,zz,.031,y-.54,.032]);
      t.position.set(xx,y,zz);t.rotation.set(.22,rng()*6.2,.1);t.scale.set(scale,.49*scale,scale);t.updateMatrix();
      flowers.setMatrixAt(index,t.matrix);flowers.setColorAt(index++,new T.Color([0xe1bd4d,0xe4cb70,0xc9a138,0xedcf55,0xc7a34e][i%5]));
    }
  }
  scene.add(flowers);instances(foliage,stems);
  // Low railing preserves the view. Posts cast grounded contact shading via the floor trim.
  const fence=[];
  for(let z=-33;z<=22;z+=1.75)fence.push([-7.74,.71,z,.062,.98,.064]);
  instances(steel,fence);
  for(const y of [.49,.89,1.20])box(scene,-7.74,y,-5.5,.054,.039,57,steel);
  // The overhead line continues beyond the coach into the landscape.
  for(const z of [-43,-22,0,22.6]){
    box(scene,12.19,2.72,z,.105,5.45,.105,steel);
    bar([12.19,5.38,z],[9.9,4.87,z],.058,steel);
    bar([12.19,4.42,z],[9.9,4.87,z],.044,steel);
  }
  for(const z of [-43,-22,0]){
    const z2=z===-43?-22:z===-22?0:22.6, mid=(z+z2)/2;
    bar([9.9,4.87,z],[9.9,4.58,mid],.019,steel);
    bar([9.9,4.58,mid],[9.9,4.87,z2],.019,steel);
  }
  for(const z of [19.8,4.65,-11,-22,-32]){
    box(scene,6.95,1.8,z,.068,3.2,.071,steel);
    box(scene,6.74,3.40,z,.47,.054,.085,steel);
    box(scene,6.51,3.37,z,.21,.093,.13,glow);
  }
  sign('Valley Platform','DREAM ATLAS  /  PLATFORM 01',2.68,.59,-3.83,3.01,15.02);
  sign('01  Lightbound →','BOARDING',2.65,.55,2.5,2.97,15.02);
  sign('Dream Gates ↑','DREAM ATLAS',2.24,.53,-.7,2.93,4.86);
  // A two-sided station clock establishes the canopy's scale without crossing the walking plane.
  const clockX=-2.55,clockY=2.67,clockZ=7.75,clockR=.31;
  box(scene,clockX,3.589,clockZ,.061,1.24,.071,steel);
  const clockRim=new T.Mesh(new T.CylinderGeometry(clockR+.03,clockR+.03,.13,40),brass);
  clockRim.rotation.x=Math.PI/2;clockRim.position.set(clockX,clockY,clockZ);scene.add(clockRim);
  const dial=tex(512,512,(c,W,H)=>{
    const r=W/2; c.translate(r,r); c.fillStyle='#e9ddbe';
    c.beginPath();c.arc(0,0,r-4,0,Math.PI*2);c.fill();
    c.strokeStyle='#394036';c.lineCap='round';
    for(let j=0;j<60;j++){
      const a=j*Math.PI/30,b=j%5?211:197;
      c.lineWidth=j%5?2:6;c.beginPath();c.moveTo(b*Math.sin(a),-b*Math.cos(a));c.lineTo(227*Math.sin(a),-227*Math.cos(a));c.stroke();
    }
    for(const [x,y,width] of [[-78,-65,17],[65,-156,10]]){c.lineWidth=width;c.beginPath();c.moveTo(0,0);c.lineTo(x,y);c.stroke();}
    c.fillStyle='#9c543a';c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();
  });
  for(const side of [-1,1]){
    const face=new T.Mesh(new T.CircleGeometry(clockR,40),new T.MeshBasicMaterial({map:dial}));
    face.position.set(clockX,clockY,clockZ+side*.068);face.rotation.y=side<0?Math.PI:0;scene.add(face);
  }
  // Train skin: glazing with divided panes, doors, vents and underframe.
  const car=mat(0x3c5b51,{metalness:.27,roughness:.57}), skirt=mat(0x38453d), deep=mat(0x32443d);
  const glazing=face(10.0,.72,8.829,1.97,14.48,-Math.PI/2,(c,W,H)=>{
    c.fillStyle='#556952';c.fillRect(0,0,W,H);
    for(let i=0;i<6;i++){
      const x=15+i*127,g=c.createLinearGradient(x,0,x+105,H);
      g.addColorStop(0,'#9daaa2');g.addColorStop(.37,'#72897b');g.addColorStop(.69,'#e3c990');g.addColorStop(1,'#907343');
      c.fillStyle='#2b3a33';c.fillRect(x-4,1,111,H-2);c.fillStyle=g;c.fillRect(x,4,103,H-8);
      c.fillStyle='#d8d0ab70';c.fillRect(x+3,6,99,3);c.fillStyle='#505849';c.fillRect(x+41,5,2,H-10);
    }
  });
  glazing.name='Everlight divided coach windows';
  box(scene,9.95,1.43,14.45,2.20,2.22,10.63,car);
  box(scene,9.95,.49,14.45,2.26,.31,10.77,skirt);
  box(scene,8.833,1.47,14.45,.026,.105,10.46,cream);
  box(scene,8.834,1.33,14.45,.025,.041,10.46,brass);
  box(scene,9.95,2.61,14.45,2.19,.26,10.71,deep);
  box(scene,9.95,2.77,14.45,1.70,.095,10.56,steel);
  for(const z of [9.73,19.15]){
    box(scene,8.825,1.39,z,.034,1.79,.68,deep);
    box(scene,8.793,1.97,z,.017,.52,.44,mat(0x9b9b7a,{metalness:.3}));
    box(scene,8.783,1.25,z+.24,.018,.112,.059,brass);
    box(scene,8.775,.53,z,.16,.086,.73,steel);
  }
  for(const z of [11,11.8,17,17.8])for(const x of [9.21,10.69]){
    const wheel=new T.Mesh(new T.CylinderGeometry(.29,.29,.12,18),dark);
    wheel.position.set(x,.21,z);wheel.rotation.z=Math.PI/2;scene.add(wheel);
  }
  for(const [id,x,z] of routes){
    if(id==='train')continue;
    footprints.push([x,z,1.22,2.64,.13,.42]);
    box(scene,x,.218,z,1.22,.045,2.64,coping);
    for(const dz of [-1.29,1.29])box(scene,x,.244,z+dz,.94,.022,.047,brass);
  }
  // The paving repeats in tile space. Its ambient visibility spans the deck
  // just once, including the instanced bench feet omitted from the shadow map.
  for(const z of frames)footprints.push([-5.9,z,.49,.49]);
  for(const [x,y,z,w,h,d] of metal)if(y-h*.5<.25)footprints.push([x,z,w,d,.13,.69]);
  floor.aoMap=tex(256,1024,(ctx,w,h)=>{
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
    // Canvas top = north edge of the rotated plane (v=1).
    ctx.scale(w/15.6,h/57);ctx.translate(7.8,34.5);
    ctx.fillStyle='black';ctx.shadowColor='black';
    for(const [x,z,width,depth,spread=.22,opacity=.56] of footprints){
      ctx.shadowBlur=spread*h/57;ctx.globalAlpha=opacity;
      ctx.fillRect(x-width/2,z-depth/2,width,depth);
    }
  });
  floor.aoMap.colorSpace=T.NoColorSpace;
  floor.aoMapIntensity=.87;
  return (x,z)=>x>=-7.8&&x<=8.05&&z>=-34.5&&z<=22.5?.203:null;
}
