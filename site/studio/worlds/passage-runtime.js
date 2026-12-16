// Authored walking connections. URLs are derived only from these four known endpoints.
(()=>{
  'use strict';
  const endpoints=Object.freeze({
    'last-summer':{pair:'coast',end:0,x:74,z:2,dx:1,dz:0,name:'夏日小镇',sign:'海边步道 · 最后一天'},
    city:{pair:'coast',end:1,x:-1.6,z:-122,dx:0,dz:-1,name:'最后一天',sign:'海边步道 · 夏日小镇'},
    'two-seventeen':{pair:'river',end:0,x:5.05,z:-27.55,dx:0,dz:1,name:'凌晨两点十七分',sign:'跨河步桥 · 透明之夜'},
    night:{pair:'river',end:1,x:0,z:-129.5,dx:0,dz:-1,name:'透明之夜',sign:'跨河步桥 · 凌晨两点十七分'},
  });
  const pairs=Object.freeze({coast:['last-summer','city'],river:['two-seventeen','night']});
  const size=6.4;
  const base=document.currentScript.src?new URL('.',document.currentScript.src):new URL('../',location.href);
  const arriveQuery='passage-arrival';
  function approach(route,x,z){
    const px=x-route.x,pz=z-route.z;
    return {along:px*route.dx+pz*route.dz,across:px*route.dz-pz*route.dx};
  }
  function arrival(id,search=location.search){
    const p=Object.hasOwn(endpoints,id)?endpoints[id]:null;
    if(!p||new URLSearchParams(search).get(arriveQuery)!==p.pair)return null;
    // Step off the shelter approach and face diagonally into the avenue.
    if(id==='two-seventeen')return {x:3.1,z:-27.55,yaw:2.48,pitch:0};
    return {x:p.x+p.dx*2.4,z:p.z+p.dz*2.4,yaw:Math.atan2(p.dx,p.dz),pitch:0};
  }
  function corridor(id){
    const p=Object.hasOwn(endpoints,id)?endpoints[id]:null;if(!p)return null;
    return new URL('passage.html?route='+p.pair+'&from='+p.end,base);
  }
  function world(id,lightboundArrival=false){
    const p=Object.hasOwn(endpoints,id)?endpoints[id]:null;if(!p)return null;
    const target=new URL(p.end===0?'../':'dream-atlas/index.html',base);
    target.searchParams.set('world',id);
    target.searchParams.set(arriveQuery,p.pair);
    if(lightboundArrival)target.searchParams.set('arrival','lightbound');
    return target;
  }
  function leave(id){
    const url=corridor(id);if(!url)return;
    if(parent!==window)parent.postMessage({channel:'fe-dream-passage',id},location.origin);
    else location.assign(url.href);
  }
  const tiers={
    low:[[2,1400000],[1.25,760000]],
    balanced:[[2.25,2400000],[1.65,1500000]],
    high:[[2.5,4000000],[1.95,2300000]],
  };
  function density(w,h,dpr,quality,old,moving){
    const [max,pixels]=(tiers[quality]??tiers.balanced)[moving?1:0];
    return Math.max(old,Math.min(dpr,max,Math.sqrt(pixels/(w*h))));
  }
  function motion(){
    let previous=null,until=0,active=false;
    return {get active(){return active;}, update(camera,resize,now=performance.now()){
      const state=[camera.position.x,camera.position.y,camera.position.z,camera.quaternion.x,camera.quaternion.y,camera.quaternion.z,camera.quaternion.w];
      if(previous){
        const shift=Math.hypot(state[0]-previous[0],state[1]-previous[1],state[2]-previous[2]);
        const alignment=state.slice(3).reduce((s,v,i)=>s+v*previous[i+3],0);
        if(shift>.012||1-Math.abs(alignment)>0.000006)until=now+420;
      }
      previous=state;
      const next=now<until;if(next!==active){active=next;resize();}
    }};
  }
  // On arrival a WebView may still be reclaiming the previous scene's GPU
  // allocations. Start lean, then raise the cap only after sustained headroom.
  function landing(id,search=location.search){
    let tier=0,frames=0,previous=0,good=0,slow=0;
    const active=!!arrival(id,search)&&(navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches);
    return {
      cap(ratio,w,h){
        if(!active)return ratio;
        const [max,pixels]=[[1,380000],[1.3,630000],[2,1400000]][tier];
        return Math.min(ratio,max,Math.sqrt(pixels/(w*h)));
      },
      frame(ms,resize){
        if(!active)return;
        const elapsed=ms-previous;previous=ms;
        if(elapsed<=0||elapsed>500){frames=good=slow=0;return;}
        frames++;
        good=elapsed<=32?good+1:0;
        slow=elapsed>65?slow+1:0;
        if(good>=55&&frames>=72&&tier<2){tier++;frames=good=slow=0;resize();}
        else if(slow>=5&&tier>0){tier--;frames=good=slow=0;resize();}
      },
    };
  }
  function capture(element,pointerId){
    try{element.setPointerCapture(pointerId);}catch{
      // Some embedded browsers lose implicit capture during a page transition.
      // Input whose pointer is still over the stick remains usable.
    }
  }
  // Each new press on the pad can reclaim it after a missing pointerup.
  // Native touch keeps its original target even when WebView capture fails.
  function bindStick(pad,state,move,reset){
    let finger=null;
    function stop(){
      finger=null;
      state.id=null;
      reset();
    }
    pad.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      finger=null;
      state.id=e.pointerId;
      capture(pad,e.pointerId);
      move(e);
      e.preventDefault();
    });
    window.addEventListener('pointermove',e=>{
      if(finger===null&&state.id===e.pointerId)move(e);
    },true);
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      window.addEventListener(type,e=>{
        if(finger===null&&state.id===e.pointerId)stop();
      },true);
    }
    function touch(e){
      const point=Array.from(e.changedTouches).find(t=>e.type==='touchstart'||t.identifier===finger);
      if(!point)return;
      if(e.cancelable)e.preventDefault();
      if(e.type==='touchend'||e.type==='touchcancel'){stop();return;}
      finger=point.identifier;
      state.id='touch:'+finger;
      move({pointerId:state.id,clientX:point.clientX,clientY:point.clientY});
    }
    for(const type of ['touchstart','touchmove','touchend','touchcancel']){
      pad.addEventListener(type,touch,{passive:false});
    }
    window.addEventListener('blur',stop);
    window.addEventListener('pagehide',stop);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  }
  // One surface in Studio receives both fingers. No capture transfer through
  // the world iframe is needed, and Studio menus remain above this layer.
  function riverControls(stick,drive,release,look){
    const frame=window.frameElement;
    if(!frame||!navigator.maxTouchPoints)return;
    const host=frame.ownerDocument,view=host.defaultView;
    const layer=host.createElement('div');
    layer.id='river-controls';
    layer.style.cssText='position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none';
    frame.after(layer);
    const controller=new AbortController(),options={signal:controller.signal};
    let walk=null,turn=null;
    function clear(){walk=turn=null;release();}
    function start(id,x,y){
      const b=stick.getBoundingClientRect();
      if(b.width&&Math.hypot(x-b.left-b.width/2,y-b.top-b.height/2)<b.width*.72){
        walk=id;
        drive(x,y);
      }else turn={id,x,y};
    }
    function move(id,x,y){
      if(id===walk)drive(x,y);
      else if(turn?.id===id){
        look(x-turn.x,y-turn.y);
        turn={id,x,y};
      }
    }
    function end(id){
      if(walk===id){walk=null;release();}
      if(turn?.id===id)turn=null;
    }
    for(const type of ['touchstart','touchmove','touchend','touchcancel']){
      layer.addEventListener(type,event=>{
        if(event.cancelable)event.preventDefault();
        for(const t of event.changedTouches){
          const id='t'+t.identifier;
          if(type==='touchstart')start(id,t.clientX,t.clientY);
          else if(type==='touchmove')move(id,t.clientX,t.clientY);
          else end(id);
        }
      },{passive:false});
    }
    // Mouse, pen and pointer-only browsers.
    const nativeTouch='ontouchstart' in view;
    layer.onpointerdown=e=>{
      if(e.button!==0||(nativeTouch&&e.pointerType==='touch'))return;
      capture(layer,e.pointerId);
      start(e.pointerId,e.clientX,e.clientY);
    };
    layer.onpointermove=e=>move(e.pointerId,e.clientX,e.clientY);
    layer.onpointerup=layer.onpointercancel=layer.onlostpointercapture=e=>end(e.pointerId);
    view.addEventListener('blur',clear,options);
    host.addEventListener('visibilitychange',clear,options);
    window.addEventListener('pagehide',clear,options);
    return ()=>{clear();controller.abort();layer.remove();};
  }
  function crossing(id,go=leave){
    const p=Object.hasOwn(endpoints,id)?endpoints[id]:null;if(!p)return null;
    let armed=false,done=false,previous=null;
    return (x,z,enabled)=>{
      if(!enabled||done){armed=false;previous=null;return false;}
      const {along,across}=approach(p,x,z);
      if(Math.abs(across)>1.34||along<-.5||along>size+.8)armed=false;
      else if(along>=0&&along<=2.85)armed=true;
      const crossed=armed&&previous!==null&&previous<size&&along>=size&&along-previous<2;
      previous=along;
      if(crossed){done=true;go(id);}
      return crossed;
    };
  }
  function build(T,scene,id,height){
    const p=Object.hasOwn(endpoints,id)?endpoints[id]:null;if(!p)return;
    const coast=p.pair==='coast',group=new T.Group(), geometry=new T.BoxGeometry(1,1,1);
    group.name='Walkable passage: '+p.sign;
    group.rotation.y=Math.atan2(p.dx,p.dz);
    group.position.set(p.x,0,p.z);scene.add(group);
    const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.82,...extra});
    const floor=material(coast?0xc8ae88:0x43516b), rail=material(coast?0x66594a:0x283b53,{metalness:.38});
    const glow=material(coast?0xddb479:0x9ec5ff,{emissive:coast?0x815423:0x436aac,emissiveIntensity:.9});
    const y=(x,z)=>height(p.x+p.dx*z+p.dz*x,p.z+p.dz*z-p.dx*x);
    const batches=new Map(),o=new T.Object3D();
    const store=m=>{o.updateMatrix();if(!batches.has(m))batches.set(m,[]);batches.get(m).push(o.matrix.clone());};
    const box=(m,x,Y,z,w,h,d,rot=0)=>{
      o.position.set(x,Y,z);o.scale.set(w,h,d);o.rotation.set(rot,0,0);store(m);
    };
    for(let j=0;j<10;j++){
      const z=(j+.5)*size/10,Y=y(0,z),pitch=-Math.atan2(y(0,z+.28)-y(0,z-.28),.56);
      box(floor,0,Y+.082,z,2.2,.07,size/10-.019,pitch);
      if(j%2===0)for(const x of [-1.11,1.11])box(glow,x,y(x,z)+.15,z,.075,.052,.38,pitch);
    }
    const up=new T.Vector3(0,1,0);
    for(const x of [-1.25,1.25]){
      for(let j=0;j<4;j++){
        const z=.65+j*1.82;box(rail,x,y(x,z)+.57,z,.083,1.02,.083);
        if(j){
          const a=new T.Vector3(x,y(x,z-1.82)+1.02,z-1.82),b=new T.Vector3(x,y(x,z)+1.02,z);
          const v=b.clone().sub(a);
          o.position.copy(a.addScaledVector(v,.5));o.scale.set(.064,v.length(),.064);
          o.quaternion.setFromUnitVectors(up,v.normalize());store(rail);
        }
      }
    }
    const c=document.createElement('canvas');c.width=768;c.height=144;
    const g=c.getContext('2d');g.fillStyle=coast?'#473a2e':'#14273c';g.fillRect(0,0,768,144);
    g.strokeStyle=coast?'#aa8e64':'#7699c0';g.lineWidth=3;g.strokeRect(10,10,748,124);
    g.fillStyle='#f4ebd9';g.font='bold 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(p.sign+'  ↑',384,75,690);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const face=new T.Mesh(new T.PlaneGeometry(2.22,.42),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    face.position.set(0,y(0,.53)+2.55,.53);face.rotation.y=Math.PI;group.add(face);
    for(const x of [-1.18,1.18])box(rail,x,y(x,.53)+1.32,.53,.073,2.66,.073);
    for(const [m,rows] of batches){
      const batch=new T.InstancedMesh(geometry,m,rows.length);rows.forEach((matrix,i)=>batch.setMatrixAt(i,matrix));
      batch.computeBoundingSphere();group.add(batch);
    }
  }
  window.fePassage=Object.freeze({endpoints,pairs,size,arrival,corridor,world,leave,density,motion,landing,capture,bindStick,riverControls,crossing,build});
})();
