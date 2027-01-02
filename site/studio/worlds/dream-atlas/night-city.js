/* Transparent Night street art: deterministic, shared 3D geometry. */
(function () {
  'use strict';
  function rng(seed) {
    let s=seed>>>0;
    return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
  }
  // A deterministic, connected woody scaffold. Side limbs originate along
  // the actual trunk, taper through a mid-joint and split into finer twigs.
  // Keep the existing crown centres, tree locations and random sample count.
  function treePlan(x,z,detail=1) {
    const random=rng(Math.round(x*1009+z*7907+4313));
    const stem=[[x,0,z],[x-.04,1.78,z+.035],[x+.14,3.35,z-.08]];
    const lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
    const branches=[{a:stem[0],b:stem[1],radius:.22},{a:stem[1],b:stem[2],radius:.1342}];
    const leaves=[];
    const count=Math.round(7+3*detail);
    for(let i=0;i<count;i++){
      const angle=i*2.39996+(random()-.5)*.55, reach=1.0+random()*1.45;
      const level=2.05+random()*1.15;
      const base=lerp(stem[1],stem[2],(level-stem[1][1])/(stem[2][1]-stem[1][1]));
      const tip=[x+Math.cos(angle)*reach,3.5+random()*1.45,z+Math.sin(angle)*reach];
      const radius=.075+random()*.035,mid=lerp(base,tip,.58);
      mid[1]+=.11;mid[0]-=.10*Math.sin(angle);mid[2]+=.10*Math.cos(angle);
      branches.push({a:base,b:mid,radius},{a:mid,b:tip,radius:radius*.61});
      const fork=[tip[0]-.47*Math.sin(angle),tip[1]+.19,tip[2]+.47*Math.cos(angle)];
      branches.push({a:mid,b:fork,radius:radius*.37});
      for(let j=0;j<Math.round(22+22*detail);j++){
        const theta=random()*Math.PI*2, rad=Math.sqrt(random())*.92;
        // Interleave two terminal clusters, with mostly upward-tilted leaves.
        const anchor=j%4===0?fork:tip;
        leaves.push({p:[anchor[0]+Math.cos(theta)*rad,anchor[1]+(random()-.4)*1.1,anchor[2]+Math.sin(theta)*rad],
          scale:.17+random()*.255,rotation:[random()*2.6,random()*6.28,random()*2.8],tone:random()});
      }
    }
    return {branches,leaves};
  }

  // Folded outline, gently swept tip and curved midrib. Only near leaves use
  // the extra vertices; the original four-triangle far proxy stays cheap.
  function leafGeometry(T,near,high=false){
    const geo=new T.BufferGeometry();
    if(near&&high){
      // Six perimeter triangles share a raised vein; finer tiers retain the
      // stronger curved outline without multiplying triangles across a town.
      geo.setAttribute('position',new T.Float32BufferAttribute([
        0,0,0,-.27,.27,0,-.34,.64,-.015,.035,1,.035,.34,.64,-.015,.27,.27,0,.005,.5,.09
      ],3));
      geo.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
    }else if(near){
      geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.32,.36,-.015,.006,.54,.095,.32,.45,-.015,.035,1,.035],3));
      geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);
    }else{
      geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.45,.44,0,0,.53,.12,.45,.44,0,0,1,0],3));
      geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);
    }
    geo.computeVertexNormals();return geo;
  }

  const bounds=Object.freeze({minX:-30,maxX:window.nightHaven?.east??30,minZ:window.starryRiver?.rear??-157,maxZ:17.85});
  const rect=(minX,maxX,minZ,maxZ)=>({minX,maxX,minZ,maxZ});
  // All visible barriers and walking restrictions use the same coordinates.
  const obstacles=Object.freeze([
    ...(window.nightHaven?.solids??[]),
    ...(window.nightAvenue?.solids??[]),
    ...(window.atlasObservatory?.solids??[]),
    ...(window.nightQuay?.solids??[]),
    ...(window.starryRiver?.solids??[]),
    rect(-8,8,-119,-103), // central garden
    // Pavilion perimeter and stair rails: the only roof entrance is the west landing.
    rect(-25,-14,-120,-119.8),rect(-25,-14,-106.2,-106),
    rect(-14.2,-14,-120,-106),rect(-25,-24.8,-120,-115),
    rect(-25,-24.8,-112,-106),
    rect(-28.9,-28.6,-135,-112),rect(-25.5,-25.2,-135,-115),
    rect(-28.9,-25,-112.2,-112),

    rect(14,14.36,-118,-114),rect(14,14.36,-110,-106), // shop entrance gap
    rect(24,24.36,-118,-106),rect(14,24.36,-118,-117.64),rect(14,24.36,-106.36,-106),
    rect(20.68,23.4,-115.7,-114.7),rect(20.68,23.4,-112.7,-111.7),
    rect(20.68,23.4,-109.7,-108.7),rect(16.2,19.2,-117.1,-116.1), // shelves & counter
    rect(-30,-2.3,-148,-138),rect(2.3,30,-148,-138), // river, bridge gap
    rect(-2.3,-2.05,-148,-138),rect(2.05,2.3,-148,-138),
    rect(5.14,6.36,-36.8,-33.2), // bus shelter seat and rear posts
    rect(13.14,13.79,-109.29,-107.4), // bicycle against the glazed bay
    rect(23.28,24,-117.36,-106.64), // refrigerators along the rear wall
    rect(13.12,14,-106.1,-104.4), // crates away from the shop entrance
    ...[-20,-13,13,20].map(x=>rect(x-1,x+1,-133.3,-132.75))
  ]);
  // The sky and domestic windows darken. Public lamps keep a legible path.
  function eveningLight(darkness, z=0) {
    const d=Math.max(0,Math.min(1,darkness));
    const far=Math.max(0,Math.min(1,(-z-5)/73));
    const avenue=1-d*(.19+.31*far);
    return {avenue,district:.77+.14*d,store:.94+.12*d};
  }
  // Three households sign off separately. One desk lamp stays on.
  function homeLight(d,i){
    if(i===3)return .84;
    const u=Math.min(1,Math.max(0,(d-[.24,.52,.78][i])/.105));
    return .82*(1-u*u*(3-2*u));
  }
  function blocked(x,z){
    if(window.nightHaven?.walkable(x,z))return false;
    return !(Math.abs(x)<=6.25&&z>=-90&&z<=17.85 ||
      Math.abs(x)<=29.6&&z>=-137.8&&z<=-88 ||
      Math.abs(x)<=1.99&&z>=-148.2&&z<=-137.7 ||
      Math.abs(x)<=29.6&&z>=-157.5&&z<=-148.1 || window.starryRiver?.inside(x,z));
  }

  // Stairs and rooftop are a height field over an enclosed, connected walkway.
  function height(x,z){
    if(x>29.6)return window.nightHaven?.height(x,z)??0;
    if(x>=-25&&x<=-14&&z>=-120&&z<=-106)return 6.61;
    if(x>=-28.6&&x<=-25&&z>=-115&&z<=-112)return 6.61;
    if(x>=-28.6&&x<=-25.5&&z>=-135&&z<=-115)return Math.min(6.61,Math.max(0,Math.ceil((z+135)/20*34)*6.61/34));
    return 0;
  }
  // World-scale stone, joinery and glass. The box batches span several city
  // blocks, so compute dimensions per instance, never from the batch bounds.
  // One periodic, linear mineral field for every building. R albedo variation,
  // G microsurface roughness, BA signed height slopes. Physical scale is set in
  // world metres, independent of the size or rotation of the individual façade.
  function facadeField(size){
    if(![512,1024,2048].includes(size))throw Error('Invalid night facade texture size');
    const random=rng(78231),noise=new Uint8Array(256*256);
    for(let i=0;i<noise.length;i++)noise[i]=random()*255;
    const height=new Uint8Array(size*size),data=new Uint8Array(size*size*4);
    // Precompute interpolation coordinates once per axis and frequency. Row
    // buffers cap temporary memory and avoid millions of per-texel divisions.
    function sampler(f){
      const first=new Uint16Array(size),second=new Uint16Array(size),blend=new Float32Array(size),row=new Float32Array(size);
      for(let i=0;i<size;i++){
        const v=i*f/size,k=Math.floor(v),q=v-k;
        first[i]=k&255;second[i]=((k+1)&(f-1))&255;blend[i]=q*q*(3-2*q);
      }
      return y=>{
        const y0=first[y]*256,y1=second[y]*256,t=blend[y],r=1-t;
        for(let x=0;x<size;x++){
          const i=first[x],j=second[x],s=blend[x],p=1-s;
          row[x]=r*(noise[y0+i]*p+noise[y0+j]*s)+t*(noise[y1+i]*p+noise[y1+j]*s);
        }
        return row;
      };
    }
    const broad=sampler(8),pebbles=sampler(64),pores=sampler(256),small=size>=1024?sampler(512):pores;
    for(let y=0;y<size;y++){
      const c=broad(y),g=pebbles(y),f=pores(y),m=small(y);
      for(let x=0;x<size;x++){
        const i=y*size+x,k=i*4,coarse=c[x],aggregate=g[x],fine=.75*f[x]+.25*m[x];
        const pore=Math.max(0,(92-fine)*.8);
        height[i]=Math.round(96+.18*coarse+.27*aggregate+.16*fine-pore*.18);
        data[k]=Math.round(128+(coarse-128)*.22+(aggregate-128)*.38+(fine-128)*.17);
        data[k+1]=Math.round(146+aggregate*.24+pore*.32);
      }
    }
    const mask=size-1;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x,k=i*4;
      data[k+2]=Math.max(0,Math.min(255,128+3*(height[y*size+((x+1)&mask)]-height[y*size+((x-1)&mask)])));
      data[k+3]=Math.max(0,Math.min(255,128+3*(height[((y+1)&mask)*size+x]-height[((y-1)&mask)*size+x])));
    }
    return data;
  }
  // The pool is diffuse light on wet pavement; the additional lobe is
  // evaluated from the real source and viewer, not painted camera-facing
  // rectangles. The same helper serves street lamps and shop windows.
  function wetSpill(T,m,source=null){
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-wet-dielectric-2';
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer);
      shader.uniforms.wetSourceUniform={value:source??new T.Vector3()};
      const varying='varying vec3 wetWorld,wetSourceWorld;\n';
      shader.vertexShader=varying+`
        uniform vec3 wetSourceUniform;
        #ifdef USE_INSTANCING
          attribute vec3 wetSource;
        #endif
      `+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 wetP=vec4(position,1.);
        #ifdef USE_INSTANCING
          wetP=instanceMatrix*wetP;
          wetSourceWorld=wetSource;
        #else
          wetSourceWorld=wetSourceUniform;
        #endif
        wetWorld=(modelMatrix*wetP).xyz;
      `);
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 wetView=cameraPosition-wetWorld,wetLight=wetSourceWorld-wetWorld;
        vec3 wetV=wetView*inversesqrt(max(dot(wetView,wetView),1e-6));
        vec3 wetL=wetLight*inversesqrt(max(dot(wetLight,wetLight),1e-6));
        vec3 wetH=wetV+wetL;
        wetH*=inversesqrt(max(dot(wetH,wetH),1e-6));
        vec2 wetST=wetWorld.xz;
        // Filter each wave in phase space before its wavelength falls below
        // two pixels. The wet patches stay fixed to the street during a turn.
        const mat2 wetWaves=mat2(31.,-9.,7.,89.);
        vec2 wetPhase=wetWaves*wetST;
        vec2 wetFootprint=abs(wetWaves*dFdx(wetST))+abs(wetWaves*dFdy(wetST));
        vec2 wetBand=1.-smoothstep(vec2(.95),vec2(3.1),wetFootprint);
        vec2 wetSlope=sin(wetPhase+sin(wetST.yx*vec2(4.9,3.7)))*wetBand;
        float wetPool=.5+.26*sin(wetST.x*2.1+wetST.y*.78)+.24*cos(wetST.y*1.9-wetST.x*.63);
        float wetPatch=smoothstep(.18,.84,wetPool+.07*wetSlope.x);
        vec3 wetN=normalize(vec3(wetSlope.x*.027,1.,wetSlope.y*.041));
        float wetNoH=clamp(dot(wetN,wetH),0.,1.);
        float wetF=.025+.62*pow(1.-clamp(dot(wetN,wetV),0.,1.),5.);
        // Keep a broad diffuse pool. A narrower reflected streak follows the
        // source-view plane and fades continuously towards a top-down view.
        vec2 wetAcross=vec2(-wetV.z,wetV.x);
        float wetSide=dot(wetH.xz-wetN.xz,wetAcross);
        float wetWidth=mix(24.,126.,wetPatch);
        float wetCore=pow(wetNoH,mix(15.,49.,wetPatch))/(1.+wetWidth*wetSide*wetSide);
        float wetSpec=wetCore*(.36+.64*wetPatch);
        float wetAtten=1./(1.+.033*dot(wetLight,wetLight));
        diffuseColor.rgb*=.74+wetSpec*wetAtten*(1.03+wetF);
        diffuseColor.a*=.78+.47*wetSpec;
      `);
    };
    return m;
  }
  function finishArchitecture(T,group,detail){
    const treated=new Set(),disposed=new Set();
    const size=detail<.65?512:detail<.9?1024:2048;
    const micro=new T.DataTexture(facadeField(size),size,size,T.RGBAFormat);
    micro.colorSpace=T.NoColorSpace;micro.wrapS=micro.wrapT=T.RepeatWrapping;
    micro.generateMipmaps=true;micro.minFilter=T.LinearMipmapLinearFilter;micro.magFilter=T.LinearFilter;
    micro.anisotropy=detail<.65?2:4;micro.needsUpdate=true;
    group.traverse(mesh=>{
      const m=mesh.material;
      if(mesh.geometry?.type!=='BoxGeometry'||!m||treated.has(m)||
        !(m.isMeshBasicMaterial||m.isMeshStandardMaterial||m.isMeshLambertMaterial))return;
      treated.add(m);
      m.addEventListener('dispose',()=>{disposed.add(m);if(disposed.size===treated.size)micro.dispose();});
      const before=m.onBeforeCompile,key=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>key+'-night-mineral-2';
      m.onBeforeCompile=function(shader,renderer){
        before.call(this,shader,renderer);
        shader.uniforms.cityMineral={value:micro};
        const vary='varying vec3 cityWorld,cityFace,citySpan; varying vec2 cityPanel;\n';
        shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          mat4 cityBasis=modelMatrix;
          #ifdef USE_INSTANCING
            cityBasis=cityBasis*instanceMatrix;
          #endif
          cityWorld=(cityBasis*vec4(position,1.)).xyz;
          cityFace=normalize(mat3(cityBasis)*normal);
          vec3 sizes=vec3(length(cityBasis[0].xyz),length(cityBasis[1].xyz),length(cityBasis[2].xyz));
          citySpan=abs(normal.x)>.5?sizes.zyx:sizes;
          cityPanel=vec2(abs(normal.x)>.5?position.z:position.x,position.y)+.5;
        `);
        shader.fragmentShader=vary+`
          uniform sampler2D cityMineral;
          float cityHash(vec2 v){
            vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
            p+=dot(p,p.yzx+33.33);
            return fract((p.x+p.y)*p.z);
          }
          float jointLine(vec2 uv,vec2 width){
            vec2 pixel=max(fwidth(uv),vec2(.001));
            vec2 edge=abs(fract(uv+.5)-.5);
            vec2 seam=(1.-smoothstep(width-pixel*.65,width+pixel*.65,edge))*
                      min(vec2(1.),width*2./pixel);
            return max(seam.x,seam.y);
          }
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          // The convenience store is treated in place, not rebuilt.
          // Bound the material finish to the actual room and the top
          // of the existing floor slab; the outdoor street is unchanged.
          bool storeRoom=cityWorld.x>14.28&&cityWorld.x<24.02&&cityWorld.z> -117.70&&cityWorld.z< -106.30;
          bool storeTile=storeRoom&&cityFace.y>.93&&cityWorld.y<.13;
          bool storePackage=storeRoom&&abs(cityFace.y)<.15&&cityWorld.y>.23&&cityWorld.y<2.28&&
              max(max(citySpan.x,citySpan.y),citySpan.z)<.49&&min(min(citySpan.x,citySpan.y),citySpan.z)>.095;
          vec2 cityST=storeTile?cityWorld.xz:vec2(dot(cityWorld.xz,vec2(cityFace.z,-cityFace.x)),cityWorld.y);
          vec4 cityMicro=texture2D(cityMineral,cityST*.32);
          vec2 citySlope=vec2(0.);float cityRough=0.;
          if(storeTile){
            vec2 tile=(cityWorld.xz-vec2(14.28,-117.70))/.60;
            float grout=jointLine(tile,vec2(.008,.008));
            float tileTone=cityHash(floor(tile))-.5;
            float grain=cityMicro.r-.5;
            // Existing merchandise shelves and counter supply contact
            // shadows without adding another shadow pass or new objects.
            float contact=100.;
            for(int rack=0;rack<3;rack++){
              vec2 d=max(abs(cityWorld.xz-vec2(22.1,-115.2+float(rack)*3.))-vec2(1.34,.52),vec2(0.));
              contact=min(contact,length(d));
            }
            vec2 counter=max(abs(cityWorld.xz-vec2(17.7,-116.6))-vec2(1.56,.56),vec2(0.));
            contact=min(contact,length(counter));
            float ao=mix(.76,1.,smoothstep(.02,.58,contact));
            diffuseColor.rgb*=ao*(1.+.12*tileTone+.16*grain-.38*grout);
            citySlope=(cityMicro.ba-.5)*(.13-.07*grout);
            cityRough=-.80+.30*grout+(cityMicro.g-.65)*.20;
          }else if(storePackage){
            // Small shelf objects are printed cartons rather than
            // uniformly luminous solid blocks. No new geometry or text.
            vec2 uv=cityPanel;
            float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
            float label=smoothstep(.17,.19,uv.y)*(1.-smoothstep(.64,.68,uv.y))*smoothstep(.075,.11,edge);
            float band=smoothstep(.74,.78,uv.y)*(1.-smoothstep(.88,.92,uv.y));
            float ink=.75+.25*cityHash(floor(vec2(cityWorld.x*8.,cityWorld.z*8.)));
            float code=1.-smoothstep(.36,.64,fract(uv.x*15.));
            code=mix(code,.5,smoothstep(.015,.07,fwidth(uv.x)));
            float barcode=(1.-smoothstep(.24,.28,abs(uv.x-.5)))*smoothstep(.23,.29,uv.y)*(1.-smoothstep(.35,.39,uv.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.15+vec3(.51,.48,.39)*ink,label*.66);
            diffuseColor.rgb*=1.-.23*band-.37*barcode*code;
            diffuseColor.rgb*=mix(.78,1.,smoothstep(.0,.065,edge));
            cityRough=.08;
          }else if(abs(cityFace.y)<.1 && citySpan.x>.28 && citySpan.y>.28){
            vec3 eye=normalize(cameraPosition-cityWorld);
            vec2 st=cityST;
            float grazing=pow(clamp(1.-abs(dot(eye,cityFace)),0.,1.),3.);
            float seed=cityHash(floor(vec2(st.x-sign(cityFace.z-cityFace.x)*cityPanel.x*citySpan.x,st.y-cityPanel.y*citySpan.y)*2.+.1));
            float y=cityPanel.y;
            if(citySpan.z<.075 && citySpan.y>.47 && citySpan.x>.4){
              // View-dependent sky rim, recessed edges, curtains and interior light falloff.
              vec2 frame=min(cityPanel,1.-cityPanel)*citySpan.xy;
              float inset=smoothstep(0.,.08,min(frame.x,frame.y));
              float curtain=sin(47.*cityPanel.x+seed*4.);
              float valance=smoothstep(.19,.25,abs(cityPanel.x-.5));
              diffuseColor.rgb*=mix(.56,1.,inset)*(.82+.24*y-valance*(.15+.095*curtain));
              vec3 ray=reflect(-eye,cityFace);
              float strip=pow(max(0.,1.-abs(ray.y+.065)*4.),4.);
              diffuseColor.rgb+=vec3(.062,.114,.185)*(.18+grazing+strip*.62)*inset;
              #ifdef NIGHT_CLEAR_GLASS
                diffuseColor.a=min(.57,diffuseColor.a+.3*grazing+.08*strip);
              #endif
            }else if(citySpan.x>1.35 && citySpan.y>1.2){
              bool brick=cityWorld.z> -88.||cityWorld.z< -157.;
              vec2 cell=st/(brick?vec2(.46,.194):vec2(1.25,.61));
              vec2 grid=cell;
              if(brick)grid.x+=.5*mod(floor(grid.y),2.);
              float mortar=jointLine(grid,brick?vec2(.013,.029):vec2(.006,.012));
              if(cityWorld.z> -88. && abs(cityFace.x)>.9 && abs(cityWorld.x)<13.){
                float lateral=citySpan.x*(1.-cityPanel.x)-.62;
                vec2 toLamp=vec2(lateral,cityWorld.y-2.03);
                diffuseColor.rgb+=vec3(.71,.32,.089)*exp(-1.54*length(toLamp*vec2(1.51,1.)));
              }
              // Material mipmaps preserve texture through movement; no screen-noise hash.
              float grain=cityMicro.r-.5;
              citySlope=(cityMicro.ba-.5)*(.65-.42*mortar);
              cityRough=cityMicro.g-.67;
              float relief=(cityHash(floor(grid))-.5)*.18;
              float ao=smoothstep(0.,.84,min(y,1.-y)*citySpan.y);
              float sky=clamp(.46+.46*cityFace.z-.22*cityFace.x,0.,1.);
              float damp=(1.-smoothstep(.16,1.05,y*citySpan.y))*(.7+.3*cityHash(floor(st*vec2(1.5,.6))));
              diffuseColor.rgb*= (.71+.29*ao)*(1.+relief-.34*mortar+.26*grain-.10*damp);
              diffuseColor.rgb+=vec3(.061,.091,.151)*(.21+sky*.48+.23*grazing)*(.45+.55*ao);
            }
          }
        `).replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          if(storePackage)totalEmissiveRadiance*=.28;
        `).replace('#include <opaque_fragment>',`
          // Analytic reflected image of the existing fluorescent ceiling
          // strip on satin ceramic, evaluated only on the real room floor.
          if(storeTile){
            vec3 v=normalize(cameraPosition-cityWorld);
            vec3 r=reflect(-v,vec3(0.,1.,0.));
            float t=(3.18-cityWorld.y)/max(.035,r.y);
            vec2 hit=cityWorld.xz+t*r.xz;
            float stripDistance=length(vec2(max(0.,abs(hit.x-19.2)-1.70),hit.y+112.));
            float fresnel=.035+.55*pow(1.-clamp(v.y,0.,1.),5.);
            float spec=exp(-stripDistance*stripDistance/(.20+.045*t*t));
            outgoingLight+=vec3(.47,.40,.30)*spec*fresnel*(.82+.18*cityMicro.r)*smoothstep(.025,.095,r.y);
          }
          #include <opaque_fragment>
        `).replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+cityRough*.45,.045,1.);
        `).replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          // Height gradient in façade coordinates, corrected for view-space derivatives.
          vec3 cityDx=dFdx(-vViewPosition),cityDy=dFdy(-vViewPosition);
          vec3 cityU=cross(cityDy,normal),cityV=cross(normal,cityDx);
          float cityDet=dot(cityDx,cityU);
          vec3 cityBump=(cityU*dot(citySlope,dFdx(cityST))+cityV*dot(citySlope,dFdy(cityST)))
            *sign(cityDet)/max(abs(cityDet),1.e-8);
          normal=normalize(normal-cityBump*(.18/max(1.,length(cityBump))));
        `);
        if(m.transparent)shader.fragmentShader='#define NIGHT_CLEAR_GLASS\n'+shader.fragmentShader;
      };
    });
    if(!treated.size)micro.dispose();
  }
  function create(THREE,group,quality) {
    const materials=new Map(),branches=[],leaves=[],treeSolids=[];
    const mat=(color,roughness=.86)=>{
      const key=color+':'+roughness;
      if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness}));
      return materials.get(key);
    };
    const trim=mat('#797975'),deep=mat('#343b40'),concrete=mat('#606363'),metal=mat('#79818a',.64);
    const slate=mat('#454b54'),paver=mat('#65676a'),joint=mat('#3a4147'),earth=mat('#383b31');
    const frame=mat('#4d565d'),glass=mat('#414b58',.34);
    const detail=Number.isFinite(quality?.vegetation)?quality.vegetation:.72;
    const brass=mat('#b18152',.43);
    const warmPane=new THREE.MeshBasicMaterial({color:'#ffc47d'});
    const duskPane=new THREE.MeshBasicMaterial({color:'#526988'});
    const haven=window.nightHaven?.build(THREE,group,detail);
    const avenue=window.nightAvenue?.build(THREE,group,detail);
    function facade(box,{side,front,z,width,depth,height,floors,index}){
      const outward=-side, edge=z+depth*.5-.62;
      // Recessed-looking entry with layered frame, canopy and riser.
      box(deep,front+outward*.09,1.04,edge,.16,2.04,1.04);
      box(frame,front+outward*.19,1.04,edge,.09,1.98,.86);
      box(glass,front+outward*.245,1.26,edge,.035,.91,.62);
      box(metal,front+outward*.27,.88,edge+.22,.035,.21,.035);
      box(concrete,front+outward*.35,2.17,edge,.83,.11,1.34);
      box(trim,front+outward*.24,.065,edge,.62,.13,1.25);
      box(warmPane,front+outward*.37,2.095,edge,.21,.037,.59);
      for(const dir of [-1,1]){
        box(brass,front+outward*.238,1.05,edge+dir*.45,.046,2.06,.044);
        box(frame,front+outward*.115,height*.5,z+dir*(depth*.5-.082),.16,height,.16);
      }
      box(trim,front+outward*.085,.24,z,.11,.46,depth-.17);
      for(let floor=0;floor<floors;floor++){
        const y=2.32*floor+2.2;
        box(deep,front+outward*.15,y,z,.21,.096,depth);
        box(brass,front+outward*.225,y+.055,z,.07,.027,depth-.07);
      }
      // Drainage pipe, parapet cap, varying service installations.
      box(metal,front+outward*.19,height*.5,z-depth*.5+.25,.09,height,.09);
      box(trim,front+outward*.14,height-.08,z,.32,.14,depth+.18);
      for(let f=1;f<floors;f++){
        if((index+f)%3===1)continue;
        const y=f*2.35+.83, zz=z+1.03;
        box(metal,front+outward*.19,y,zz,.29,.40,.63);
        box(deep,front+outward*.35,y,zz,.025,.31,.50);
        for(let k=0;k<4;k++)box(metal,front+outward*.37,y-.12+k*.08,zz,.025,.024,.48);
        box(frame,front+outward*.10,y-.32,zz,.12,.25,.035);
      }
      // Side-wall window recesses give the building volume at oblique views.
      const center=front+side*(width*.5+.02);
      for(let f=0;f<floors;f++){
        const y=1.25+f*2.31;
        for(const sign of [-1,1]){
          const zz=z+sign*(depth*.5+.015);
          box(deep,center,y,zz,.96,1.12,.075);
          for(const flank of [-1,1]){
            const dx=center+flank*width*.308;
            box(frame,dx,y,zz,.94,1.24,.076);
            box((f+index+flank)%4===0?warmPane:duskPane,dx,y,zz+sign*.052,.77,1.06,.031);
            box(deep,dx,y,zz+sign*.078,.035,1.1,.044);
            box(trim,dx,y-.614,zz+sign*.11,1.08,.076,.24);
          }
          box(glass,center,y,zz+sign*.045,.78,.94,.025);
          box(trim,center,y-.59,zz+sign*.10,1.13,.10,.26);
        }
      }
    }
    function tree(x,z){const plan=treePlan(x,z,detail);branches.push(...plan.branches);leaves.push(...plan.leaves);treeSolids.push(rect(x-.25,x+.25,z-.25,z+.25));}
    function street(box){
      // Thin paving joints and curbs follow the original pedestrian strip.
      for(const side of [-1,1]){
        const x=side*5.5;
        box(concrete,side*4.43,.055,-32,.15,.11,107);
        box(joint,x,.028,-32,.024,.006,106);
        for(let z=-83;z<20;z+=1.2)box(joint,x,.027,z,2.05,.007,.022);
        for(let z=-74;z<15;z+=17){
          box(earth,x,.038,z,1.15,.025,1.65);
          box(slate,x,.047,z-.88,1.27,.05,.07);
          box(slate,x,.047,z+.88,1.27,.05,.07);
        }
      }
      // Subtle transverse drain grates at the curb; no change to walk bounds.
      for(let z=-70;z<15;z+=19)for(const side of [-1,1]){
        box(deep,side*4.15,.007,z,.42,.012,.58);
        for(let k=0;k<5;k++)box(metal,side*4.15,.014,z-.21+k*.10,.38,.012,.027);
      }
    }

    const lights=[];
    const lampGlow=new THREE.MeshStandardMaterial({color:'#ffe1a2',emissive:'#ffc078',emissiveIntensity:.85,roughness:.46});
    const shopGlow=new THREE.MeshStandardMaterial({color:'#fff0c8',emissive:'#efd7aa',emissiveIntensity:.6,roughness:.6});
    const homes=['#ffc184','#ffb465','#ffd7a0','#ffbe79'].map(emissive=>
      new THREE.MeshStandardMaterial({color:'#282630',emissive,emissiveIntensity:.82}));
    const streetPools=[];
    const lampHardware=mat('#414951',.58), painted=mat('#687e78',.55);
    const woodSeat=mat('#89694d'), rainSteel=mat('#545d67',.48);
    function districtLamp(box,x,z,y=0,short=false){
      const h=short?.83:3.42;
      box(lampHardware,x,y+h*.5,z,short?.15:.115,h,short?.19:.115);
      box(lampHardware,x,y+h+.06,z,short?.25:.65,.12,short?.26:.36);
      box(lampGlow,x,y+h-.045,z,short?.20:.49,.10,short?.22:.29);
      streetPools.push({x,z,y:y+.032,h,short,bridge:short});
    }
    function placeSpill(glow,pool){
      const plane=new THREE.PlaneGeometry(1,1);
      const poolMaterial=wetSpill(THREE,new THREE.MeshBasicMaterial({map:pool,color:'#ffcc8d',transparent:true,opacity:.79,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
      const glareMaterial=new THREE.SpriteMaterial({map:glow,transparent:true,opacity:.52,depthWrite:false});
      spill.push(poolMaterial,glareMaterial);
      const sources=new Float32Array(streetPools.length*3);
      plane.setAttribute("wetSource",new THREE.InstancedBufferAttribute(sources,3));
      const reflections=new THREE.InstancedMesh(plane,poolMaterial,streetPools.length);
      const transform=new THREE.Object3D();
      transform.rotation.x=-Math.PI/2;
      streetPools.forEach(({x,y,z,h,short,bridge},i)=>{
        // Bridge footlights spill along the deck, not across the rail into midair.
        transform.scale.set(bridge?1.52:short?2.6:6.4,bridge?2.65:short?4.0:9.8,1);
        transform.position.set(bridge?x*.61:x,y,z);transform.updateMatrix();
        reflections.setMatrixAt(i,transform.matrix);
        sources.set([x,y+h-.045,z],i*3);
        if(!short){
          const aura=new THREE.Sprite(glareMaterial);
          aura.scale.set(2.12,2.12,1);aura.position.set(x,y+h-.08,z);group.add(aura);
        }
      });
      reflections.computeBoundingSphere();group.add(reflections);
    }
    const spill=[];
    function neighborhood(box){
      // A covered bus stop on the original avenue. Furniture stays on the sidewalk.
      const x=5.73,z=-35;
      box(rainSteel,x,2.47,z,1.31,.11,3.77);
      box(painted,x-.64,2.38,z,.06,.15,3.86);
      for(const edge of [-1,1]){
        box(rainSteel,x+.47,1.24,z+edge*1.70,.09,2.48,.09);
        box(rainSteel,x-.46,2.33,z+edge*1.71,1.05,.09,.09);
        box(painted,x+.33,.24,z+edge*1.11,.095,.48,.09);
      }
      box(woodSeat,x+.27,.49,z,.53,.11,2.72);
      box(woodSeat,x+.50,.83,z,.09,.30,2.68);
      box(glass,x+.51,1.59,z,.055,.93,3.30);
      box(painted,x+.44,1.72,z+1.06,.09,.74,.88);
      for(let k=0;k<4;k++)box(shopGlow,x+.384,1.51+k*.12,z+1.06,.018,.026,.55-k*.055);
      box(shopGlow,x,2.38,z,.12,.046,1.79);
      streetPools.push({x,z,y:.068,h:2.39,short:true});
      for(let k=0;k<4;k++)box(trim,-1.84+k*1.2,.011,-37,.52,.007,3.03);
      // A doorstep: delivery crates, a striped awning and warm threshold.
      for(let k=0;k<7;k++)box(k%2?painted:trim,13.48,2.72,-112+(k-3)*.59,1.15,.10,.59);
      box(shopGlow,13.30,2.655,-112,.13,.027,3.56);
      for(let k=0;k<4;k++){
        const zz=-105.86+k*.40,h=k%3===1?.61:.33;
        box(k%2?painted:woodSeat,13.56,h*.5,zz,.78,h,.34);
        box(deep,13.15,h-.085,zz,.03,.045,.21);
      }
      // Opposite-bank apartments in silhouette; no inaccessible stacked props
      // or walls laid across the promenade. Their windows frame the bridge.
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const xx=side*(6+i*6.7), zz=-161.5-(i%2)*.86, h=4.4+(i%3)*1.88;
        box(i%2?slate:deep,xx,h*.5,zz,5.86,h,5.3);
        box(trim,xx,h,zz,6.13,.17,5.57);
        box(brass,xx,h-.14,zz+2.74,6,.041,.085);
        box(deep,xx,h+.19,zz+2.47,5.96,.24,.13);
        for(const k of [-1,1]){
          box(frame,xx+k*2.77,h*.5,zz+2.734,.14,h,.195);
          box(brass,xx+k*2.77,h*.5,zz+2.84,.021,h,.025);
        }
        for(let j=0;j<18;j++)box(woodSeat,xx-2.77+j*.326,1.96,zz+3.1,.074,.086,1.04);
        for(let f=1;f<Math.floor(h/1.71);f++)box(trim,xx,.36+1.66*f,zz+2.71,5.78,.084,.16);
        // Slatted timber eaves and a single porch light beside the path.
        box(woodSeat,xx,2.04,zz+3.08,5.94,.11,1.03);
        box(deep,xx,2.13,zz+3.09,6.07,.1,1.08);
        for(const k of [-1,1])box(woodSeat,xx+k*2.71,1,zz+3.4,.1,2,.1);
        box(lampGlow,xx+side*2.37,1.61,zz+3.34,.24,.46,.23);
        for(const y of [1.37,1.85])box(deep,xx+side*2.37,y,zz+3.34,.3,.045,.29);
        for(let row=0;row<Math.floor(h/1.71);row++)for(let j=-1;j<=1;j++){
          const yy=1.18+row*1.66, dx=xx+j*1.5;
          box(frame,dx,yy,zz+2.68,.88,1.06,.075);
          const lit=j===0&&row===0||(i+3*j+row+side)%5===0;
          const home=(i+row+(side>0?2:0))%4;
          box(lit?homes[home]:glass,dx,yy,zz+2.73,.70,.84,.025);
          if(lit){
            box(deep,dx,yy+.115,zz+2.76,.71,.037,.04);
            box(deep,dx+side*.086,yy,zz+2.76,.034,.84,.04);
            box(woodSeat,dx-.26,yy+.04,zz+2.77,.12,.75,.04);
            box(painted,dx+.19,yy-.34,zz+2.81,.13,.13,.12);
          }
          box(trim,dx,yy-.49,zz+2.78,1.01,.09,.22);
        }
      }
      for(const side of [-1,1]){
        districtLamp(box,side*1.99,-139.6,.10,true);
        districtLamp(box,side*1.99,-146.3,.10,true);
        districtLamp(box,side*6.2,-152.4);
        districtLamp(box,side*16,-151.2);
        for(let i=0;i<5;i++)tree(side*(4.8+i*4.9),-156.1);
      }
    }
    const scope=window.atlasObservatory?.observatory(THREE,group,detail);
    let bar,quay;
    function expand(box,glow,pool){
      const fill=(material,x,z,w,d,y=.012)=>box(material,x,y-.035,z,w,.07,d);
      fill(slate,0,-82,8.8,18);
      fill(paver,0,-112.9,59.6,49.8);
      fill(paver,0,-152.8,59.6,9.6);
      bar=window.starryRiver?.build(THREE,group,detail);
      quay=window.nightQuay?.build(THREE,group,detail);
      fill(earth,0,-111,16,16,.09);
      for(const side of [-1,1]){
        box(concrete,side*8,.11,-111,.18,.22,16);
        box(concrete,0,.11,-111+side*8,16,.22,.18);
        for(let z=-134;z<-91;z+=11){
          districtLamp(box,side*10.2,side===1&&z===-112?-117.8:z);
          if(side===-1 && (z===-112||z===-123)){
            const light=new THREE.PointLight('#ffc889',11,13,2);
            light.position.set(side*10.2,3.18,z);group.add(light);lights.push({light,strength:11});
          }
        }
        for(let z=-116;z<=-106;z+=5)tree(side*5.8,z);
        tree(side*7,-123.2);
        for(let z=-133;z<=-93;z+=10){
          if(side===-1&&z<=-113)continue;
          box(trim,side*28,.28,z,1.1,.56,2.7);
          box(earth,side*28,.59,z,.96,.10,2.5);
        }
        for(let x=side*13;Math.abs(x)<28;x+=side*6){
          box(metal,x,.55,-137.5,.09,1.1,.09);
          box(metal,x,.98,-137.5,6,.075,.075);
        }
      }
      // West pavilion has a real exterior stair and a continuous roof deck.
      box(concrete,-19.5,3.2,-113,11,6.4,14);
      // West pavilion service bays, recessed lights and floor breaks.
      for(const y of [.21,3.14,6.17]){
        box(frame,-13.915,y,-113,.24,.157,14.09);
        box(brass,-13.776,y+.056,-113,.034,.029,14.03);
      }
      for(const end of [-1,1])for(let k=-2;k<=2;k++){
        const x=-19.5+k*1.94,z=-113+end*7.03;
        for(const y of [1.62,4.68]){
          box(frame,x,y,z,1.51,1.93,.149);
          box((k===end||k===-2)&&y<2?warmPane:duskPane,x,y,z+.094*end,1.36,1.72,.05);
          box(deep,x,y,z+.137*end,.056,1.8,.04);
          box(trim,x,y-.98,z+.19*end,1.72,.09,.37);
        }
      }
      box(trim,-19.5,6.49,-113,11.4,.24,14.4);
      for(let z=-118;z<=-108;z+=3.3){
        box(frame,-13.98,1.55,z,.12,1.85,1.48);
        box(shopGlow,-13.89,1.55,z,.06,1.55,1.18);
        box(frame,-13.98,4.55,z,.12,1.85,1.48);
        box(glass,-13.89,4.55,z,.06,1.55,1.18);
      }
      // Stair geometry follows height(x,z), including each riser and landing.
      const stepDepth=20/34, stepHeight=6.61/34;
      for(let j=0;j<34;j++){
        const z=-135+(j+.5)*stepDepth,h=(j+1)*stepHeight;
        box(concrete,-27.05,h*.5,z,3.1,h,stepDepth+.015);
        box(trim,-27.05,h-.027,z,3.13,.054,.09);
        if(j%4===0)for(const side of [-1,1]){
          const x=-27.05+side*1.54;
          box(metal,x,h+.48,z,.075,.96,.075);
        }
      }
      box(concrete,-26.8,6.48,-113.5,3.6,.26,3);
      for(const x of [-28.6,-25.5]){
        for(let j=0;j<34;j++){
          const z=-135+(j+.5)*stepDepth,h=(j+1)*stepHeight;
          box(metal,x,h+.91,z,.065,.075,stepDepth+.015);
        }
      }
      box(metal,-28.6,7.06,-113.5,.08,.9,3);
      for(const z of [-120,-106]){
        box(trim,-19.5,6.83,z,11,.44,.14);
        box(metal,-19.5,7.51,z,11,.06,.065);
        for(let x=-24.5;x<=-14.5;x+=2)box(metal,x,7.16,z,.065,.72,.065);
      }
      box(trim,-14,6.83,-113,.14,.44,14);
      box(metal,-14,7.51,-113,.065,.06,14);
      for(const [z,len] of [[-117.5,5],[-109,6]]){
        box(trim,-25,6.83,z,.14,.44,len);
        box(metal,-25,7.51,z,.065,.06,len);
      }
      // East convenience store: physical walls, a real open doorway, visible interior.
      for(const z of [-116,-108]){
        box(concrete,14.18,.42,z,.36,.84,4);
        box(concrete,14.18,2.94,z,.36,.72,4);
        for(const edge of [-1,1])box(concrete,14.18,1.7,z+edge*1.84,.36,1.72,.32);
      }
      box(concrete,24.18,1.65,-112,.36,3.3,12);
      box(concrete,19.18,1.65,-117.82,10.36,3.3,.36);
      box(concrete,19.18,1.65,-106.18,10.36,3.3,.36);
      box(trim,19.18,3.38,-112,10.7,.16,12.3);
      box(trim,14.15,2.98,-112,.42,.54,4);
      box(shopGlow,13.83,3.0,-112,.08,.38,3.5);
      // Recessed slat ceiling, bronze window jambs and the tile plinth.
      for(let j=0;j<30;j++)box(frame,13.88,2.756,-117.74+j*.395,.91,.058,.091);
      for(const z of [-117.72,-114.29,-109.71,-106.28]){
        box(frame,13.944,1.38,z,.143,2.76,.2);
        box(brass,13.859,1.38,z,.029,2.71,.061);
      }
      for(const z of [-116,-108]){
        box(trim,13.92,.801,z,.385,.076,3.56);
        box(warmPane,13.81,.739,z,.069,.021,3.42);
        for(let j=0;j<7;j++)box(frame,13.956,.41,z-1.47+.49*j,.067,.62,.472);
      }
      for(let i=0;i<8;i++)box(warmPane,13.84,2.704,-117.25+1.5*i,.17,.023,.17);
      box(deep,19.18,3.62,-112,10.24,.31,11.98);
      box(brass,19.18,3.802,-112,10.47,.063,12.08);
      // Glazed frontage has a transparent, walkable opening, not a texture doorway.
      const glazing=new THREE.MeshStandardMaterial({color:'#94b9c8',transparent:true,opacity:.19,roughness:.18,depthWrite:false});
      for(const z of [-116,-108]){
        // Frame the small decorative glazing on the solid facade.
        for(const edge of [-1,1]){
          box(frame,14.05,1.7,z+edge*1.48,.11,1.7,.075);
          box(frame,14.05,1.7+edge*.81,z,.11,.075,2.96);
        }
        box(glazing,14.08,1.7,z,.035,1.58,2.9);
      }
      box(glazing,14.05,2.73,-112,.04,.43,3.55);
      fill(trim,19.18,-112,9.65,11.3,.065);
      for(const z of [-115.2,-112.2,-109.2]){
        box(frame,22.1,.7,z,2.6,1.4,1);
        for(let row=0;row<3;row++){
          box(trim,22.1,.38+row*.39,z,2.55,.06,.93);
          for(let k=0;k<7;k++){
            const color=[lampGlow,shopGlow,slate,trim][(row+k)%4];
            box(color,21.06+k*.34,.52+row*.39,z,.19,.21,.28);
          }
        }
      }
      box(frame,17.7,.55,-116.6,3,1.1,1);
      box(trim,17.7,1.13,-116.6,3.14,.12,1.12);
      box(deep,17.1,1.29,-116.6,.6,.22,.42);
      box(shopGlow,19.2,3.18,-112,3.4,.06,.14);
      const streetLight=new THREE.PointLight('#ffcf90',9,13,2);
      streetLight.position.set(-2.36,4.04,4.4);group.add(streetLight);lights.push({light:streetLight,strength:9});
      const storeLight=new THREE.PointLight('#ffe6c0',26,17,2);
      storeLight.position.set(17.7,2.8,-112);group.add(storeLight);lights.push({light:storeLight,strength:32,store:true});
      // River and the bridge share the obstacle coordinates above.
      fill(concrete,0,-143,4.1,10.7,.11);
      for(const side of [-1,1]){
        for(let z=-148;z<=-138;z+=1.7)box(metal,side*2.15,.55,z,.1,1.1,.1);
      }
      // A few benches are placed away from the walkable bridge and shop approach.
      for(const x of [-20,-13,13,20]){
        box(trim,x,.48,-133,2,.12,.5);
        box(metal,x-.75,.25,-133,.12,.5,.42);
        box(metal,x+.75,.25,-133,.12,.5,.42);
        box(trim,x,.87,-133.23,2,.23,.10);
      }
      neighborhood(box);
      placeSpill(glow,pool);
    }
    const trail=[],canopies=[];
    function follow(player,mesh,dt){
      const last=trail[trail.length-1];
      const sample={x:player.x,z:player.z};
      if(!last||Math.hypot(last.x-sample.x,last.z-sample.z)>12){
        trail.length=0;trail.push(sample);
        if(Math.hypot(mesh.position.x-sample.x,mesh.position.z-sample.z)>12){
          mesh.position.x=sample.x;mesh.position.z=sample.z;
        }
      }else if(Math.hypot(last.x-sample.x,last.z-sample.z)>.35)trail.push(sample);
      if(trail.length>9){
        const next=trail[0],dx=next.x-mesh.position.x,dz=next.z-mesh.position.z,d=Math.hypot(dx,dz);
        if(d<.08)trail.shift();
        else{
          const t=Math.min(1,Math.max(0,dt)*4.6/d);
          mesh.position.x+=dx*t;mesh.position.z+=dz*t;
          mesh.rotation.y=Math.atan2(-dx,-dz);
        }
      }
      mesh.position.y=height(mesh.position.x,mesh.position.z)+.028;
    }
    function updateLight(darkness,player,dt,stage){
      for(const {z,near,far} of canopies){
        const distance=Math.abs(z-player.z);
        if(distance>52)near.visible=false;
        if(distance<46)near.visible=true;
        far.visible=!near.visible;
      }
      haven?.update(player,dt,darkness);
      avenue?.update(player,dt);
      scope?.update(player,dt,stage);
      if(bar)bar.visible=player.z< -87;
      homes.forEach((m,i)=>{m.emissiveIntensity=homeLight(darkness,i)});
      quay?.update(player);
      const {district,store}=eveningLight(darkness);
      lampGlow.emissiveIntensity=1.40*district;
      shopGlow.emissiveIntensity=.82*store;
      if(spill.length){spill[0].opacity=.82*district;spill[1].opacity=.56*district;}
      for(const {light,strength,store:isStore} of lights)light.intensity=strength*(isStore?store:district);
    }
    function finish(){
      finishArchitecture(THREE,group,detail);
      const up=new THREE.Vector3(0,1,0),obj=new THREE.Object3D();
      // Open joints meet overlapping tapered segments; canopy covers terminal cuts.
      const barkGeo=new THREE.CylinderGeometry(.61,1,1,7,1,true);
      const wood=new THREE.InstancedMesh(barkGeo,mat('#514e43'),branches.length);
      for(let i=0;i<branches.length;i++){
        const {a,b,radius}=branches[i],start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
        obj.position.copy(start).add(end).multiplyScalar(.5);
        obj.quaternion.setFromUnitVectors(up,dir.clone().normalize());
        obj.scale.set(radius,dir.length(),radius);obj.updateMatrix();wood.setMatrixAt(i,obj.matrix);
      }
      wood.computeBoundingSphere();group.add(wood);
      const nearGeo=leafGeometry(THREE,true,detail>.9),farGeo=leafGeometry(THREE,false);
      // Keep full leaf geometry nearby. Group distant leaves into larger cards
      // with the same overall coverage and use hysteresis at the transition.
      const leafMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:.89});
      const dark=new THREE.Color('#30483a'),light=new THREE.Color('#829263');
      const strips=new Map();
      for(const leaf of leaves){
        const z=Math.round(leaf.p[2]/20)*20;
        if(!strips.has(z))strips.set(z,[]);
        strips.get(z).push(leaf);
      }
      function canopy(items,stride){
        const mesh=new THREE.InstancedMesh(stride===1?nearGeo:farGeo,leafMaterial,Math.ceil(items.length/stride));
        for(let i=0;i<items.length;i+=stride){
          const leaf=items[i],scale=leaf.scale*Math.sqrt(stride);
          obj.position.set(...leaf.p);obj.rotation.set(...leaf.rotation);
          obj.scale.set(scale*(stride===1?1.26:1.08),scale*1.29,scale);obj.updateMatrix();
          mesh.setMatrixAt(i/stride,obj.matrix);mesh.setColorAt(i/stride,dark.clone().lerp(light,leaf.tone));
        }
        mesh.computeBoundingSphere();group.add(mesh);
        return mesh;
      }
      for(const [z,items] of strips){
        const near=canopy(items,1),far=canopy(items,4);
        far.visible=false;
        canopies.push({z,near,far});
      }
    }
    return {avenue,scope,facade,tree,street,expand,finish,updateLight,follow,bounds,get solids(){return [...obstacles,...treeSolids]},blocked,height};
  }
  window.atlasNightCity=Object.freeze({create,treePlan,leafGeometry,facadeField,wetSpill,eveningLight,homeLight,bounds,obstacles,blocked,height});
})();
