// The hosted build passes the Atlas height functions and its seasonal timetable.
window.atlasValley=function({sg,kn,xn,Mr,Ul,dg,_n,Iu,Ru,Xi}){
  // Three concentric ranges. Sample both flanks and place the treeline on
  // actual vertices of the inner range, including the valleys between spurs.
  function fieldRanges(r,parent,density){
    const low=density<1,n=low?320:552,front=low?9:12,back=4,stride=front+back+1;
    const random=sg(819439),forest=[],tones=[],faces=[];
    const tau=2*Math.PI;
    function pine(x,y,z,height,lum){
      const angle=random()*tau,lean=.09*Math.sin(x+z);
      const sides=low?4:5;
      for(let tier=0;tier<2;tier++){
        const base=forest.length/3,rad=height*(tier?.215:.32);
        for(let j=0;j<sides;j++){
          const a=angle+tau*j/sides+tier;
          const c=lum*(.8+.24*Math.sin(a)+.14*tier);
          forest.push(x+rad*Math.cos(a),y+height*(.35*tier-.14+.07*Math.cos(a*2)),z+rad*Math.sin(a));
          tones.push(c*.055,c*.127,c*.106);
          faces.push(base+j,base+sides,base+(j+1)%sides);
        }
        forest.push(x+lean*height,y+height*(tier?1:.69),z);
        tones.push(lum*.12,lum*.215,lum*.17);
      }
    }
    // The ridge front and return slope share a single crest, with no
    // cracks at the angular seam. Keep the existing rock shader and colours.
    for(let layer=0;layer<3;layer++){
      const pos=[],colors=[],index=[];
      for(let i=0;i<n;i++){
        const a=tau*i/n,t=a+1.61*layer;
        const spine=6*Math.cos(7*t)+3*Math.sin(19*t)+1.6*Math.sin(41*t);
        for(let j=0;j<stride;j++){
          const k=j<=front?j/front:1-(j-front)/back;
          const profile=ridgeProfile(layer,a,k);
          const ribs=profile.ribs;
          const radius=profile.radius+spine+(j<=front?-11*(1-k):41*(1-k));
          const h=profile.h+3*ribs*k*(1-k);
          const x=radius*Math.cos(a),z=radius*Math.sin(a);
          pos.push(x,h,z);
          const col=new r.Color(['#415c4e','#52667a','#718096'][layer]);
          col.lerp(new r.Color('#a59988'),xn(.28,.87,k)*.52);
          col.multiplyScalar(Math.max(.32,.66+.34*k+.19*ribs));
          colors.push(col.r,col.g,col.b);
          const q=i*stride+j,b=((i+1)%n)*stride+j;
          if(j)index.push(q,q-1,b,b,q-1,b-1);
          if(!layer&&j<front&&h>-.6&&k<.77&&random()<.50+.21*ribs){
            pine(x,h-.32,z-34,1.55+random()*2.85,.68+random()*.49);
          }
        }
      }
      const geo=new r.BufferGeometry();
      geo.setAttribute('position',new r.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new r.Float32BufferAttribute(colors,3));
      geo.setIndex(index);geo.computeVertexNormals();
      const mat=new r.MeshStandardMaterial({vertexColors:true,side:r.DoubleSide,roughness:1});
      mat.customProgramCacheKey=()=>'field-range-'+layer;
      mat.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 ridgePoint; varying float ridgeUp;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          ridgePoint=position;ridgeUp=abs(normal.y);`);
        s.fragmentShader='varying vec3 ridgePoint; varying float ridgeUp;\n'+window.atlasValley.clouds+'\n'+s.fragmentShader
          .replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 plane=ridgePoint.xz*.16+ridgePoint.y*vec2(.09,.17);
            float shelves=valleyNoise(plane)+.48*valleyNoise(plane*3.7);
            float snowLine=ridgePoint.y+9.*(shelves-.8)+13.*(ridgeUp-.6);
            float ice=smoothstep(22.,32.,snowLine)*smoothstep(.27,.72,ridgeUp);
            diffuseColor.rgb=mix(diffuseColor.rgb*(.52+.68*shelves),vec3(.88,.91,.95),ice);
          `).replace('#include <fog_fragment>',`
            float haze=clamp(.095+.12*${layer}.0+.21*exp(-max(0.,ridgePoint.y)*.127)
              +.12*smoothstep(100.,320.,length(cameraPosition-ridgePoint+vec3(0.,0.,34.))),0.,.76);
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,haze);`);
      };
      const range=new r.Mesh(geo,mat);range.position.z=-34;range.name='Valley ridge '+layer;parent.add(range);
    }
    const g=new r.BufferGeometry();
    g.setAttribute('position',new r.Float32BufferAttribute(forest,3));
    g.setAttribute('color',new r.Float32BufferAttribute(tones,3));g.setIndex(faces);g.computeVertexNormals();
    const trees=new r.Mesh(g,new r.MeshLambertMaterial({vertexColors:true,side:r.DoubleSide}));
    trees.name='Foothill conifers';parent.add(trees);
  }
  // Refine only edges in the wet band. Both incident triangles use the same
  // edge key, including transition triangles outside the band.
  function refineShore(r,g,passes=2){
    const {position,color,uv}=g.attributes;
    const xyz=Array.from(position.array),rgb=Array.from(color.array),tex=Array.from(uv.array);
    let triangles=g.index.array;
    const original=position.count;
    for(let pass=0;pass<passes;pass++){
      const cache=new Map(),next=[],count=xyz.length/3;
      const midpoint=(a,b)=>{
        const x=(xyz[a*3]+xyz[b*3])*.5,z=(xyz[a*3+2]+xyz[b*3+2])*.5;
        if(Math.abs(x-23)>34||Math.abs(z+17)>43)return -1;
        const key=Math.min(a,b)*count+Math.max(a,b);
        if(cache.has(key))return cache.get(key);
        const rho=Mr(x,z).radius;
        if(rho<(pass?.87:.8)||rho>(pass?1.045:1.11))return -1;
        const i=xyz.length/3;
        xyz.push(x,_n(x,z),z);cache.set(key,i);
        for(let c=0;c<3;c++)rgb.push((rgb[a*3+c]+rgb[b*3+c])*.5);
        for(let c=0;c<2;c++)tex.push((tex[a*2+c]+tex[b*2+c])*.5);
        return i;
      };
      for(let i=0;i<triangles.length;i+=3){
        const a=triangles[i],b=triangles[i+1],c=triangles[i+2];
        const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
        const mask=(ab>=0?1:0)+(bc>=0?2:0)+(ca>=0?4:0);
        switch(mask){
          case 0:next.push(a,b,c);break;
          case 1:next.push(a,ab,c,ab,b,c);break;
          case 2:next.push(b,bc,a,bc,c,a);break;
          case 4:next.push(c,ca,b,ca,a,b);break;
          case 3:next.push(ab,b,bc,a,ab,bc,a,bc,c);break;
          case 6:next.push(bc,c,ca,b,bc,ca,b,ca,a);break;
          case 5:next.push(ca,a,ab,c,ca,ab,c,ab,b);break;
          case 7:next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);break;
        }
      }
      triangles=next;
    }
    if(xyz.length===original*3)return;
    g.setAttribute('position',new r.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new r.Float32BufferAttribute(rgb,3));
    g.setAttribute('uv',new r.Float32BufferAttribute(tex,2));
    g.deleteAttribute('normal');g.setIndex(triangles);g.computeVertexNormals();
    g.computeBoundingSphere();
  }

  // Cull whole vegetation patches with the camera frustum. Keep one shared
  // geometry/material and expand each bound for vertex-shader wind.
  function patches(items,coords){
    const groups=new Map();
    for(const item of items){
      const [x,z]=coords(item),key=(z< -38?0:2)+(x<10?0:1);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(item);
    }
    return groups.values();
  }
  function soil(r,steps){
    const rand=sg(8194);
    const map=kn(r,512,512,(ctx,w,h)=>{
      ctx.fillStyle='#dfdcce';ctx.fillRect(0,0,w,h);
      for(let i=0;i<18500;i++){
        ctx.fillStyle=rand()<.48?'rgba(48,36,29,.22)':'rgba(255,252,240,.43)';
        ctx.fillRect(rand()*w,rand()*h,.7+rand()*2.7,.6+rand()*1.9);
      }
      for(let i=0;i<1550;i++){
        const x=6+rand()*(w-12),y=5+rand()*(h-10),size=.65+rand()**4*4.8;
        ctx.fillStyle=i%3?'#9c887355':'#8e969962';
        ctx.beginPath();ctx.ellipse(x+.3,y+.49,size*1.13,size*.66,-.29,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=i%4?'#f2e5c794':'#dadccebd';
        ctx.beginPath();ctx.moveTo(x-size,y);ctx.lineTo(x-.12*size,y-size*.65);
        ctx.lineTo(x+size,y-size*.35);ctx.lineTo(x+size*.62,y+size*.29);ctx.fill();
      }
    });
    map.wrapS=map.wrapT=r.RepeatWrapping;
    map.anisotropy=8;
    map.repeat.set(1,steps/6);return map;
  }
  function path(r,mesh){
    const {geometry,material}=mesh,count=geometry.attributes.position.count;
    const uv=new Float32Array(count*2),cross=[0,.11,.81,1];
    for(let i=0;i<count;i++){
      uv[i*2]=cross[i%4];
      uv[i*2+1]=4*Math.floor(i/4)/(count-4);
    }
    geometry.setAttribute('uv',new r.BufferAttribute(uv,2));
    material.bumpMap=material.map;material.bumpScale=.037;
    terrain(material);
  }
  // Wind travels in world space across the hillside. Local leaf motion is
  // added separately, so differently oriented branches share the same gust.
  const breeze=`
    vec2 fieldBreeze(vec2 root,float sec){
      float phase=dot(root,vec2(.62,.31))-sec*1.57;
      float swell=.56+.31*sin(dot(root,vec2(.19,-.14))-sec*.68);
      float flow=.32+swell*sin(phase)+.23*sin(phase*1.85+root.y*.35);
      return vec2(flow,.39*flow+.14*sin(phase*1.18+root.x*.37));
    }
  `;
  // A scaffold limb is grown in two connected segments. The secondary
  // branch emerges from the first segment's actual end, not a guessed card anchor.
  function branchGrowth(x,y,z,azimuth,tilt,length,bend){
    const direction=(a,t)=>[Math.cos(a)*Math.sin(t),Math.cos(t),-Math.sin(a)*Math.sin(t)];
    const origin=[x,y,z],d0=direction(azimuth,tilt),d1=direction(azimuth+bend,Math.max(.12,tilt*.72));
    const middle=origin.map((p,i)=>p+d0[i]*length*.62);
    const tip=middle.map((p,i)=>p+d1[i]*length*.38);
    return {origin,middle,tip};
  }
  // Reserve room for the basal flare and a path between mature trunks.
  function groveSpace(trees,x,z,h){
    return trees.every(([a,b,height])=>Math.hypot(x-a,z-b)>=.58+.074*(h+height));
  }
  function orchardFork(x,y,z,h,angle,k){
    const t=k/4,az=angle+k*2.4;
    const start=k===4?.40:.19+.18*t+.019*Math.sin(az);
    const shape=branchGrowth(x,y+h*start,z,az,1.04-.76*t,h*(.245-.044*t),.28*Math.sin(az));
    return {...shape,az,radius:h*(k===4?.0044:.0175*(1-.78*start/.40))};
  }
  // Patch-scale vegetation rather than independent random colours. Shore
  // moisture and slope influence stature; overlapping colonies have their
  // own broad, irregular boundaries independent of camera and quality.
  function meadowHabitat(x,z,radius,slope){
    const clamp=v=>Math.max(0,Math.min(1,v));
    const patch=clamp(.5+.23*Math.sin(x*.29+z*.21)+.16*Math.cos(z*.47-x*.35)+.09*Math.sin(x*.82+z*.65));
    const wet=clamp(1-(radius-1.02)/.18);
    const soil=clamp(1-slope*2.6);
    const colony=clamp(.5+.33*Math.cos(x*.44-z*.31)+.17*Math.sin(z*.84+x*.32));
    return {patch,wet,soil,colony,height:(.68+.43*patch+.20*wet)*(.8+.20*soil)};
  }
  // A single compact three-dimensional flower spike. Vertices carry the
  // stem/leaf/petal colours separately, so no texture card or billboard is
  // needed. Two angled leaves and petals face different directions.
  function flowerSpike(r,tint){
    const pos=[],col=[],uv=[];
    const petal=new r.Color(tint),leafColor=new r.Color('#537d3b'),stemColor=new r.Color('#55713c');
    function tri(a,b,c,color,lum=1){
      for(const p of [a,b,c]){pos.push(...p);col.push(color.r*lum,color.g*lum,color.b*lum);uv.push(p[0]+.5,Math.max(0,p[1]));}
    }
    const stem=(a,w,y)=>[.09*y*y*Math.cos(a)-Math.sin(a)*w,y,.09*y*y*Math.sin(a)+Math.cos(a)*w];
    for(const a of [0,1.57]){
      const b=stem(a,.016,0),c=stem(a,-.016,0),d=stem(a,.008,.98),e=stem(a,-.008,.98);
      tri(b,c,d,stemColor,.8);tri(c,e,d,stemColor,.96);
    }
    for(let j=0;j<3;j++){
      const a=j*2.4,y=.17+j*.105,d=.29-.04*j;
      const b=[.03,y,0],c=[Math.cos(a)*d,y+.21,Math.sin(a)*d];
      const e=[Math.cos(a+.58)*d*.54,y+.12,Math.sin(a+.58)*d*.54];
      const f=[Math.cos(a-.58)*d*.54,y+.09,Math.sin(a-.58)*d*.54];
      tri(b,e,c,leafColor,.85);tri(b,c,f,leafColor,1.06);
    }
    for(let tier=0;tier<4;tier++){
      const y=.53+tier*.112,rad=.19-.027*tier;
      for(let j=0;j<3;j++){
        const a=j*2.094+tier*1.26,dx=Math.cos(a),dz=Math.sin(a),tx=-dz,tz=dx;
        const b=[.045,y,.02],c=[.045+dx*rad+tx*.052,y+.04,.02+dz*rad+tz*.052];
        const d=[.045+dx*rad*1.18,y+.064,.02+dz*rad*1.18],e=[.045+dx*rad-tx*.052,y+.04,.02+dz*rad-tz*.052];
        tri(b,c,d,petal,.75+.10*tier);tri(b,d,e,petal,.91+.11*tier);
      }
    }
    const geometry=new r.BufferGeometry();
    for(const [name,data,n] of [['position',pos,3],['color',col,3],['uv',uv,2]])
      geometry.setAttribute(name,new r.Float32BufferAttribute(data,n));
    geometry.computeVertexNormals();return geometry;
  }
  // Fine texture is retained only on small bent clusters around actual
  // shoot nodes, instead of a single sheet spanning the crown. The branch
  // materials include smaller physical laminae sampled from an opaque patch.
  // Compact geometry stays the same when the camera moves.
  function crownClusterGeometry(r,compact=false){
    const p=[],c=[],uv=[],ix=[];
    const add=(v,light,u,w,tone=[1,.99,.92])=>{
      const i=p.length/3;p.push(...v);c.push(...tone.map(x=>x*light));
      uv.push(u,w);return i;
    };
    const solid=(v,light,tone)=>add(v,light,.5,.035,tone);
    const twig=(a,b,radius)=>{
      const d=new r.Vector3(...b).sub(new r.Vector3(...a)).normalize();
      const t=new r.Vector3(0,0,1).cross(d).normalize();
      if(t.lengthSq()<.1)t.set(1,0,0);
      const i=p.length/3;
      solid(new r.Vector3(...a).addScaledVector(t,radius).toArray(),.30,[.72,.61,.43]);
      solid(new r.Vector3(...a).addScaledVector(t,-radius).toArray(),.32,[.72,.61,.43]);
      solid(b,.54,[.72,.61,.43]);ix.push(i,i+1,i+2);
    };
    const stem=t=>[.04*Math.sin(t*3),t*.91,.045*t*t];
    twig(stem(0),stem(.96),.015);
    const branches=compact==='far'?3:compact?4:5;
    for(let j=0;j<branches;j++){
      const t=.13+.61*j/branches,a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a);
      const origin=stem(t),length=(.34-.12*t)*(.88+.12*Math.sin(j*9.47));
      const node=u=>[origin[0]+dx*length*u,origin[1]+(.21-.06*t)*u+.06*u*u,origin[2]+dz*length*u];
      twig(origin,node(1),.007);
      const base=node(.22),tip=node(1),w=(.60-.14*t);
      // One folded strip per terminal shoot, each facing a distinct azimuth
      // and pitched outward. The 3D branch extends through its lower centre.
      const i0=p.length/3;
      for(const v of [0,1])for(const u of [0,.5,1]){
        const width=(u-.5)*w*(v?.87:1);
        const center=base.map((x,k)=>x+(tip[k]-x)*v);
        const ridge=(u===.5?.046:0)+(v?.035:0);
        add([center[0]-dz*width+dx*ridge,center[1]+v*.24+.035*Math.sin(j+u*6),
          center[2]+dx*width+dz*ridge],.89+.14*v,.02+.96*u,.095+.89*v);
      }
      ix.push(i0,i0+1,i0+3,i0+1,i0+4,i0+3,i0+1,i0+2,i0+4,i0+2,i0+5,i0+4);
      // Small independent real leaves sit on the visible outer shoot, not
      // opaque oversized diamonds floating across a tree-sized card.
      for(let k=0;k<(compact?1:2);k++){
        const r=node(.44+k*.47),turn=a+(k?1:-1)*1.02;
        const len=.047+.011*Math.sin(j*4+k),span=.024;
        const v=[Math.cos(turn)*len,.021,Math.sin(turn)*len],q=[-Math.sin(turn)*span,.009,Math.cos(turn)*span];
        const l=r.map((x,m)=>x+v[m]*.47+q[m]),rr=r.map((x,m)=>x+v[m]*.51-q[m]);
        rr[1]+=.009;
        const start=p.length/3;
        solid(r,.76);solid(l,1.02);solid(rr,.90);solid(r.map((x,m)=>x+v[m]),1.10);
        ix.push(start,start+1,start+3,start,start+3,start+2);
      }
    }
    const g=new r.BufferGeometry();
    g.setAttribute('position',new r.Float32BufferAttribute(p,3));g.setAttribute('color',new r.Float32BufferAttribute(c,3));
    g.setAttribute('uv',new r.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }

  function valleyPlants(r,clock,density=1,nearGrass){
    const rand=sg(41363),tau=Math.PI*2;
    const card=new r.PlaneGeometry(1,1).translate(0,.5,0);
    const wood=new r.CylinderGeometry(.22,1,1,clock?8:5,1,!!clock).translate(0,.5,0);
    const still=clock&&window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const wind=still?{value:0}:clock;
    const barkMap=kn(r,256,512,ctx=>{
      const noise=sg(581);
      ctx.fillStyle='#927963';ctx.fillRect(0,0,256,512);
      for(let i=0;i<3200;i++){
        const x=noise()*256,y=noise()*560-48;
        ctx.lineWidth=.4+noise()*3.6;
        ctx.strokeStyle=i%3?'rgba(51,39,29,.32)':'rgba(255,230,191,.4)';
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+5*noise(),y+9,x+noise()*5-2,y+10+noise()*56);ctx.stroke();
      }
    });
    if(clock){
      barkMap.anisotropy=4;
      const ctx=barkMap.image.getContext('2d'),rng=sg(129);
      for(let j=0;j<125;j++){
        const x=rng()*256,y=rng()*560-48;
        ctx.lineWidth=1+rng()*3;ctx.strokeStyle='#37251a65';
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.bezierCurveTo(x-9,y+33,x+6,y+48,x-2,y+94);ctx.stroke();
        ctx.lineWidth=.72;ctx.strokeStyle='#f7d59980';ctx.stroke();
      }
      const moss=ctx.createLinearGradient(0,395,0,512);
      moss.addColorStop(0,'#4a522c00');moss.addColorStop(1,'#343c24a0');
      ctx.fillStyle=moss;ctx.fillRect(0,395,256,117);
    }
    const bark=new r.MeshStandardMaterial({map:barkMap,roughness:1,...(clock?{bumpMap:barkMap,bumpScale:.009}:{})});
    const limb=clock?bark.clone():bark;
    const limbWood=clock?new r.CylinderGeometry(.62,1,1,density<1?5:7,1,true).translate(0,.5,0):wood;
    function shadeSpray(m,kind){
      const ground=kind==='grass'||kind==='flower';
      // Estimate exposure at the vertices of each folded spray. Use the
      // branch frame so the sunlit edge stays put when the camera turns.
      const surface=kind==='solidLeaf';
      const leafExposure=kind==='leaf'||surface?`
            float aspectSun=dot(normalize(dome),lightRay);
            float exposed=smoothstep(-.24,.72,aspectSun+.29*(uv.y-.45));
            canopy.z=mix(.16*canopy.z,.8+.2*canopy.z,exposed);`:'';
      const leafLight=kind==='leaf'||surface?`
            // Use the existing map before seasonal tinting to distinguish
            // pale blade surfaces from dark woody stems.
            float bladeLight=1.;
            #ifdef USE_MAP
              bladeLight=smoothstep(.11,.54,sampledDiffuseColor.g);
            #endif
            float openLeaf=canopy.z*(.28+.72*bladeLight);
            shade*=mix(.78,1.23,openLeaf);
            transmission*=.26+1.92*openLeaf;
          `:kind==='bare'?'transmission=vec3(0.);':'';
      m.customProgramCacheKey=()=>'meadow-'+kind;
      m.onBeforeCompile=s=>{
        s.uniforms.gustTime=wind;
        s.vertexShader='varying vec3 canopy; uniform float gustTime;\n'+breeze+s.vertexShader
          .replace('#include <defaultnormal_vertex>',`
            #include <defaultnormal_vertex>
            vec3 across=normalize(instanceMatrix[0].xyz);
            vec3 outward=normalize(instanceMatrix[2].xyz);
            vec3 dome=vec3(0.,1.,0.)+across*(uv.x-.5)*${ground?'.49':'1.68'}
              +outward*${ground?'.12':'.36'}*(1.-abs(uv.x-.5));
            ${surface?'dome=normalize(mat3(instanceMatrix)*normal+vec3(0.,.58,0.));':'transformedNormal=normalMatrix*normalize(dome);'}`)
          .replace('#include <project_vertex>',`
            vec2 anchor=instanceMatrix[3].xz;
            vec2 gust=fieldBreeze(anchor,gustTime);
            float seed=dot(anchor,vec2(2.31,3.15));
            float tip=${surface?'position.y*position.y':'uv.y*uv.y'};
            float twitch=sin(seed+gustTime*4.2+uv.x*5.1);
            vec2 offset=gust*${ground?'.21':kind==='fir'?'.019':'.035'}+
              vec2(.95,-.31)*twitch*${ground?'.032':'.008'};
            float height=length(instanceMatrix[1].xyz);
            vec3 displacement=vec3(offset.x,0.,offset.y)*height*tip;
            transformed+=vec3(dot(displacement,instanceMatrix[0].xyz),dot(displacement,instanceMatrix[1].xyz),
              dot(displacement,instanceMatrix[2].xyz))/max(vec3(.00001),vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
              dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
            vec3 lightRay=normalize(vec3(22.,11.,-63.));
            vec3 toLeaf=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-cameraPosition;
            float scatter=pow(max(0.,dot(normalize(toLeaf),lightRay)),4.);
            canopy=vec3(scatter,${surface?'clamp(position.y,0.,1.)':'uv.y'},.5+.5*sin(seed));
            ${leafExposure}
            #include <project_vertex>`);
        s.fragmentShader='varying vec3 canopy;\n'+s.fragmentShader
          .replace('#include <normal_fragment_maps>',surface?'#include <normal_fragment_maps>':'#include <normal_fragment_maps>\n normal *= faceDirection;')
          .replace('#include <alphatest_fragment>',`
            // Grazing angles otherwise smear narrow twigs into dark stripes.
            #ifdef USE_MAP
              diffuseColor.a*=1.-smoothstep(.065,.26,max(fwidth(vMapUv.x),fwidth(vMapUv.y)));
            #endif
            #include <alphatest_fragment>`)
          .replace('#include <opaque_fragment>',`
            float tips=smoothstep(.01,.92,canopy.y);
            float shade=mix(${ground?'.85,1.32':'.57,1.11'},tips)*(.88+.22*canopy.z);
            vec3 transmission=vec3(1.,.81,.46)*(.09+.59*canopy.x);
            ${leafLight}
            outgoingLight=outgoingLight*shade+diffuseColor.rgb*(transmission*(.19+tips*.81)${surface?'+vec3(.12,.115,.075)':''});
            #include <opaque_fragment>`);
      };
    }
    const twigRise=128,twigScale=clock ? .84 : .78;
    function spray(type){
      const grass=type==='grass', needles=type==='fir';
      const size=clock?(type==='leaf'?1024:512):grass?256:512;
      const detail=sg(67192);
      const map=kn(r,size,size,ctx=>{
        ctx.scale(size/512,size/512);
        ctx.lineCap='round';
        function stroke(x,y,u,v,width,tint){
          ctx.strokeStyle=tint;ctx.lineWidth=width;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
        }
        function twig(x,y,angle,length,depth){
          let u=x+Math.sin(angle)*length,v=y-Math.cos(angle)*length;
          // Reserve a full leaf radius at the edges, without shearing off tips.
          if(clock){
            if(Math.abs(u-256)>200)u=256+Math.sign(u-256)*(200+88*Math.tanh((Math.abs(u-256)-200)/88));
            if(v<62)v=62-94*Math.tanh((62-v)/94);
            if(v>426)v=426+34*Math.tanh((v-426)/34);
          }
          // Main wood is modelled. Keep only fine twig lines in blossom sprays.
          const width=nearGrass&&type==='leaf'?1.35+depth*.52:1.8+depth*depth*.63;
          stroke(x,y,u,v,width,'#726659');
          if(depth){
            for(let i=-1;i<=1;i++){
              twig(u,v,angle*.8+i*(.45+rand()*.63)+rand()*.5-.25,length*(.55+rand()*.34),depth-1);
            }
          }else if(type!=='bare'){
            for(let j=0;j<38;j++){
              const a=rand()*tau,d=rand()*37;
              const l=34+rand()*46+(1-v/512)*19;
              ctx.fillStyle='hsl(60,9%,'+l+'%)';
              const len=3+rand()*5,wid=1+rand()*2;
              if(!clock){
                ctx.beginPath();ctx.ellipse(u+d*Math.cos(a),v+d*.7*Math.sin(a),len,wid,a,0,tau);ctx.fill();
                continue;
              }
              const x0=u+d*Math.cos(a),y0=v+d*.77*Math.sin(a);
              const direction=a+.78*(detail()-.5);
              const dx=len*Math.cos(direction),dy=len*Math.sin(direction);
              const nx=-dy*wid/len,ny=dx*wid/len;
              ctx.beginPath();ctx.moveTo(x0-dx,y0-dy);
              ctx.quadraticCurveTo(x0+2.3*nx,y0+2.3*ny,x0+dx,y0+dy);
              ctx.quadraticCurveTo(x0-1.8*nx,y0-1.8*ny,x0-dx,y0-dy);ctx.fill();
              if(j%3===0)stroke(x0-dx,y0-dy,x0+.6*dx,y0+.6*dy,.52,'#fffddc77');
            }
          }
        }
        if(grass){
          for(let j=0;j<116;j++){
            const x=rand()*480+16,h=(.17+.78*rand())*(1-.72*Math.abs(x-256)/256);
            const d=(x-245)*.37+rand()*108-59;
            const g=ctx.createLinearGradient(0,512,0,512-h*512);
            g.addColorStop(0,'#414237');g.addColorStop(.53,rand()<.5?'#adad94':'#cdcfab');g.addColorStop(1,'#fff9d8');
            ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-2.5,512);
            ctx.quadraticCurveTo(x+d*.24,512-h*370,x+d,512-h*512);
            ctx.quadraticCurveTo(x+d*.28+5,512-h*340,x+3,512);ctx.fill();
            if(clock&&j%5===0){
              const top=512-h*512;
              for(let k=0;k<5;k++){
                const s=k%2?1:-1;
                stroke(x+d,top-k*4,x+d+s*(7-k),top-k*4-8,2.1,'#f4dda0');
              }
            }else if(j%8===0)stroke(x+d,512-h*512,x+d*1.08,491-h*512,4,'#f6daa2');
          }
        }else if(needles){
          for(let i=0;i<32;i++){
            let y=451-i*13,w=(.44+rand()*.56)*y*.54;
            for(const side of [-1,1]){
              for(let j=0;j<95;j++){
                const t=rand(),x=256+side*t*w,v=y+t*55-22*t*t+(clock?18*Math.sin(t*4+i*.7)+detail()*10:0);
                stroke(x,v,x+side*rand()*26,v+rand()*24,3+rand()*4,'#687573');
                stroke(x,v,x+side*rand()*17,v-12*rand(),3,rand()<.34?'#fffcf2':'#adb9ba');
              }
            }
          }
        }else {
          ctx.translate(256,512);ctx.scale(clock ? .703 : .63, twigScale);ctx.translate(-256,-512);
          twig(256,512,0,twigRise,5);
        }
      });
      if(clock&&!grass)map.anisotropy=2;
      const m=clock?new r.MeshLambertMaterial({map,alphaTest:grass?.26:.43,side:r.DoubleSide}):
        new r.MeshStandardMaterial({map,alphaTest:grass?.31:.43,side:r.DoubleSide,roughness:1});

      if(!clock){
        m.onBeforeCompile=s=>{
          s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\n transformedNormal=normalMatrix*vec3(0.,1.,0.);');
          s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
            'outgoingLight=totalDiffuse+totalSpecular*.13+totalEmissiveRadiance;\n#include <opaque_fragment>');
          s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal *= faceDirection;');
        };
        m.customProgramCacheKey=()=>'valleyFoliage';
      }else shadeSpray(m,grass?'grass':needles?'fir':type);
      return m;
    }
    const wildflowers=new r.MeshStandardMaterial({side:r.DoubleSide,alphaTest:.38,map:kn(r,256,256,ctx=>{
      for(let i=0;i<12;i++){
        const x=18+rand()*220,y=16+rand()*128;
        ctx.strokeStyle='#556744';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(128+(x-128)*.68,256);ctx.stroke();
        ctx.fillStyle=i%4?'#fffdfa':'#ffd551';
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*6,y+Math.sin(a)*6,6,3,a,0,tau);ctx.fill();
        }
        ctx.fillStyle='#f7b439';ctx.beginPath();ctx.arc(x,y,4,0,tau);ctx.fill();
      }
    })});
    if(clock)shadeSpray(wildflowers,'flower');
    const leaf=spray('leaf'),fir=spray('fir'),bare=spray('bare'),grass=nearGrass?null:spray('grass');
    const solidCrown=nearGrass?crownClusterGeometry(r,density<1):null;
    const farCrown=solidCrown?crownClusterGeometry(r,'far'):null;
    const broadleaf=solidCrown?new r.MeshLambertMaterial({side:r.DoubleSide,vertexColors:true,alphaTest:.38,
      map:kn(r,1024,1024,(ctx,w,h)=>{
        ctx.save();ctx.globalAlpha=.68;ctx.drawImage(leaf.map.image,0,0,w,h*.9);ctx.restore();
        const seed=sg(674301);ctx.save();ctx.scale(w/1024,h/1024);ctx.lineCap='round';
        // A small irregular shoot, not a scaled full tree silhouette.
        // Each curved leaf is laid along a fine terminal twig, while
        // the true stem and separate folded leaves remain in the mesh.
        const stroke=(x,y,x1,y1,thick)=>{ctx.strokeStyle='rgba(110,107,91,.88)';ctx.lineWidth=thick;
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+x1)*.5+12,(y+y1)*.5-11,x1,y1);ctx.stroke();};
        stroke(512,920,505,90,4);
        for(let j=0;j<12;j++){
          const u=(j+.5)/12,y=865-735*u,cx=512+23*Math.sin(u*5),width=(.43+.57*Math.sin(Math.PI*u)**.73)*390;
          for(const sign of [-1,1]){
            const endX=cx+sign*width*(.60+.31*seed()),endY=y-50-60*seed();
            stroke(cx,y,endX,endY,2.2);
            const count=23+Math.floor(seed()*17);
            for(let k=0;k<count;k++){
              const t=Math.sqrt(seed()),x=cx+(endX-cx)*t+(seed()-.5)*123,Y=y+(endY-y)*t+(seed()-.5)*150;
              const a=sign*.43+(seed()-.5)*2.8,len=16+seed()*24,wide=7+seed()*9;
              const light=176+Math.floor(seed()*72);
              ctx.save();ctx.translate(x,Y);ctx.rotate(a);ctx.fillStyle='rgb('+light+','+light+','+Math.floor(light*.95)+')';
              ctx.beginPath();ctx.moveTo(-len,0);ctx.quadraticCurveTo(-len*.15,-wide*1.7,len,0);
              ctx.quadraticCurveTo(len*.12,wide*1.6,-len,0);ctx.fill();ctx.restore();
            }
          }
        }
        ctx.restore();ctx.fillStyle='#ffffff';ctx.fillRect(0,h*.91,w,h*.09);
      })}):leaf;
    let broadleafFar=broadleaf;
    if(solidCrown){broadleaf.map.anisotropy=2;shadeSpray(broadleaf,'solidLeaf');
      broadleafFar=broadleaf.clone();shadeSpray(broadleafFar,'solidLeaf');
    }
    // Restrict each card to the actual alpha bounds, keeping world positions and UVs.
    const bounds=new Map();
    function cutout(material){
      if(!clock)return card;
      if(bounds.has(material))return bounds.get(material);
      const canvas=material.map.image,{width:w,height:h}=canvas;
      const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
      let l=w,t=h,b=0,rgt=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(pixels[(y*w+x)*4+3]<6)continue;
        l=Math.min(l,x);rgt=Math.max(rgt,x);t=Math.min(t,y);b=Math.max(b,y);
      }
      if(l>rgt)return card;
      const x0=Math.max(0,(l-3)/w),x1=Math.min(1,(rgt+4)/w);
      const y0=Math.max(0,1-(b+4)/h),y1=Math.min(1,1-(t-3)/h);
      const crown=material===leaf||material===fir;
      const plane=new r.PlaneGeometry(x1-x0,y1-y0,crown?2:1,crown?2:1);
      const {uv,position}=plane.attributes;
      for(let i=0;i<uv.count;i++){
        const u=x0+(x1-x0)*uv.getX(i),v=y0+(y1-y0)*uv.getY(i);
        uv.setXY(i,u,v);
        // Fold branches around their central stem, leaving the root attached.
        const curve=material===fir?.34:.23;
        position.setXYZ(i,u-.5,v,crown?curve*v*(.42-2.3*Math.abs(u-.5))+.08*v*v:0);
      }
      plane.computeVertexNormals();
      bounds.set(material,plane);return plane;
    }
    // Two crossed, forked shoots with individually folded leaf blades.
    // Only used at walkable trees, with one shared geometry for all seasons.
    function buildShoot(){
      const verts=[],tones=[],uvs=[];
      function tri(a,b,c,lum){
        for(const p of [a,b,c]){
          verts.push(...p);tones.push(lum,lum*.991,lum*.86);
          uvs.push(p[0]+.5,Math.max(0,p[1]));
        }
      }
      for(let k=0;k<2;k++){
        const turn=k*2.71;
        const pos=(x,y,z)=>[x*Math.cos(turn)-z*Math.sin(turn),y,x*Math.sin(turn)+z*Math.cos(turn)];
        const base=pos(0,0,0),tip=pos(.48,.74,.21);
        tri(base,pos(.018,0,-.024),tip,.31);
        for(let i=0;i<7;i++){
          const t=.2+.106*i,side=i%2?-1:1,x=.48*t,y=.74*t,z=.21*t;
          const reach=(.29-.12*t)*side;
          const a=pos(x,y,z),b=pos(x+.15,y+.12+.06*side,z+reach);
          const c=pos(x+.006,y+.119,z+reach*.56),d=pos(x+.148,y+.028,z+reach*.43);
          tri(a,c,b,.69+.35*t);tri(a,b,d,.49+.29*t);
        }
      }
      const geo=new r.BufferGeometry();
      for(const [key,data,n] of [['position',verts,3],['color',tones,3],['uv',uvs,2]])
        geo.setAttribute(key,new r.Float32BufferAttribute(data,n));
      geo.computeVertexNormals();
      return geo;
    }
    let shoots,blade;const flowerGeometries=new Map(),flowerMaterials=new Map();
    return function grove(parent,seed,railGrass){
      const random=sg(seed),rows=new Map(),dummy=new r.Object3D();
      function put(mat,x,y,z,w,h,angle,color,lean=0){
        dummy.position.set(x,y,z);dummy.rotation.set(0,angle,lean,'YXZ');
        dummy.scale.set(w,h,w);dummy.updateMatrix();
        // Retain the upstream branch placement and remove its separate
        // full-size spray overlay: the small folded clusters themselves
        // supply the fine silhouette and genuine leaves.
        if(solidCrown&&(mat===broadleaf||mat===broadleafFar)){
          dummy.scale.set(w,h,w);dummy.updateMatrix();
        }
        if(!rows.has(mat))rows.set(mat,[]);
        rows.get(mat).push([dummy.matrix.clone(),new r.Color(color)]);
      }
      function segment(from,to,radius,color=0xffffff){
        const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
        const horizontal=Math.hypot(dx,dz),length=Math.hypot(horizontal,dy);
        if(length<.001)return;
        put(limb,...from,radius,length,Math.atan2(-dz,dx),color,-Math.atan2(horizontal,dy));
      }
      function actualLeaves(point,angle,color,size,count){
        if(!shoots){shoots=buildShoot();blade=new r.MeshLambertMaterial({side:r.DoubleSide,vertexColors:true});shadeSpray(blade,'leaf');}
        for(let k=0;k<count;k++)put(blade,...point,size*(.87+.13*k),size,angle+k*2.4,color,-.78+k*.52);
      }
      function tree(x,y,z,h,kind,tint){
        if(kind==='palm'){
          put(bark,x,y-.09,z,h*.028,h,0,0xffffff);
          for(let j=0;j<12;j++)put(leaf,x,y+h*.94,z,h*.24,h*.39,j*2.4,tint,1.18+random()*.75);
          return;
        }
        const pine=kind==='fir',angle=random()*tau;
        const near=!!clock&&z> -36&&Math.abs(x-20)<40;
        const crossed=!!clock&&(z< -49||Math.abs(x)>61);
        // Distant branches include the upper stem.
        // End the solid core just below their first fork on the 512-unit map.
        const sprayBase=pine?.04:.19,sprayHeight=.87;
        const fork=sprayBase+sprayHeight*twigScale*(twigRise/512);
        if(crossed&&nearGrass&&!pine&&kind!=='bare'){
          // The outer grove can be approached on foot. Bind the sprays to
          // separate timber forks instead of crossing them through one pole.
          put(bark,x,y-.09,z,h*.020,.09+h*.40,angle,0xffffff);
          for(let k=0;k<5;k++){
            const {origin,middle,tip,az,radius}=orchardFork(x,y,z,h,angle,k);
            segment(origin,middle,radius);
            segment(middle,tip,radius*.62);
            put(broadleafFar,...tip,h*(.64-.046*k),h*(.68-.042*k),az,tint,-.38+.08*k);
          }
          return;
        }
        const stemHeight=crossed ? .09+h*(pine?.78:fork-.024) : h*.88;
        put(bark,x,y-.09,z,h*.024,stemHeight,angle,0xffffff);
        if(clock&&Math.abs(x-16)<39&&z> -36){
          for(let j=0;j<7;j++){
            const a=angle+j*2.4;
            put(bark,x,y+h*.019,z,h*.013,h*(.059+.023*Math.sin(a*3)),a,0xc9b99f,-2.13);
          }
        }
        // Give distant firs staggered whorls and bare trees actual forked wood.
        if(crossed&&nearGrass&&(pine||kind==='bare')){
          if(pine){
            for(let k=0;k<6;k++){
              const tier=Math.floor(k/2);
              put(fir,x,y+h*(.03+tier*.268),z,h*(.72-.175*tier),h*(.57-.065*tier),
                angle+k*1.48,tint,(k%2-.5)*.18);
            }
          }else{
            for(let k=0;k<6;k++){
              const az=angle+k*2.4,level=k/6;
              const root=y+h*(sprayBase+.025+.12*level);
              const shape=branchGrowth(x,root,z,az,1.08-.82*level,h*(.22-.04*level),.18*Math.sin(az));
              segment(shape.origin,shape.middle,h*(.012-.004*level));
              segment(shape.middle,shape.tip,h*(.007-.002*level));
              put(bare,...shape.tip,h*(.76-.21*level),h*(.61+.08*level),az,tint,-.58+.52*level);
            }
          }
          return;
        }
        // Distant broadleaf clusters have solid, folded leaves.
        if(crossed){
          for(let k=0;k<4;k++){
            put(pine?fir:kind==='bare'?bare:broadleafFar,x,y+h*sprayBase,z,
              h*(pine?.67:.97),h*sprayHeight,angle+k*1.48,tint,(k-1.5)*.16);
          }
          return;
        }
        if(pine){
          const skirt=.39+random()*.32;
          const tiers=clock?6:5;
          for(let tier=0;tier<tiers;tier++){
            const k=tier/tiers,w=skirt*h*(1-.8*k),bottom=y+h*(.06+.85*k);
            const rotation=angle+2.4*tier;
            const col=new r.Color(tint).multiplyScalar(.56+.58*k+random()*.24);
            for(let j=0;j<3;j++){
              if(near&&tier<tiers-1){
                const shape=branchGrowth(x,bottom+h*.05,z,rotation+j*tau/3,1.16,w*.33,.14*Math.sin(j+tier));
                segment(shape.origin,shape.middle,h*.009*(1-.5*k));
                segment(shape.middle,shape.tip,h*.0056*(1-.5*k));
              }
              put(fir,x,bottom,z,w*(.84+random()*.3),h*(.36-.16*k),rotation+j*1.047,col,(random()-.5)*.26);
            }
          }
          return;
        }
        const spread=.69+random()*.91;
        const crownBase=.12+random()*.26;
        const drift=(random()-.5)*.25;
        for(let j=0;j<9;j++){
          const a=angle+j*2.4,s=j/9,b=h*(crownBase+s*(.76-crownBase)+random()*.07),tilt=(1-s)*(.68+random()*.55);
          const len=h*(.19+.14*(1-s)),dx=Math.sin(tilt)*len;
          const shape=near?branchGrowth(x,y+b,z,a,tilt,len,.17*Math.sin(a*2.7+j)):null;
          const radius=h*.012*(1-.44*s);
          if(shape){segment(shape.origin,shape.middle,radius);segment(shape.middle,shape.tip,radius*.62);}
          else put(bark,x,y+b,z,h*.007,len,a,0xffffff,-tilt);
          const light=(clock ? .52+.53*s+.23*Math.cos(a-1.23) : .5+.64*s+.38*Math.cos(a+1.7))+random()*.26;
          const col=new r.Color(tint).multiplyScalar(light);
          col.lerp(new r.Color('#ffe499'),Math.max(0,light-1)*.19);
          const [px,py,pz]=shape?shape.tip:[x+Math.cos(a)*dx,y+b+len*Math.cos(tilt),z-Math.sin(a)*dx];
          if(shape&&j%2===0){
            // Secondary wood is bonded to the same parent junction, even on bare trees.
            const fork=a+(j%4===0?1.07:-1.26),reach=h*(.104+.061*(1-s));
            const lateral=branchGrowth(...shape.middle,fork,1.06,reach,-.2*Math.sin(a));
            segment(lateral.origin,lateral.middle,radius*.42,0xe4d0b2);
            segment(lateral.middle,lateral.tip,radius*.26,0xe4d0b2);
            if(kind!=='bare'){
              actualLeaves(lateral.tip,fork,col,Math.min(.70,h*.095),density<1?1:2);
              put(broadleaf,...lateral.tip,h*(.34-.10*s),h*.24,fork,col.clone().multiplyScalar(.78),-.9);
            }
          }
          // Close leaves are small, folded blades attached to terminal shoots. Keep
          // the larger folded crown sheets behind them for distant silhouette and LOD.
          if(shape&&kind!=='bare'&&j%2===0)actualLeaves(shape.tip,a,col,Math.min(.73,h*.105),density<1?1:2);
          const sheetScale=shape&&kind!=='bare'?.89:1;
          put(kind==='bare'?bare:broadleaf,px,py,pz,
            h*spread*(.82-.37*s)*sheetScale,h*(.57-.19*s)*sheetScale,a+.25+random()*1.35,col,drift-.47+random()*.94-(clock?.39*(1-s):0));
          if(kind!=='bare'&&(j%2===0||clock)){
            put(broadleaf,px,py,pz,h*spread*.52*sheetScale,h*(.29+random()*.34)*sheetScale,
              a+2.14,col.clone().multiplyScalar(.82+random()*.28),drift-.6+random()*1.2);
          }
        }
      }
      function tuft(x,y,z,h,tint,bloom=false){
        if(bloom){
          const color=Math.sin(x*.94+z*.32)+random()<.42?'#bf98ef':'#fffced';
          const near=!!nearGrass;
          // Keep the original RNG stream and distant silhouette; close
          // flowers become actual botanical form: dense colonies get a second,
          // shorter rooted stalk within the same triangle and draw budgets.
          for(let j=0;j<2;j++){
            const w=h*(.84+random()*.5),tall=h*(1.03+random()*.69),a=j*1.57+random()*.52;
            if(!near)put(wildflowers,x,y,z,w,tall,a,color);
            else{
              const slope=Math.hypot(_n(x+.55,z)-y,_n(x,z+.55)-y)/.55;
              const habitat=meadowHabitat(x,z,Mr(x,z).radius,slope);
              if(habitat.colony<=.19||habitat.soil<=.35||j&&(density<.65||habitat.colony<.47))continue;
              const family=habitat.colony>.44?'#ad81ef':'#fff0cb';
              if(!flowerMaterials.has(family)){
                const m=new r.MeshLambertMaterial({side:r.DoubleSide,vertexColors:true});
                shadeSpray(m,'flower');
                flowerMaterials.set(family,m);flowerGeometries.set(m,flowerSpike(r,family));
              }
              put(flowerMaterials.get(family),x+j*Math.cos(a)*h*.35,y-.025,z+j*Math.sin(a)*h*.35,
                w*(j?.74:1.05),tall*(j?.7:1.04)*(.88+.37*habitat.colony),a,0xffffff);
            }
          }
        }
        const a=random()*tau,w=h*(1.45+random())*(clock?1.18:1);
        // Walkable fields use rooted geometry throughout. At railway
        // middle distance, transition to true leaves while preserving the
        // denser authored foreground until its replacement meets review.
        // The fixed spatial transition does not depend on camera orientation.
        if(nearGrass){
          const scale=h*(.95+.26*random()),yaw=a+.21*random();
          const away=xn(2.8,11.5,Math.abs(x-Ul(z))-dg(z));
          const overlook=xn(1.7,6.8,Math.abs(z-25+.08*x));
          const spread=1+away*overlook*(.24+.21*Math.sin(x*.44+z*.61)**2);
          nearGrass.poses.push([x,_n(x,z)-.027,z,scale,yaw,new r.Color(tint),spread]);
          random();random();
          return;
        }
        if(railGrass&&Math.abs(x)>17.5+3*Math.sin(z*.36+x*.11)){
          const scale=h*(.83+.3*random());
          const yaw=a+random()*.33-.165;
          random();random();
          railGrass(x,z,scale,yaw,tint,w/Math.max(.001,h));
          return;
        }
        for(let j=0;j<2;j++)put(grass,x,y-.081,z,w,h*(.83+.3*random()),a+j*1.57,tint,random()*.33-.165);
      }
      // Spatial cohort boundaries are independent of the camera and keep
      // wind-deformed bounds conservatively expanded.
      function finish(){
        for(const [material,items] of rows){
          // Front-to-back order from the overlook benefits early depth rejection.
          if(clock)items.sort((a,b)=>b[0].elements[14]-a[0].elements[14]);
          const shape=material===bark?wood:material===limb?limbWood:material===blade?shoots:solidCrown&&material===broadleaf?solidCrown:farCrown&&material===broadleafFar?farCrown:flowerGeometries.get(material)??cutout(material);
          const groups=solidCrown&&material===broadleaf
            ?patches(items,item=>[item[0].elements[12],item[0].elements[14]]):[items];
          for(const list of groups){
            const mesh=new r.InstancedMesh(shape,material,list.length);
            list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
            if(clock&&(material===grass||material===wildflowers||material===blade||flowerGeometries.has(material)))mesh.layers.set(1);
            mesh.castShadow=material!==grass&&!flowerGeometries.has(material);mesh.receiveShadow=true;
            mesh.computeBoundingSphere();mesh.boundingSphere.radius+=1.3;parent.add(mesh);
          }
        }
      }
      return {tree,tuft,finish};
    };
  }

  // Continuous angular erosion: the mountain profiles retain their authored
  // broad peaks but tributary gullies bend down the slope rather than forming
  // identical vertical ribbons. Periodic angles keep the ring seam closed.
  function ridgeProfile(layer,a,k,rail=false){
    const t=a+layer*1.61;
    const crest=.57+.18*Math.sin(t*5)+.12*Math.sin(t*13)+.075*Math.sin(t*31)
      +.04*Math.sin(t*87)+.03*Math.sin(t*141);
    if(rail){
      const wave=Math.sin(43*t+3*k)+.51*Math.cos(117*t-5*k);
      return {radius:75+layer*36+k*22+wave*(1-k)*5,h:-5+k*(8+crest*5*(1+layer*.92))+wave*k*(1-k)*5,crest,ribs:wave};
    }
    const flow=t+.064*Math.sin(6*t+2.2*k)*Math.sin(Math.PI*k);
    const ribs=Math.sin(31*flow+4*k)+.48*Math.cos(63*flow-6*k)+.24*Math.sin(129*flow+11*k);
    const incision=Math.pow(.5+.5*Math.sin(19*flow+2.7*k),3);
    const interior=k*(1-k);
    const radius=(rail?75:159)+layer*(rail?36:33)+k*22
      +ribs*(1-k)*3.3-3.2*incision*interior;
    const h=-5+k*(8+crest*(rail?5:19)*(1+layer*.92))+ribs*interior*6.2-incision*interior*8.4;
    return {radius,h,crest,ribs};
  }
  function valleyRidges(r,parent,rail){
    for(let layer=0;layer<3;layer++){
      const n=rail?520:560,levels=rail?12:14,vertices=[],colors=[],indices=[];
      for(let i=0;i<=n;i++){
        const a=(i===n?0:i*2*Math.PI/n);
        for(let j=0;j<=levels;j++){
          const k=j/levels,{radius,h,crest,ribs}=ridgeProfile(layer,a,k,rail);
          vertices.push(radius*Math.cos(a),h,radius*Math.sin(a));
          const col=new r.Color(['#586e64','#647889','#8290a3'][layer]);
          // Bare channels break the alpine snow line. Keep the three
          // separate atmospheric palettes rather than painting white peaks.
          if(layer===2)col.lerp(new r.Color('#fff4eb'),rail?xn(.66,.86,k+ribs*.095+crest*.09):xn(.62,.91,k+ribs*.12+crest*.09));
          col.multiplyScalar(rail?.76+.34*k+.12*ribs:.85+.24*k+.07*ribs);colors.push(col.r,col.g,col.b);
          const q=i*(levels+1)+j;
          if(i&&j)indices.push(q,q-1,q-levels-1,q-levels-1,q-1,q-levels-2);
        }
      }
      const g=new r.BufferGeometry();
      g.setAttribute('position',new r.Float32BufferAttribute(vertices,3));
      g.setAttribute('color',new r.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
      // Make the repeated endpoint share a normal, avoiding a longitudinal seam.
      const normal=g.attributes.normal;
      for(let j=0;j<=levels;j++){
        const end=n*(levels+1)+j;
        const v=new r.Vector3().fromBufferAttribute(normal,j).add(new r.Vector3().fromBufferAttribute(normal,end)).normalize();
        normal.setXYZ(j,v.x,v.y,v.z);normal.setXYZ(end,v.x,v.y,v.z);
      }
      const m=new r.MeshStandardMaterial({vertexColors:true,side:r.DoubleSide,roughness:1});
      m.onBeforeCompile=s=>{
        if(rail){s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.29+.155*'+layer+'.0);');return;}
        s.vertexShader='varying vec3 ridgePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ridgePoint=position;');
        s.fragmentShader='varying vec3 ridgePoint;\n'+window.atlasValley.clouds+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 rUV=vec2(ridgePoint.x+ridgePoint.z*.61,ridgePoint.y+ridgePoint.z*.09);
          float fp=max(length(dFdx(rUV)),length(dFdy(rUV)));
          float broad=valleyNoise(rUV*.06);
          float bed=valleyNoise(vec2(rUV.x*.19+broad*1.8,rUV.y*.31+broad));
          float fleck=mix(valleyNoise(rUV*.8),.5,smoothstep(.3,1.7,fp));
          float seam=(1.-smoothstep(.033,.18,abs(bed-.43)))*(.5+.5*broad);
          diffuseColor.rgb*=.81+.24*broad+.20*bed+.10*fleck-.14*seam;
        `).replace('#include <fog_fragment>',`
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.24+.13*${layer}.0);
        `);
      };
      m.customProgramCacheKey=()=> 'ridge-eroded-2-'+rail+'-'+layer;
      const mesh=new r.Mesh(g,m);mesh.position.z=rail?0:-34;parent.add(mesh);
    }
  }

  // Keep all duplicate polyhedron vertices coincident and combine their
  // geometric normals. This removes giant flat facets without a sphere-like
  // outline; the surface is subsequently weathered by world-space strata.
  function cragGeometry(r,detail=4){
    const rock=new r.IcosahedronGeometry(1,detail),p=rock.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const ledge=.94+.12*Math.sin(7*x+3*y)*Math.cos(9*z-y)+.07*Math.sin(19*z+5*x);
      const fissure=.034*Math.sin(32*y+9*x+3*Math.sin(7*z));
      p.setXYZ(i,x*(ledge+fissure)+.13*y,y*(.93+.08*Math.sin(8*x-7*z))-.08*x,z*(ledge+fissure));
    }
    rock.computeVertexNormals();
    const n=rock.attributes.normal,groups=new Map(),keys=[];
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join('/');
      keys.push(key);
      if(!groups.has(key))groups.set(key,new r.Vector3());
      groups.get(key).add(new r.Vector3().fromBufferAttribute(n,i));
    }
    groups.forEach(v=>v.normalize());
    for(let i=0;i<n.count;i++){
      const v=groups.get(keys[i]);n.setXYZ(i,v.x,v.y,v.z);
    }
    n.needsUpdate=true;return rock;
  }

  function terrain(material){
    material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 fieldPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldPos=position;');
      s.fragmentShader='varying vec3 fieldPos;\n'+window.atlasValley.clouds+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        if(cameraPosition.y< -0.44 && fieldPos.y< -0.44)discard;
        vec2 u=fieldPos.xz;
        float footprint=max(length(dFdx(u)),length(dFdy(u)));
        float rough=mix(valleyNoise(u*8.),.5,smoothstep(.04,.16,footprint))
          +.6*mix(valleyNoise(u*29.),.5,smoothstep(.009,.05,footprint));
        float shade=valleyNoise(u*.23+rough*.15);
        float bank=valleyNoise(u*.08+shade*.24);
        float grove=1.-smoothstep(27.,52.,abs(u.y+19.));
        float iceField=smoothstep(35.,49.,u.x+shade*4.)*grove;
        float strata=rough+.14*sin(u.x*1.55-u.y*.90+shade*4.);
        float frost=iceField*mix(.68,1.,smoothstep(.46,.91,strata));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.185,.038),grove*smoothstep(24.,35.,u.x)*.75);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.94,1.),frost);
        diffuseColor.rgb*=.24+.38*rough+.64*shade;
        diffuseColor.rgb*=mix(vec3(.54,.66,.8),vec3(1.38,1.15,.89),smoothstep(.26,.72,bank));
        float elevation=fieldPos.y+.44+.075*(rough-.8)+.09*(shade-.5);
        float wet=(1.-smoothstep(.01,.39,elevation))*(1.-frost);
        vec3 gravel=mix(vec3(.075,.059,.039),vec3(.32,.25,.15),smoothstep(-.09,.35,elevation));
        diffuseColor.rgb=mix(diffuseColor.rgb,gravel*(.57+rough*.55),wet*.94);
        diffuseColor.rgb+=iceField*vec3(.15,.19,.25)*smoothstep(.81,1.31,strata);
      `);
    };
    material.userData.valleyGround=true;
    return material;
  }
  // Rooted, tapered leaves share their vertices along a folded midrib.
  // Both quality profiles have the same four heights, orientations and extent.
  function grassTuftGeometry(r,heights,folded=false){
    const points=[],indices=[],colors=[];
    const compact=folded==='compact'||folded==='fine',fine=folded==='fine';
    for(let j=0;j<(fine?4:compact?7:4);j++){
      const yaw=j*2.4,side=Math.cos(yaw),depth=Math.sin(yaw);
      const h=heights[j%4]*(compact?.72+.28*Math.sin(j*2.1+.5)**2:1);
      const arch=compact?(fine?.22:.25)+.045*j:.26+.12*j,base=points.length/3;
      const vertex=(t,w,shade,fold=0)=>{
        const bend=.13+arch*t*t+fold;
        points.push(side*bend-depth*w,h*t,depth*bend+side*w);
        colors.push(shade,shade*.99,shade*.89);
      };
      if(compact){
        // Distributed bases, varied heights and azimuths form actual full
        // meadow clumps; each leaf is a tapered thin physical lamina.
        const root=.055+.28*(j%3)/2,w=(fine?.052:.046)+.015*Math.sin(j*3.4)**2;
        points.push(side*root-depth*w,-.045,depth*root+side*w,
                    side*root+depth*w,-.035,depth*root-side*w,
                    side*(root+arch),h,depth*(root+arch));
        colors.push(.43,.43,.33,.50,.51,.39,1.08,1.10,.95);
        indices.push(base,base+1,base+2);
        continue;
      }
      if(!folded||j===3){
        if(j===3){
          vertex(0,-.072,.24);vertex(0,.072,.31);vertex(.73,0,.94);
          indices.push(base,base+1,base+2);
        }else{
          vertex(-.08,0,.21);
          vertex(.37,-.057,.68);vertex(.37,.057,.51);vertex(1,0,1.08);
          indices.push(base,base+2,base+1,base+1,base+2,base+3);
        }
        continue;
      }
      // A narrow fold at two heights makes the blade catch different light
      // on either side, while its base is buried and its tip converges.
      vertex(-.08,0,.21);
      vertex(.37,-.057,.68,.014);vertex(.37,0,.78,-.017);vertex(.37,.057,.51,.014);
      vertex(.73,-.034,.91,.010);vertex(.73,0,.99,-.012);vertex(.73,.034,.77,.010);
      vertex(1,0,1.08);
      indices.push(base,base+2,base+1,base,base+3,base+2,
        base+1,base+2,base+4,base+4,base+2,base+5,
        base+2,base+3,base+5,base+5,base+3,base+6,
        base+4,base+5,base+7,base+5,base+6,base+7);
    }
    const g=new r.BufferGeometry();
    g.setAttribute('position',new r.Float32BufferAttribute(points,3));
    g.setAttribute('color',new r.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  // Select a fixed, spatially distributed near-path cohort, not camera LOD:
  // turning, walking and resolution adaptation cannot swap these meshes.
  function grassDetailCohort(poses,density,pathCenter,pathWidth,shoreRadius){
    if(density<.65)return new Set();
    const candidates=[];
    for(let i=0;i<poses.length;i++){
      const [x,,z,h]=poses[i];
      const trail=Math.abs(x-pathCenter(z))-pathWidth(z);
      const overlook=Math.abs(z-25+.08*x);
      const shore=shoreRadius(x,z);
      if(h<.13||!(trail<2.6&&trail>-.5||overlook<3.8&&x>5&&x<41||shore>1.012&&shore<1.075))continue;
      const n=Math.sin(x*127.1+z*311.7)*43758.5453;
      candidates.push([i,n-Math.floor(n)]);
    }
    candidates.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    return new Set(candidates.slice(0,Math.floor(1400*density)).map(x=>x[0]));
  }
  // One rooted mesh family for the entire walkable field and lake edge.
  function foreground(r,parent,density,clock,clear){
    const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?{value:0}:clock;
    const random=sg(6281),poses=[],heads=[],turf=[];
    const heights=Array.from({length:4},()=>.55+.58*random());
    const g=grassTuftGeometry(r,heights,'compact'),fine=grassTuftGeometry(r,heights,'fine');
    function grassMaterial(folded){
      const m=new r.MeshLambertMaterial({side:r.DoubleSide,vertexColors:true});
      m.customProgramCacheKey=()=>folded?'fe-ground-fold-2':'fe-ground-compact-2';
      m.onBeforeCompile=s=>{
        s.uniforms.fieldTime=motion;
        s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>',`
          #include <defaultnormal_vertex>
          transformedNormal=normalMatrix*normalize(vec3(0.,1.,0.)+${folded?'.86':'.68'}*normalize(mat3(instanceMatrix)*normal));`);
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          outgoingLight+=diffuseColor.rgb*${folded?'.19':'.21'};
          #include <opaque_fragment>`);
        s.vertexShader='uniform float fieldTime;\n'+breeze+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          vec2 root=instanceMatrix[3].xz;
          vec2 gust=fieldBreeze(root,fieldTime);
          vec2 side=normalize(instanceMatrix[0].xz);
          transformed.xz+=position.y*position.y*.21*vec2(dot(gust,side),dot(gust,vec2(-side.y,side.x)));`);
      };
      return m;
    }
    const m=grassMaterial(false);
    for(let j=0;j<7400*density;j++){
      const z=34-random()*61,side=random()<.5?-1:1;
      const x=Ul(z)+side*(dg(z)*.77+random()**1.5*7);
      if(Mr(x,z).radius<1.012||(!clear(x,z)&&Math.abs(x-Ul(z))>dg(z)+.31))continue;
      const edge=xn(.7,1.55,Math.abs(x-Ul(z))/dg(z));
      const h=(.12+.42*random())*(.46+.54*edge);
      const c=new r.Color('#496336').lerp(new r.Color('#e7cc78'),random()**2*.75);
      poses.push([x,_n(x,z)-.035,z,h,random()*6.28,c]);
      if(j%11===0&&h>.29&&edge>.55)heads.push([x,_n(x,z),z,h,j*2.399,c]);
    }
    function plant(geometry,list,material=m){
      const groups=geometry===g?patches(list,p=>[p[0],p[2]]):[list];
      for(const points of groups){
        const mesh=new r.InstancedMesh(geometry,material,points.length),pose=new r.Object3D();
        points.forEach(([x,y,z,h,angle,c,width=1],i)=>{
          pose.position.set(x,y,z);pose.rotation.y=angle;pose.scale.set(h*width,h,h*width);pose.updateMatrix();
          mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,c);
        });
        mesh.layers.set(1);mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.6;parent.add(mesh);
      }
    }
    // Keep the eastern overlook clear at eye height. Taper grass into the path.
    const meadow=sg(163073);
    for(let j=0;j<4700*density;j++){
      const x=23+34*(meadow()-.5),z=16+20*meadow();
      const pathEdge=Math.abs(z-25+.08*x);
      if(pathEdge<1.1||Mr(x,z).radius<1.03)continue;
      const patch=.5+.23*Math.sin(x*1.73+z*.61)+.22*Math.cos(z*2.7-x*.64);
      const h=(.137+.16*meadow())*(.71+patch)*xn(1.1,1.72,pathEdge);
      const tint=new r.Color('#526932').lerp(new r.Color('#edcd71'),patch*.72+meadow()*.16);
      const y=_n(x,z)-.025;
      poses.push([x,y,z,h,meadow()*6.28,tint]);
      if(j%7===0&&patch>.44)heads.push([x,y,z,h,meadow()*6.28,tint]);
    }

    // Low continuous sward across the open walkable outer meadow. It is
    // deliberately shorter and finer than the existing tall seed grass;
    // the sparse outer orchard is no longer just painted terrain.
    const sward=sg(167049);
    for(let j=0;j<9400*density;j++){
      // Allocate most of this existing budget to broad, sparse groves that
      // people can actually walk through. Keep the rest across the open basin.
      const west=j%10<7,x=west?-51+43*sward():-55+118*sward(),z=west?31-89*sward():39-101*sward();
      const trail=Math.abs(x-Ul(z))-dg(z),look=Math.abs(z-25+.08*x);
      if(trail<4.1||look<5&&x>3&&x<48||Mr(x,z).radius<1.045||!clear(x,z))continue;
      const y=_n(x,z),slope=Math.hypot(_n(x+.55,z)-y,_n(x,z+.55)-y)/.55;
      if(slope>.70)continue;
      const patch=.5+.25*Math.sin(.43*x+.31*z)+.21*Math.cos(.61*z-.25*x);
      const h=(.15+.16*sward())*(.72+.43*patch);
      const tint=new r.Color('#4c713b').lerp(new r.Color('#b4bd74'),patch*.77);
      turf.push([x,y-.018,z,h,sward()*6.283,tint,1.28]);
    }
    if(heads.length){
      const stems=[],tones=[];
      const triangle=(a,b,c,tone)=>{stems.push(...a,...b,...c);tones.push(...tone,...tone,...tone);};
      for(let j=0;j<3;j++){
        const a=j*2.4,x=Math.cos(a),z=Math.sin(a),h=1.05+j*.21;
        const point=(t,w)=>[x*t*t*.29-z*w,t*h,z*t*t*.29+x*w];
        triangle(point(0,-.014),point(0,.014),point(1,.013),[.63,.66,.38]);
        triangle(point(0,-.014),point(1,.013),point(1,-.013),[.63,.66,.38]);
        for(let k=0;k<5;k++){
          const t=.67+k*.059,side=k%2?1:-1;
          triangle(point(t,0),point(t+.073,side*(.059-k*.006)),point(t+.087,0),[1.1,.94,.57]);
        }
      }
      const seedStems=new r.BufferGeometry();
      seedStems.setAttribute('position',new r.Float32BufferAttribute(stems,3));
      seedStems.setAttribute('color',new r.Float32BufferAttribute(tones,3));
      seedStems.computeVertexNormals();
      plant(seedStems,heads);
    }
    return {poses,finish(){
      const cohort=grassDetailCohort(poses,density,Ul,dg,(x,z)=>Mr(x,z).radius);
      const simple=[],detail=[],outer=turf.slice();
      poses.forEach((p,i)=>{
        if(cohort.has(i)){detail.push(p);return;}
        const [x,y,z,h,a,c,width=1]=p;
        const broad=width>1.14&&Math.abs(x-Ul(z))>dg(z)+5.5&&Math.abs(z-25+.08*x)>7;
        if(!broad){simple.push(p);return;}
        // Smaller independent roots make the open meadow finer without
        // duplicating the high-detail grass mesh.
        const d=.32*Math.min(1,h/.27),dx=d*Math.cos(a),dz=d*Math.sin(a);
        outer.push([x,y,z,h*.86,a,c,1.17]);
        const nx=x+dx,nz=z+dz;
        if(Mr(nx,nz).radius>1.013&&clear(nx,nz))outer.push([nx,_n(nx,nz)-.032,nz,h*.73,a+2.4,c,1.08]);
      });
      if(simple.length)plant(g,simple);
      if(outer.length)plant(fine,outer);
      const rich=grassTuftGeometry(r,heights,true);
      if(detail.length)plant(rich,detail,grassMaterial(true));
    }};
  }
  // One continuous shoreline. The viaduct spans the unwalkable part of the lake.
  function panorama(r,parent,grove,trees,clock,blocks,density){
    const random=sg(2057),tau=Math.PI*2,low=density<.65;
    const cream='#ffeac6',iron='#263746',timber='#643d30',brass='#e5ae54';
    const unit=new r.BoxGeometry(),metal=new r.MeshLambertMaterial();
    const outcrops=[],summitTrees=[];
    const rows=new Map(),pose=new r.Object3D();
    let rock,granite,graniteCover;
    function piece(geo,c,x,y,z,w,h,d,rz=0,mat=metal){
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(0,0,rz);pose.updateMatrix();
      if(geo===rock&&mat===metal)mat=granite;
      const key=geo.id+'/'+mat.id;
      if(!rows.has(key))rows.set(key,{geo,mat,list:[]});
      rows.get(key).list.push([pose.matrix.clone(),new r.Color(c)]);
      if(geo===rock&&h>1)outcrops.push([x,y,z,w,h,d]);
    }
    const box=(...args)=>piece(unit,...args);
    function flush(group){
      for(const {geo,mat,list} of rows.values()){
        const m=new r.InstancedMesh(geo,mat,list.length);
        list.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)});
        m.castShadow=m.receiveShadow=true;group.add(m);
      }
      rows.clear();
    }
    const masonry=kn(r,512,512,g=>{
      g.fillStyle='#675f58';g.fillRect(0,0,512,512);
      for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
        g.fillStyle='hsl(34,18%,'+(55+random()*26)+'%)';
        g.fillRect(i*64+(j%2)*32,j*32,62,30);
      }
      for(let i=0;i<22000;i++){
        g.fillStyle=i%2?'#fff8cf33':'#42373940';g.fillRect(random()*512,random()*512,2,2);
      }
    });
    masonry.wrapS=masonry.wrapT=r.RepeatWrapping;masonry.repeat.set(.27,.27);
    masonry.anisotropy=8;
    const stone=new r.MeshStandardMaterial({map:masonry,bumpMap:masonry,bumpScale:.024,roughness:.93});
    stone.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 bridgePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
        bridgePos=(instanceMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`);
      s.fragmentShader='varying vec3 bridgePos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float drip=sin(bridgePos.x*18.+sin(bridgePos.x*5.))*.037;
        float damp=1.-smoothstep(-.31,.42,bridgePos.y+drip);
        float soffit=1.-smoothstep(.58,1.36,abs(bridgePos.z+20.));
        float cornice=smoothstep(4.69,5.11,bridgePos.y);
        outgoingLight*=1.-.34*soffit-.26*cornice;
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.36,.49,.42),damp);
        #include <opaque_fragment>`);
    };
    const arch=new r.Shape();
    arch.moveTo(-5,-2);arch.lineTo(-4.32,-2);arch.lineTo(-4.32,.32);
    arch.absellipse(0,.32,4.32,3.84,Math.PI,0,true);
    arch.lineTo(4.32,-2);arch.lineTo(5,-2);arch.lineTo(5,5.1);arch.lineTo(-5,5.1);arch.closePath();
    const span=new r.ExtrudeGeometry(arch,{depth:2.72,bevelEnabled:false,curveSegments:14});
    for(let x=-2;x<=48;x+=10){
      piece(span,'#f3e1cf',x,0,-21.36,1,1,1,0,stone);
      for(const side of [-1,1]){
        for(let j=0;j<19;j++){
          const a=(j+.5)*Math.PI/19;
          box(j%2?'#d6bc9c':'#f5dcba',x+4.52*Math.cos(a),.32+4.04*Math.sin(a),-20+side*1.38,.76,.42,.16,a-Math.PI/2);
        }
        box(cream,x-5,.35,-20+side*1.38,1.56,.25,.24);
      }
    }
    box('#9c8067',23,5.18,-20,61,.25,3.22);
    for(const side of [-1,1]){
      box(iron,23,5.4,-20+side*.66,61,.12,.12);
      box(cream,23,5.15,-20+side*1.57,61,.14,.11);
      box(iron,23,5.94,-20+side*1.47,61,.052,.049);
      for(let j=-7;j<54;j++)box(iron,j,5.63,-20+side*1.47,.048,.64,.048);
    }
    for(let x=-7;x<54;x+=.54)box(timber,x,5.31,-20,.21,.09,1.91);
    // Gabled timber station to the west, snow-covered cottages on the east.
    // Reuse a single grain map and the existing instance batches for all three lodges.
    const woodNoise=sg(32819);
    const grain=kn(r,512,512,c=>{
      c.fillStyle='#e9dac6';c.fillRect(0,0,512,512);
      for(let i=0;i<3200;i++){
        const x=woodNoise()*610-95,y=woodNoise()*512;
        c.strokeStyle=i%4?'#54362322':'#fff9ee77';
        c.lineWidth=.3+woodNoise()*1.8;
        c.beginPath();c.moveTo(x,y);
        c.quadraticCurveTo(x+50,y+3*woodNoise(),x+120,y+.9);c.stroke();
      }
      for(let i=0;i<19;i++){
        c.save();c.translate(woodNoise()*512,woodNoise()*512);
        for(let j=1;j<6;j++){
          c.strokeStyle='#573a2535';c.beginPath();c.ellipse(0,0,4*j,1.2*j,0,0,tau);c.stroke();
        }
        c.restore();
      }
    });
    grain.anisotropy=4;
    const planks=new r.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.005,roughness:.73});
    const board=(c,x,y,z,w,h,d,angle=0)=>box(c,x,y,z,w,h,d,angle,planks);
    // The pane is opaque. A recessed curtain and lintel shift with the viewing ray.
    const glass=new r.MeshBasicMaterial();
    glass.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 paneUV; varying vec3 paneWorld;\n'+s.vertexShader.replace('#include <project_vertex>',`
        paneUV=uv;
        paneWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`);
      s.fragmentShader='varying vec2 paneUV; varying vec3 paneWorld;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray=normalize(paneWorld-cameraPosition);
        vec2 q=paneUV+vec2(.28,.076)*ray.xy/max(.38,abs(ray.z));
        float fold=.68+.15*cos(31.*q.x+sin(q.y*4.))+.08*sin(58.*q.x);
        float curtain=smoothstep(.25,.43,abs(q.x-.5)+.065*sin(5.*q.y));
        float trim=smoothstep(.40,.53,abs(q.y-.5));
        float falloff=1.-smoothstep(.04,.67,length((q-.5)*vec2(.48,1.)));
        vec3 inside=diffuseColor.rgb*(.26+.75*falloff)*mix(1.,fold*.63,curtain)*(1.-trim*.72);
        vec2 margin=min(paneUV,1.-paneUV);
        inside*=.42+.58*smoothstep(0.,.058,min(margin.x,margin.y*3.5));
        vec3 R=reflect(ray,vec3(0.,0.,1.));
        float ridge=.074+.045*sin(15.*R.x)+.025*sin(32.*R.x+1.4)+.009*sin(122.*R.x);
        vec3 outside=mix(vec3(.08,.13,.095),vec3(.59,.72,.82),smoothstep(ridge-.018,ridge+.018,R.y));
        float coat=.15+.65*pow(1.-abs(ray.z),3.);
        outgoingLight=mix(inside,outside,coat)+.07*outside;
        #include <opaque_fragment>`);
    };
    function lodge(x,z,w,h,snow){
      const y=_n(x,z),d=w*.67;
      blocks.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
      board(snow?'#884b37':'#eec98c',x,y+h/2-.4,z,w,h+.8,d);
      const gable=new r.Shape();
      gable.moveTo(-w/2,0);gable.lineTo(0,w*.32);gable.lineTo(w/2,0);gable.closePath();
      piece(new r.ExtrudeGeometry(gable,{depth:d,bevelEnabled:false}),timber,x,y+h,z-d/2,1,1,1);
      for(const s of [-1,1]){
        box(iron,x+s*w*.27,y+h+w*.15,z,w*.66,.27,d+.92,-s*.57);
        if(snow)box('#f6faff',x+s*w*.27,y+h+w*.15+.2,z,w*.66,.24,d+.98,-s*.57);
      }
      const face=z+d/2;
      // Mortised front gable with a ridge beam, outriggers and recessed attic vents.
      for(let i=0;i<12;i++){
        const t=(i+.5)/12;
        board(i%2?'#986647':'#a37150',x,y+h+w*.32*t,face+.012,w*(1-t),w*.025,.045);
      }
      board(timber,x,y+h+w*.15,face+.07,.16,w*.31,.13);
      board('#432d26',x,y+h,face+.08,w+.38,.19,.24);
      for(const sign of [-1,1]){
        board('#774a32',x+sign*w*.264,y+h+w*.16,face+.47,w*.64,.16,.132,-sign*.57);
        board('#d4aa75',x+sign*w*.264,y+h+w*.16+.088,face+.48,w*.64,.039,.145,-sign*.57);
        board(timber,x+sign*w*.24,y+h+w*.076,face+.079,w*.27,.115,.1,-sign*.6);
        for(let k=0;k<6;k++)box('#382823',x+sign*w*.46,y+h-.16,z+d*(k/5-.5),.38,.19,.17);
      }
      for(let i=0;i<5;i++)board('#41291c',x,y+h+.4+i*.115,face+.138,w*.112,.071,.072);
      for(let j=-2;j<=2;j++){
        const X=x+j*w*.185,Z=z+d/2;
        board(timber,X,y+h*.46,Z+.05,w*.16,h*.83,.16);
        for(let k=-1;k<=1;k+=2)box(j%2?'#ffbc55':'#fff0a5',X+k*w*.035,y+h*.51,Z+.15,w*.056,h*.61,.09,0,glass);
        board('#b48254',X,y+h*.192,Z+.16,w*.174,.097,.31);
        board('#ac7c56',X,y+h*.838,Z+.15,w*.173,.114,.26);
        for(const k of [-1,1]){
          board('#96603b',X+k*w*.072,y+h*.51,Z+.14,.08,h*.64,.14);
          board('#9a6644',X+k*w*.033,y+h*.119,Z+.14,w*.057,h*.103,.054);
          box('#493527',X+k*w*.033,y+h*.119,Z+.17,w*.043,h*.072,.025);
          box('#59331e',X+k*w*.071,y+h*.836,Z+.264,.092,.19,.054);
        }
        board('#805237',X,y+h*.51,Z+.19,.05,h*.64,.054);
        board('#82583b',X,y+h*.714,Z+.2,w*.143,.039,.052);
        board('#664127',X+w*.09,y+h*.466,Z+.065,.10,h*.9,.15);
        box(timber,X,y+h*.55,Z+.21,w*.16,.075,.08);
      }
      box(timber,x,y+h*.92,z+d/2+.43,w+.4,.19,1.22);
      box('#523d36',x+w*.29,y+h*1.15+1.41,z-.6,.72,.15,.81);
      box('#312d30',x+w*.29,y+h*1.15+1.51,z-.6,.52,.075,.58);
      box('#885546',x+w*.29,y+h*1.15,z-.6,.55,2.8,.65);
      for(const side of [-1,1]){
        for(let i=0;i<15;i++){
          const k=(i+.5)/15;
          box('#334553',x+side*w*k*.53,y+h+w*(.343-.34*k),z,w*.046,.065,d+1,-side*.57);
        }
        for(let i=0;i<13;i++)board(snow?'#90513e':'#d6aa76',x+side*(w*.5+.035),y+h*i/13,z,.064,h*.073,d);
        for(const k of [-1,1])board(timber,x+side*(w*.5+.07),y+h*.46,z+k*d*.27,.09,h*.96,.125);
        box(timber,x+side*w*.49,y+h*.5,z+d*.5,.18,h,.22);
      }
    }
    lodge(-6.4,-12,8.6,3.54,false);
    lodge(52,-11,6.3,3.25,true);lodge(58,-17,5.8,4.19,true);
    // Crags flank the approaches. A summer cascade falls into the far cove.
    rock=cragGeometry(r,low?2:3);
    function rockMaterial(cover){
     const material=new r.MeshStandardMaterial({roughness:.97});
     material.customProgramCacheKey=()=>'valley-weathered-crag-2-'+cover;
     material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 cliff; varying vec3 cragPoint; varying float cragSlope;\n'+s.vertexShader.replace('#include <project_vertex>',`
        cliff=(instanceMatrix*vec4(transformed,1.)).xyz;
        cragPoint=position;
        vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        cragSlope=normalize(mat3(instanceMatrix)*(normal/(sc*sc))).y;
        #include <project_vertex>`);
      s.fragmentShader='varying vec3 cliff; varying vec3 cragPoint; varying float cragSlope;\n'+window.atlasValley.clouds+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 strata=vec2(cliff.x+cliff.z*.65,cliff.y*2.7+cliff.x*.32);
        float seam=valleyNoise(strata*.51+.38*valleyNoise(strata));
        float fleck=valleyNoise(strata*2.);
        // Project the spray onto the cove walls, in the same coordinates as the jets.
        vec2 wall=cliff.xz-vec2(19.,-50.);
        float cove=1.-smoothstep(5.,10.,length(wall));
        float dampHeight=cliff.y+.92*(fleck-.5)+1.45*(seam-.5);
        float wetRock=cove*(1.-smoothstep(.06,2.85,dampHeight));
        float ledge=seam+.16*(fleck-.5);
        float resolved=1.-smoothstep(.22,.94,length(fwidth(strata)));
        float fissure=(1.-smoothstep(.008,.077,abs(ledge-.43)))*resolved*(.6+.4*cove);
        diffuseColor.rgb*=.65+.43*seam+.26*fleck;
        diffuseColor.rgb*=.74+.26*smoothstep(-.5,5.,cliff.y);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.59,.63),wetRock)*(1.-.38*fissure);
        ${cover?`
          // Frost and moss actually coat the existing slope; no separate
          // green or white ellipsoid is stacked on top of the cliff.
          float soil=valleyNoise(cliff.xz*.7+vec2(cliff.y*.28));
          float growth=smoothstep(.27,.72,cragPoint.y+(soil-.5)*.35)
            *smoothstep(.02,.48,cragSlope+.09*(soil-.5));
          float snowy=smoothstep(29.,39.,cliff.x);
          vec3 moss=mix(vec3(.09,.18,.044),vec3(.25,.36,.09),soil);
          vec3 snow=mix(vec3(.57,.68,.73),vec3(.89,.94,.96),soil);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(moss,snow,snowy),growth*.94);
        `:''}
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.28+.19*fleck,wetRock);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Surface gradient in view space, independent of stretched instance UVs.
        float relief=resolved*(.052+.014*cove)*seam+.020*resolved*fleck-.022*fissure;
        vec3 dxRock=-dFdx(vViewPosition),dyRock=-dFdy(vViewPosition);
        vec3 axisS=cross(dyRock,normal),axisT=cross(normal,dxRock);
        float detRock=dot(dxRock,axisS);
        vec3 slopeRock=dFdx(relief)*axisS+dFdy(relief)*axisT;
        normal=normalize(normal-slopeRock*sign(detRock)/max(abs(detRock),1.e-7));
      `);
     };
     return material;
    }
    granite=rockMaterial(false);graniteCover=rockMaterial(true);
    for(const s of [-1,1])for(let j=0;j<15;j++){
      const x=23+s*(32+random()*8),z=-24-random()*7,h=6+random()*6;
      piece(rock,s<0?'#727866':'#707985',x,0,z,4.1,h*1.04,4.7,0,graniteCover);
    }
    for(let j=0;j<50;j++){
      const x=-10+random()*70,z=-56-random()*10,h=6+5*random()+3*Math.sin(x*.21)+(x>32?8:0);
      piece(rock,'#58696a',x,0,z,7,h*1.025,6,0,graniteCover);
      // Forest silhouettes break up the skyline above the exposed rock.
      for(let k=-2;k<=2;k++){
        const X=x+1.33*k;
        summitTrees.push([X,z,4+4*Math.abs(Math.cos(j*17+k)),
          X>32?'#ecf6ff':X>24?'#e97626':'#426b50']);
      }
    }
    const v=rock.attributes.position;
    // Sample the actual deformed cliff triangles in local XZ. Solve the
    // barycentric coordinates once for each candidate, never per frame.
    function rockTop(x,z){
      let top=_n(x,z);
      for(const [cx,cy,cz,w,h,d] of outcrops){
        const u=(x-cx)/w,vv=(z-cz)/d;
        if(Math.abs(u)>1.35||Math.abs(vv)>1.35)continue;
        for(let i=0;i<v.count;i+=3){
          const ax=v.getX(i),az=v.getZ(i),bx=v.getX(i+1)-ax,bz=v.getZ(i+1)-az;
          const dx=v.getX(i+2)-ax,dz=v.getZ(i+2)-az,det=bx*dz-bz*dx;
          if(Math.abs(det)<1e-8)continue;
          const s=((u-ax)*dz-(vv-az)*dx)/det,t=((vv-az)*bx-(u-ax)*bz)/det;
          if(s<0||t<0||s+t>1)continue;
          top=Math.max(top,cy+h*((1-s-t)*v.getY(i)+s*v.getY(i+1)+t*v.getY(i+2)));
        }
      }
      return top;
    }
    // Each ring samples flight time, so equal travel times span longer
    // distances lower down. Shrink cross-section as the jet accelerates.
    const still=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const flowTime=still?{value:0}:clock;
    const jets=low?7:11,sides=low?7:10,steps=low?22:36;
    const verts=[],coords=[],faces=[],spray=sg(7391);
    for(let j=0;j<jets;j++){
      const lane=(j+.5)/jets-.5,first=verts.length/3;
      const speed=3.85+.22*Math.cos(j*4.1),height=14.45+.12*Math.sin(j*2);
      const width=(4.45+1.1*Math.cos(j*3.7))/jets;
      for(let k=0;k<=steps;k++){
        const t=k/steps*Math.sqrt(2*(height+.8)/9.81);
        const radius=width*Math.sqrt(speed/Math.hypot(speed,9.81*t));
        for(let i=0;i<=sides;i++){
          const a=tau*i/sides;
          verts.push(19+lane*(4.1+.12*t)+.044*t*Math.sin(j*3)+radius*Math.cos(a),
            height-4.905*t*t+radius*Math.sin(a)*speed/Math.hypot(speed,9.81*t),
            -52.85+speed*t+radius*Math.sin(a)*9.81*t/Math.hypot(speed,9.81*t));
          coords.push(a,t,j);
          if(k&&i){
            const b=first+k*(sides+1)+i;
            faces.push(b-sides-2,b-sides-1,b,b-sides-2,b,b-1);
          }
        }
      }
    }
    const jetsGeo=new r.BufferGeometry();
    jetsGeo.setAttribute('position',new r.Float32BufferAttribute(verts,3));
    jetsGeo.setAttribute('flight',new r.Float32BufferAttribute(coords,3));
    jetsGeo.setIndex(faces);
    const fall=new r.Mesh(jetsGeo,new r.ShaderMaterial({
      uniforms:{time:flowTime},side:r.DoubleSide,
      vertexShader:`attribute vec3 flight; varying vec3 flow; varying vec3 world;
        uniform float time;
        void main(){
          flow=flight;
          float t=flow.y;
          float phase=flow.z*7.+(t-time)*14.;
          world=position;
          world.xz+=vec2(cos(flow.x),sin(flow.x))*(.012+.061*t)*sin(phase+flow.x*3.);
          world.x+=.038*t*sin(phase*.5);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`varying vec3 flow; varying vec3 world; uniform float time;
        void main(){
          float t=flow.y, age=t-time;
          // Coherent descent breaks into turbulent entrained air. Filter each
          // narrow stream by its screen footprint, not by a distance cutoff.
          float streak=flow.x*4.3+flow.z*7.71+.69*sin(age*7.4+flow.z);
          float broadswell=sin(age*9.1+flow.z*2.37+sin(flow.x*2.));
          float finePhase=flow.x*15.7+flow.z*27.1+age*19.9;
          float threads=sin(streak)*(.5-.5*smoothstep(.55,2.7,fwidth(streak)));
          float fine=sin(finePhase)*(1.-smoothstep(.8,3.8,fwidth(finePhase)));
          float air=smoothstep(.10,1.75,t+.18*broadswell+.12*threads);
          vec3 viewDir=normalize(cameraPosition-world);
          vec3 n=normalize(cross(dFdx(world),dFdy(world)));
          n=faceforward(n,-viewDir,n);
          float viewDot=clamp(dot(n,viewDir),0.,1.);
          // Air-water dielectric (IOR about 1.33): clear upper jets reflect
          // the sky at grazing incidence; entrained air broadens highlights
          // and makes the lower fall predominantly diffuse, not polished tubes.
          float fresnel=.0204+.9796*pow(1.-viewDot,5.);
          vec3 sunDir=normalize(vec3(22.,11.,-63.));
          vec3 reflected=reflect(-viewDir,n);
          vec3 reflectedSky=mix(vec3(.21,.34,.38),vec3(.66,.80,.88),smoothstep(-.13,.58,reflected.y));
          float glint=pow(max(0.,dot(reflected,sunDir)),mix(96.,12.,air));
          vec3 clearFlow=vec3(.09,.29,.34),aerated=vec3(.79,.91,.93);
          vec3 c=mix(clearFlow,aerated,.12+.69*air);
          c*=.78+.16*threads+.075*broadswell+.055*fine+.09*max(0.,dot(n,sunDir));
          c=mix(c,reflectedSky,fresnel*(1.-.65*air)*.64);
          c+=vec3(1.,.86,.67)*glint*(.05+.08*air);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    fall.name='Cove jets';parent.add(fall);
    piece(rock,'#697d68',19,0,-57,7,16.35,6);
    piece(rock,'#52625a',19,12.9,-54.2,3.75,1.84,2.25);
    for(const side of [-1,1]){
      piece(rock,'#485650',19+side*4.3,5.7,-53,2.7,9.7,2.9);
      piece(rock,'#56645a',19+side*3.25,2.1,-50.2,1.8,4.7,2.3);
    }
    // Ballistic spray at the plunge pool, in a single batch.
    const drops=new r.BufferGeometry(),seeds=[];
    for(let j=0;j<(low?180:460);j++)seeds.push(spray(),spray(),spray());
    drops.setAttribute('position',new r.Float32BufferAttribute(seeds,3));
    const mist=new r.Points(drops,new r.ShaderMaterial({
      uniforms:{time:flowTime},transparent:true,depthWrite:false,
      vertexShader:`uniform float time; varying float alpha;
        void main(){
          float life=.32+.63*position.z;
          float u=fract(time/life+position.x),a=position.y*6.283185;
          float reach=u*(.56+1.55*position.z);
          vec3 p=vec3(16.8+4.4*position.x,-.425+4.905*life*life*u*(1.-u),-46.1);
          p.xz+=vec2(cos(a),sin(a))*reach;
          vec4 eye=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*eye;
          // Mix fine droplets with a soft, low veil at the impact line.
          float veil=1.-smoothstep(.12,.48,position.z);
          float size=mix(18.+24.*position.y,174.,veil);
          gl_PointSize=clamp(size*(1.-.42*u)/max(1.,-eye.z),1.,32.);
          alpha=mix(.67,.16,veil)*(1.-u*u);
        }`,
      fragmentShader:`varying float alpha;
        void main(){
          gl_FragColor=vec4(.87,.97,1.,alpha*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    mist.frustumCulled=false;parent.add(mist);
    // Preserve the random sequence used by later scenery.
    for(let j=0;j<96;j++)random();
    // Shoals follow the same irregular ellipse as the terrain. No new colliders.
    const shoal=sg(21706),pebble=new r.IcosahedronGeometry(1,0);
    for(let j=0;j<(low?52:90);j++){
      const a=shoal()*tau;
      const edge=Mr(23+25*Math.cos(a),-17+34*Math.sin(a)).edge;
      const cx=23+25*Math.cos(a)*edge,cz=-17+34*Math.sin(a)*edge;
      if(Math.abs(cz+20)<3.5||Math.abs(cz+12)<3&&cx<0)continue;
      for(let i=0;i<11;i++){
        const X=cx+shoal()*3.6-1.8,Z=cz+shoal()*3.6-1.8;
        const Y=_n(X,Z),size=.042+.25*shoal()**2;
        if(Y<-.51||Y>.18)continue;
        const snow=X>39&&Y>-.16;
        const color=snow?'#c8d4d8':Y<-.3?'#443e35':['#9e907b','#817b69','#796856'][i%3];
        piece(pebble,color,X,Y-.016,Z,size,size*.57,size*(.53+shoal()),shoal()*.58-.29);
      }
    }
    // Sample the true waterline rather than the nominal basin perimeter.
    for(let j=0;j<(low?45:85);j++){
      const a=shoal()*tau,dx=25*Math.cos(a),dz=34*Math.sin(a);
      let inner=.62,outer=1.32;
      for(let k=0;k<9;k++){
        const t=(inner+outer)*.5;
        if(_n(23+t*dx,-17+t*dz)<-.44)inner=t;
        else outer=t;
      }
      for(let k=0;k<8;k++){
        const x=23+dx*inner+1.8*shoal()-.9,z=-17+dz*inner+1.6*shoal()-.8;
        const y=_n(x,z),size=.025+.142*shoal()**2;
        piece(pebble,y<-.35?'#55493c':'#918574',x,y,z,size,size*.62,size*.81,shoal()-.5);
      }
    }
    // Shore grasses root in shallow water. Use the existing grass batch and an
    // independent seed for new positions, after the original trees are populated.
    function reeds(){
      const randomBank=sg(4967);
      for(let i=0;i<74;i++){
        const a=randomBank()*tau,edge=Mr(23+25*Math.cos(a),-17+34*Math.sin(a)).edge;
        const x=23+25*Math.cos(a)*edge,z=-17+34*Math.sin(a)*edge;
        if(Math.abs(x-23)<4.5||Math.abs(z+20)<2.9||x>40)continue;
        for(let j=0;j<(low?9:19);j++){
          const X=x+randomBank()*3-1.5,Z=z+randomBank()*3-1.5,Y=_n(X,Z);
          if(Y<-.59||Y>.105)continue;
          const tint=new r.Color('#53612d').lerp(new r.Color('#c8a45c'),randomBank()*.87);
          grove.tuft(X,Y,Z,.32+.59*randomBank(),tint);
        }
      }
    }
    // A compact seasonal sequence is repeated along both banks.
    const palettes=[['#ff91b1','#ffcfde','#ffedf2'],['#85be45','#418555','#b8d758'],
      ['#ff9c28','#d63e16','#ffcd49'],['#e1f1ff','#f8fcff','#c8e3f8']];
    // Reject sharp drop-offs, not just unsupported centres. Dense plantings
    // on nearly vertical faces otherwise read as trunks suspended in front.
    function stable(x,z,y,span){
      return [[span,0],[-span,0],[0,span],[0,-span]].every(([a,b])=>
        Math.abs(rockTop(x+a,z+b)-y)<span*1.28);
    }
    for(const [x,z,h,tint] of summitTrees){
      const y=rockTop(x,z);
      if(stable(x,z,y,.34))grove.tree(x,y-.22,z,h,'fir',tint);
    }
    function plant(x,z,h,zone){
      if(z< -49&&Math.abs(x-19)<9)h=Math.min(h,Math.max(3,1.15*Math.abs(x-19)));
      const kind=zone===3?'fir':'green',c=palettes[zone][Math.floor(random()*3)];
      const ground=_n(x,z),top=rockTop(x,z);
      const onLedge=top>ground+.28;
      if(onLedge){
        if(!stable(x,z,top,.64)||top<3.5)return;
        h=Math.min(h,3.2+.26*h);
      }
      if(!onLedge&&z< -49&&!groveSpace(trees,x,z,h))return;
      grove.tree(x,onLedge?top-.18:ground,z,h,kind,c);
      if(!onLedge)trees.push([x,z,h,kind]);
    }
    for(let j=0;j<(low?94:151);j++){
      const x=-8+random()*65,z=-52-random()*7;
      if(Math.abs(x-19)<3.6)continue;
      plant(x,z,7+random()*12,x<11?0:x<27?1:x<35?2:3);
    }
    for(let j=0;j<58;j++){
      const s=j%2?1:-1,z=16-random()*55,x=23+s*(28+random()*5);
      if(Math.abs(z+20)<4||Math.abs(z+12)<4||z>4&&s>0)continue;
      plant(x,z,4+random()*5,s<0?(z< -25?1:0):(z< -25?2:3));
    }
    for(const [x,z,zone] of [[7,19,0],[11,24,0],[35,14,2],[38,12,2],[39,18,3],[3,13,0],[45,-4,3]]){
      plant(x,z,6+random()*2.5,zone);
    }
    for(const [x,z,h] of [[39,11,12],[42,10,10],[44,7,14],[46,4,11],[48,2,14],[49,-4,10]]){
      plant(x,z,h,3);
    }
    for(let j=0;j<18;j++){
      const x=j<7?11+j*.65:22+(j-7)*1.23;
      plant(x,-51.3-random()*2,12+random()*7,x<27?1:2);
    }
    reeds();
    flush(parent);
    const train=new r.Group();parent.add(train);
    for(let j=-2;j<=2;j++){
      const x=j*5.46;
      box('#143a46',x,.97,0,5.38,1.53,1.72);
      box('#425464',x,1.79,0,5.42,.16,1.81);
      box('#222e36',x,.29,0,5.32,.19,1.61);
      box('#809299',x,1.92,0,2.7,.14,1.14);
      for(const s of [-1,1]){
        box(brass,x,.67,s*.87,5.39,.08,.06);
        box('#698084',x,1.64,s*.876,5.32,.045,.06);
        for(let k=-3;k<=3;k++){
          box('#20383b',x+k*.68,1.43,s*.899,.55,.035,.032);
          box('#3d524d',x+k*.68+.09,1.21,s*.899,.023,.69,.032);
        }
        for(let k=-3;k<=3;k++){
          const tint=['#ffcb76','#ffe8b6','#e2b884','#f9ddb0'][(k+3+(j+2)*3)%4];
          box(tint,x+k*.68,1.21,s*.87,.55,.69,.04,0,glass);
        }
        box(iron,x+s*1.78,.2,0,1.16,.41,1.42);
      }
    }
    flush(train);train.layers.set(1);train.children.forEach(m=>m.layers.set(1));
    // Supply the train transform to the lake without invalidating the static bank cache.
    const centre=parent.parent.userData.valleyTrain;
    if(centre)centre.value=train.position;

    return time=>train.position.set(23+(still?0:15.8*Math.sin(time*.218)),5.5,-20);
  }

  function valleyField(r,parent,density,trees,clear,clock,blocks){
    const nearGrass=foreground(r,parent,density,clock,clear);
    const rand=sg(371),makeGrove=valleyPlants(r,clock,density,nearGrass),grove=makeGrove(parent,732);
    const ground=parent.children.find(obj=>obj.material?.userData?.valleyGround);
    if(ground)refineShore(r,ground.geometry,density<1?1:2);
    fieldRanges(r,parent,density);
    trees.push([-4.6,27.9,7.6,'green'],[-5.9,23.1,6.5,'green'],
      [-3.95,6.2,6.75,'green'],[-5.8,4.4,5.4,'green']);
    for(const [x,z,h,kind] of trees){
      const tint=kind==='gold'?'#b99942':kind==='fir'?'#819590':kind==='bare'?'#cbbaa1':rand()<.48?'#92aa49':'#688a43';
      if(z> -54&&z<23&&x> -13&&x<56){
        if(x>39)grove.tree(x,_n(x,z),z,h,'fir','#e5f3ff');
        else grove.tree(x,_n(x,z),z,h,'green',x<10?'#ffbddd':x>27?'#ff8d23':'#70b553');
      }else grove.tree(x,_n(x,z),z,h,kind,tint);
    }
    for(let i=0;i<280;i++){
      const x=rand()*230-115,z=-80-48*Math.sin(.041*x)-rand()*15;
      if(!clear(x,z)||Mr(x,z).radius<1.1||z< -141)continue;
      grove.tree(x,_n(x,z),z,2+rand()*6,z< -86?'fir':'green',z< -86?'#879690':'#677e4c');
    }
    for(let i=0;i<21500*density;i++){
      const z=39-rand()*(i%3?62:165),x=Ul(z)+(rand()-.5)*(i%3?39:165);
      if(Mr(x,z).radius<1.01||Math.abs(x-Ul(z))<dg(z)*.73||(!clear(x,z)&&Math.abs(x-Ul(z))>dg(z)+.32))continue;
      const patch=.5+.21*Math.sin(.88*x+z*.47)+.19*Math.cos(x*.54-z*.81)+rand()*.18;
      // Preserve the random draw boundary for distant placements and trees.
      const bloom=z> -50&&patch>.48&&rand()<.19;
      const y=_n(x,z),habitat=meadowHabitat(x,z,Mr(x,z).radius,
        Math.hypot(_n(x+.55,z)-y,_n(x,z+.55)-y)/.55);
      const c=new r.Color('#365a37').lerp(new r.Color('#c3b76b'),(.48*patch+.44*habitat.patch));
      c.lerp(new r.Color('#365b43'),.23*habitat.wet);
      const shade=.88+.14*Math.sin(.37*x-.25*z)+.19*Math.sin(.61*z+.09*x);
      c.multiplyScalar(shade);
      c.lerp(new r.Color('#d4dfdc'),Math.max(xn(45,95,-z),xn(35,46,x)*xn(29,14,z)));
      grove.tuft(x,y,z,(.2+patch*.42)*habitat.height,c,bloom);
    }
    // A separate random stream keeps every existing tree and train in place.
    const fringe=makeGrove(parent,217),seed=sg(76123);
    for(let i=0;i<6100*density;i++){
      const x=23+(seed()-.5)*42,z=13+seed()*23;
      const edge=Math.abs(z-25+.08*x),radius=Mr(x,z).radius;
      if(radius<1.019||edge<1.02)continue;
      const bank=1-xn(1.02,1.12,radius);
      const drift=.5+.25*Math.cos(x*.87-z*.44)+.22*Math.sin(x*1.37+z*.83);
      const tint=new r.Color('#527439').lerp(new r.Color('#ceb95f'),.62*drift+.15*seed());
      tint.lerp(new r.Color('#a77133'),xn(30,40,x)*.55);
      const h=(.227+.245*seed()+bank*.32)*(.8+.47*drift)*xn(1.,1.52,edge);
      if(h>.09)fringe.tuft(x,_n(x,z),z,h,tint,drift>.65&&seed()<.088);
    }
    // Low grass knits the larger tufts together without covering the footpath.
    const blades=sg(90035);
    for(let j=0;j<3400*density;j++){
      const x=8+blades()*30,z=17+blades()*18;
      if(Math.abs(z-25+.08*x)<1.1||Mr(x,z).radius<1.01)continue;
      const patch=.5+.28*Math.cos(x*1.73+z*.61)+.17*Math.sin(2.7*z-.64*x);
      const color=new r.Color('#677d38').lerp(new r.Color('#c8b95d'),patch*.72);
      fringe.tuft(x,_n(x,z)+.044,z,.125+blades()*.135,color);
    }
    // Short shoreline colonies, sampled from the same bed as the water.
    // Use a separate stream to leave the authored train and forest intact.
    const sedge=sg(807132);
    for(let i=0;i<640*density;i++){
      const x=sedge()*152-76,z=-47-sedge()*85;
      if(Mr(x,z).radius<1.1||Math.abs(x-Ul(z))<dg(z)+1.45)continue;
      const tint=new r.Color('#798568').lerp(new r.Color('#dfdfc7'),xn(51,102,-z)*.8);
      for(let k=0;k<5;k++){
        const px=x+sedge()*1.9-.95,pz=z+sedge()*1.9-.95;
        nearGrass.poses.push([px,_n(px,pz)-.04,pz,.13+.2*sedge(),sedge()*6.283,tint]);
      }
    }
    for(let i=0;i<720*density;i++){
      const angle=sedge()*Math.PI*2;
      const dx=25*Math.cos(angle),dz=34*Math.sin(angle);
      const scale=Mr(23+dx,-17+dz).edge*(.994+sedge()*.068);
      const x=23+dx*scale,z=-17+dz*scale;
      if(Math.abs(z+20)<2.8||Math.abs(x-Ul(z))<dg(z)+.38)continue;
      const ice=x>40||z< -55;
      const tint=new r.Color(ice?'#b1bdb1':'#647435').lerp(new r.Color(ice?'#edf4f2':'#d2ae57'),sedge());
      for(let k=0;k<6;k++){
        const px=x+sedge()*.92-.46,pz=z+sedge()*.92-.46,y=_n(px,pz);
        if(y<-.46||y>.32)continue;
        nearGrass.poses.push([px,y-.045,pz,.12+.25*sedge(),sedge()*6.283,tint]);
      }
    }
    fringe.finish();
    const animate=panorama(r,parent,grove,trees,clock,blocks,density);
    grove.finish();nearGrass.finish();
    // Soft ground contact stays visible when shadow maps are disabled.
    const shadow=kn(r,128,128,ctx=>{
      const g=ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,255,255,.74)');
      g.addColorStop(.58,'rgba(255,255,255,.4)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
      const dapple=sg(6513);
      ctx.globalCompositeOperation='destination-out';
      for(let i=0;i<410;i++){
        ctx.fillStyle='rgba(0,0,0,.29)';ctx.beginPath();
        ctx.ellipse(dapple()*128,dapple()*128,1+dapple()*5,1+dapple()*3,dapple()*3,0,6.2832);ctx.fill();
      }
    });
    const pos=[],uv=[],idx=[];
    for(const [x,z,h] of trees){
      if(z> -42&&Math.abs(x-20)<47){
        const start=pos.length/3,rad=Math.min(1.36,.14*h);
        for(let k=0;k<4;k++){
          const u=k%2,v=k>>1,px=x+(2*u-1)*rad,pz=z+(2*v-1)*rad;
          pos.push(px,_n(px,pz)+.036,pz);uv.push(u,v);
        }
        idx.push(start,start+1,start+2,start+2,start+1,start+3);
      }
      const steps=z< -49||Math.abs(x)>61?3:7;
      for(let i=0;i<=steps;i++)for(let j=0;j<=steps;j++){
        const u=i/steps,v=j/steps,px=x+h*((u-.5)*.98-(v-.12)*.63),pz=z+h*(v-.12)*1.84;
        const k=pos.length/3;
        pos.push(px,_n(px,pz)+.031,pz);uv.push(u,v);
        if(i&&j)idx.push(k,k-steps-1,k-1,k-1,k-steps-1,k-steps-2);
      }
    }
    const geometry=new r.BufferGeometry();
    geometry.setAttribute('position',new r.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new r.Float32BufferAttribute(uv,2));geometry.setIndex(idx);
    parent.add(new r.Mesh(geometry,new r.MeshBasicMaterial({map:shadow,color:'#1d3032',side:r.DoubleSide,transparent:true,depthWrite:false})));
    const sky=parent.children.find(obj=>obj.material?.uniforms?.upper)?.material;
    if(sky){
      sky.uniforms.meadowClock=clock;
      sky.fragmentShader='uniform float meadowClock;\n'+sky.fragmentShader
        .replace('float n=0.,w=.52;',`
          p+=vec2(.009,.003)*meadowClock;
          float mass=valleyNoise(p*1.27);
          float rim=valleyNoise(p*1.27+sun.xz*.14);
          float n=0.,w=.52;`)
        .replace('vec3 sky=mix(base,cloud,cover*daylight);',`
          float relief=clamp((mass-rim)*3.,-.36,.43);
          cloud*=vec3(.88,.9,.96)+relief;
          cloud+=vec3(1.,.76,.43)*pow(a,9.)*(1.-smoothstep(.48,.69,n))*.64;
          vec3 sky=mix(base*vec3(.83,.94,1.04),cloud,cover*daylight);`);
    }
    const controller=window.lastDay?.motionController?.();
    let moving=false,until=0;
    return {
      spawn:{x:23,z:32,yaw:0},
      update(dt,time){
        clock.value=Number.isFinite(time)?time:clock.value+dt;
        animate(clock.value);
      },
      resolutionMotion(player,paused,resize){
        if(controller){controller.tick(player,paused,resize);return;}
        const now=performance.now();
        if(Math.hypot(player.vx,player.vz)>.12)until=now+380;
        const active=!paused&&now<until;
        if(active!==moving){moving=active;resize();}
      },
      resolutionActive:()=>controller?.moving??moving,
      pixelRatio(w,h,dpr,quality,base){
        return window.lastDay?.pixelRatio(w,h,dpr,quality,base,controller?.moving??moving)??base;
      }
    };
  }

  // Match PlaneGeometry's two triangles in every cell; stems stay buried
  // on the rendered slope rather than hovering over the analytic height.
  function railGround(x,z,height){
    const dx=244/80,dz=132/48;
    const u=Math.max(0,Math.min(80-1e-9,(x+122)/dx));
    const v=Math.max(0,Math.min(48-1e-9,(z+66)/dz));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const xx=-122+i*dx,zz=-66+j*dz;
    const left=height(xx,zz),right=height(xx+dx,zz),down=height(xx,zz+dz);
    if(a+b<=1)return left*(1-a-b)+right*a+down*b;
    return right*(1-b)+down*(1-a)+height(xx+dx,zz+dz)*(a+b-1);
  }
  // A close railway tussock has a dense fan of tapered, differently
  // inclined blades. The middle distance uses a smaller six-blade fan.
  // Both are true non-coplanar leaves; no alpha textures or overlaid cards.
  function railTuftGeometry(r,count){
    const p=[],c=[],ix=[];
    for(let j=0;j<count;j++){
      const a=j*2.399963,dx=Math.cos(a),dz=Math.sin(a);
      const root=.08+.16*((j*3)%7)/6;
      const length=.40+.60*(.5+.5*Math.sin(j*2.77+.91));
      const lean=.14+.37*(1-length),width=.031+.013*(.5+.5*Math.cos(j*4.2));
      const shade=.97+.13*Math.sin(j*3.3);
      const base=p.length/3,tip=root+lean;
      p.push(dx*root-dz*width,-.05,dz*root+dx*width,
             dx*root+dz*width,-.045,dz*root-dx*width,
             dx*tip,length,dz*tip);
      c.push(.58,.62,.48,.64,.68,.51,shade,shade*1.01,shade*.93);
      ix.push(base,base+1,base+2);
    }
    const g=new r.BufferGeometry();
    g.setAttribute('position',new r.Float32BufferAttribute(p,3));
    g.setAttribute('color',new r.Float32BufferAttribute(c,3));
    g.setIndex(ix);g.computeVertexNormals();return g;
  }
  function railSwardMaterial(r){
    const close=railTuftGeometry(r,12),far=railTuftGeometry(r,6);
    const material=new r.MeshLambertMaterial({side:r.DoubleSide,vertexColors:true});
    material.customProgramCacheKey=()=> 'fe-rail-rooted-sward-3';
    material.onBeforeCompile=s=>{
      // A thin leaf transmits sky illumination through either face. After
      // Three's double-sided flip, orient the lighting normal toward the sky;
      // keep blade tilt so the direct sun still separates individual laminae.
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 railUp=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
        if(dot(normal,railUp)<0.) normal=-normal;
        normal=normalize(mix(normal,railUp,.57));`);
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*.10;
        #include <opaque_fragment>`);
    };
    return {close,far,material};
  }
  function railSward(r,group,kind,height,route,i,density,{close,far,material}){
    const nearRows=[],farRows=[];
    const snow=kind==='snow';
    const [green,tip]=({snow:['#99a99b','#c4d0c1'],maple:['#827c43','#c29b58'],
      orchard:['#688444','#b4b46d'],meadow:['#718e45','#c5b86f'],
      green:['#557d42','#a5b376'],palm:['#829347','#bdad67']})[kind]??['#79934c','#bdad67'];
    const baseTint=new r.Color(green),tipTint=new r.Color(tip);
    const add=(x,z,h,a,tint,spread=1,extra=false)=>{
      // Keep the short old meadow profile instead of tall bright spears.
      const tone=snow?baseTint.clone().lerp(tipTint,.22+.25*Math.sin(x*2.31+z*1.9)**2):new r.Color(tint);
      const y=railGround(x,z,height)-.022;
      const row=[x,y,z,h*(snow?.58:.69),a,tone,Math.max(1,Math.min(1.72,spread))];
      (Math.abs(x)<17&&!extra?nearRows:farRows).push(row);
    };
    function finish(){
      // Mid-distance roots cluster with terrain contours, not random isolated
      // bright spikes. The authored snow remains comparatively sparse.
      const rand=sg(90317+i*2357),count=Math.round((snow?1100:2600)*density);
      for(let j=0;j<count;j++){
        const x=(j%2?1:-1)*(18+rand()*30),z=rand()*132-66;
        if(x<0&&Math.abs(x-route(z,i))<2.1)continue;
        const patch=.5+.5*Math.sin(x*.37+z*.23+i)*Math.cos(z*.29-x*.12);
        const scale=(.19+.22*rand())*(.74+.30*patch);
        const tint=baseTint.clone().lerp(tipTint,patch*.48);
        add(x,z,scale,rand()*6.283,tint,1.48,true);
      }
      // At most two fixed batches per tile; share geometry and materials.
      for(const [g,rows] of [[close,nearRows],[far,farRows]]){
        if(!rows.length)continue;
        const mesh=new r.InstancedMesh(g,material,rows.length),pose=new r.Object3D();
        for(let j=0;j<rows.length;j++){
          const [x,y,z,h,a,tint,spread]=rows[j];
          pose.position.set(x,y,z);pose.rotation.y=a;
          pose.scale.set(h*spread*1.38,h,h*spread*1.38);pose.updateMatrix();
          mesh.setMatrixAt(j,pose.matrix);mesh.setColorAt(j,tint);
        }
        mesh.name='Lightbound rooted rail meadow';mesh.receiveShadow=true;
        mesh.computeBoundingSphere();group.add(mesh);
      }
    }
    return {add,finish};
  }
  function valleyRail(r,scene,density){
    const plants=valleyPlants(r,undefined,density),swardMaterial=railSwardMaterial(r);
    valleyRidges(r,scene,true);
    const ballast=new r.BoxGeometry(1,1,1),metal=new r.MeshStandardMaterial({color:'#9b8b75',metalness:.24,roughness:.45});
    const timber=new r.MeshStandardMaterial({color:'#5f4c3b'});
    // A parallel branch line follows a smooth periodic curve across tile joints.
    const route=(z,index)=>-11.8-2.7*Math.cos((z-index*Xi)*Math.PI*4/Xi/Iu.length);
    function branch(group,index){
      const ties=new r.InstancedMesh(ballast,timber,165), rails=new r.InstancedMesh(ballast,metal,110);
      const pose=new r.Object3D();

      const bed=new r.InstancedMesh(ballast,timber,55);
      function section(mesh,j,z,w,h,l,dx,y){
        const slope=(route(z+.2,index)-route(z-.2,index))/.4;
        pose.position.set(route(z,index)+dx,y,z);
        pose.rotation.y=Math.atan(slope);pose.scale.set(w,h,l*Math.hypot(1,slope));
        pose.updateMatrix();mesh.setMatrixAt(j,pose.matrix);
      }
      for(let j=0;j<165;j++)section(ties,j,j*.8-65.6,2.42,.11,.24,0,-1.076);
      for(let j=0;j<110;j++)section(rails,j,Math.floor(j/2)*2.4-64.8,.082,.13,2.41,j%2?.72:-.72,-.958);
      for(let j=0;j<55;j++)section(bed,j,j*2.4-64.8,2.94,.052,2.44,0,-1.12);
      group.add(ties,rails,bed);
    }
    const earth=soil(r,420);
    earth.repeat.set(59,36);
    const renewal={
      snow:'#d3edff',meadow:'#87c965',orchard:'#78ad5e',cherry:'#98bb70',
      peach:'#9cbc62',maple:'#ae884b'
    };
    const palette=({ground,kind})=>new r.Color(ground).lerp(new r.Color(renewal[kind]??'#80aa53'),.43);
    const shadedEarth=new r.MeshStandardMaterial({vertexColors:true,map:earth});
    shadedEarth.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 fieldUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldUV=uv;');
      s.fragmentShader='varying vec2 fieldUV;\n'+window.atlasValley.clouds+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=fieldUV*vec2(244.,132.);
        float edge=smoothstep(0.,8.,min(p.y,132.-p.y));
        float grain=valleyNoise(p*vec2(1.8,3.6));
        float dapple=valleyNoise(p*.23+grain*.14);
        diffuseColor.rgb*=mix(1.,.52+.67*dapple+.33*grain,edge);
      `);
    };
    const segments=Iu.map((season,i)=>{
      const {kind}=season;
      const group=new r.Group(),rand=sg(121+i*763);
      const sward=railSward(r,group,kind,height,route,i,density,swardMaterial);
      const grove=plants(group,i+517,sward.add);
      scene.add(group);branch(group,i);
      // Periodic height and shared endpoint colors keep adjacent car-lengths welded.
      function height(x,z){
        const t=(z-i*Xi)*Math.PI*2/(Xi*Iu.length);
        return -1.13+xn(x<0?18:10,52,Math.abs(x))*(1.6+1.9*Math.sin(11*t+x*.08)+1.1*Math.sin(23*t-x*.12)+.55*Math.cos(51*t+x*.17));
      }
      const g=new r.PlaneGeometry(244,Xi,80,48).rotateX(-Math.PI/2),p=g.attributes.position,colors=[];
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),z=p.getZ(j),y=height(x,z),next=Iu[Ru(i-Math.sign(z),Iu.length)];
        p.setY(j,y);

        const tint=palette(season).lerp(palette(next),.5*xn(36,66,Math.abs(z)));
        tint.lerp(new r.Color('#827456'),1-xn(2,6,Math.abs(x)));
        const periodic=(z-i*Xi)*2*Math.PI/(Xi*Iu.length);
        const light=.87+.18*Math.sin(x*.59+periodic*29)+.13*Math.cos(x*.24-periodic*63);
        tint.multiplyScalar(light);
        colors.push(tint.r,tint.g,tint.b);
      }
      g.setAttribute('color',new r.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      group.add(new r.Mesh(g,shadedEarth));
      const cover=new Float32Array(p.count);
      function shade(x,z,h){
        // Blend trunk contact and elongated crowns, fading out at shared edges.
        const cx=Math.round((x+122)/244*80),cz=Math.round((z+66)/132*48);
        for(let row=Math.max(1,cz-3);row<=Math.min(47,cz+3);row++){
          for(let col=Math.max(0,cx-4);col<=Math.min(80,cx+4);col++){
            const k=row*81+col;
            const u=(p.getX(k)-x)/h,v=(p.getZ(k)-z)/h;
            const shadow=Math.exp(-2.7*(u-.27)**2-10*(v-.07)**2);
            cover[k]=Math.max(cover[k],shadow*.65);
          }
        }
      }
      for(let j=0;j<145*density;j++){
        const side=j%2?1:-1,z=rand()*130-65,x=side*((side>0?9:16.7)+rand()**1.55*67);
        if(Math.abs(x)<28&&Math.cos(z*.076+i*2)>.06)continue;
        const snow=kind==='snow',bloom=['cherry','peach'].includes(kind);
        const tint=snow?'#afc2c5':kind==='maple'?'#d17731':bloom&&j%3?'#ffd1c5':
          ['meadow','orchard'].includes(kind)&&j%4?'#83b75a':'#90a84a';
        const heightTree=(3+rand()*6)*(kind==='orchard'?.65:1);
        shade(x,z,heightTree);
        grove.tree(x,height(x,z)-.11,z,heightTree,
          snow?(j%3?'fir':'bare'):kind,new r.Color(tint).multiplyScalar(.56+rand()*.66));
      }
      for(let j=0;j<105*density;j++){
        const x=(j%2?1:-1)*(46+rand()*29),z=rand()*132-66;
        if(Math.sin(z*.105+x*.02)<-.34)continue;
        grove.tree(x,height(x,z)-.23,z,3+rand()*5,kind==='snow'?'fir':'green','#647d57');
      }
      const painted=g.attributes.color;
      cover.forEach((s,k)=>painted.setXYZ(k,painted.getX(k)*(1-s),painted.getY(k)*(1-s*.88),painted.getZ(k)*(1-s*.6)));
      // Occasional thickets break the otherwise continuous strip of short turf.
      for(let j=0;j<23*density;j++){
        const z=rand()*120-60,x=(j%2?1:-1)*(6.8+rand()*1.4);
        if(Math.abs(route(z,i)-x)<2.8||Math.sin(z*.19+i)<-.2)continue;
        for(let k=0;k<4;k++){
          const xx=x+rand()-.5,zz=z+rand()*3;
          grove.tree(xx,height(xx,zz)-.24,zz,.84+rand()*.86,kind==='snow'?'bare':'green',
            ['peach','cherry'].includes(kind)?'#ffcabb':'#748343');
        }
      }
      for(let j=0;j<6600*density;j++){
        const x=(j%2?1:-1)*(4.8+rand()**1.22*22),z=rand()*Xi-Xi/2;
        if(x<0&&Math.abs(x-route(z,i))<1.8)continue;
        grove.tuft(x,height(x,z),z,.18+.63*rand(),kind==='snow'?'#c3d5e5':j%3?'#94a54e':'#caba67',(kind==='meadow'&&j%3===0)||(['cherry','peach'].includes(kind)&&j%11===0));
      }
      grove.finish();sward.finish();
      return group;
    });
    return {update(distance){
      const center=Math.floor(distance/Xi+.5);
      segments.forEach((group,i)=>{
        const half=Math.floor(segments.length/2),offset=Ru(i-center+half,segments.length)-half;
        group.visible=Math.abs(offset)<3;
        group.position.z=distance-(center+offset)*Xi;
      });
    }};
  }
  return {rail:valleyRail,field:valleyField,soil,terrain,path,branchGrowth,meadowHabitat,flowerSpike,grassTuftGeometry,grassDetailCohort,ridgeProfile,cragGeometry,crownClusterGeometry,railGround,railTuftGeometry};
};
// Apply exactly the same smooth rise to walkers, the terrain and path.
window.atlasValley.rise=(x,z)=>{
  const t=Math.max(0,1-((x-23)/20)**2-((z-33)/16)**2);
  return 4.2*t*t;
};
window.atlasValley.clouds=`
float valleyHash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float valleyNoise(vec2 st){
  vec2 i=floor(st),u=fract(st); u=u*u*(3.-2.*u);
  return mix(mix(valleyHash(i),valleyHash(i+vec2(1,0)),u.x),
    mix(valleyHash(i+vec2(0,1)),valleyHash(i+vec2(1,1)),u.x),u.y);
}
vec3 valleySky(vec3 ray,vec3 sun,vec3 base,float daylight){
  float y=max(0.,ray.y),a=max(0.,dot(ray,sun));
  vec2 p=ray.xz/(.09+y)*vec2(1.7,2.7);
  float n=0.,w=.52;
  for(int i=0;i<6;i++){n+=w*valleyNoise(p);p=mat2(1.62,1.23,-1.23,1.62)*p;w*=.51;}
  float cover=smoothstep(.5,.72,n)*smoothstep(.01,.16,y);
  vec3 cloud=mix(vec3(1.46,1.25,1.06),vec3(.46,.54,.69),smoothstep(.55,.76,n));
  float low=1.-smoothstep(.08,.49,sun.y);
  float gold=low*daylight*pow(a,4.);
  cloud=mix(cloud,vec3(1.7,.95,.54),gold*.62);
  vec3 sky=mix(base,cloud,cover*daylight);
  sky+=gold*vec3(1.,.43,.12)*(.44+.85*pow(a,28.))*(1.-.65*cover);
  sky+=vec3(1.,.53,.23)*daylight*(.38*pow(a,8.)+1.22*pow(a,158.)+11.*smoothstep(.99956,.99982,a));
  return sky;
}`;
// The Atlas camera uses YXZ Euler angles. Reflection in the horizontal water
// plane reverses pitch and the vertical image coordinate. Cache still views.
window.atlasValley.lake=function(scene,water,level,Target,density){
  const material=water.material,uniforms=material.uniforms;
  const economy=density<.65;
  const width=economy?256:window.feCinema?.enabled?1536:density>.9?768:448;
  const target=new Target(width,width);
  const inverseSize={x:1,y:1};
  // Draw submerged terrain and gravel through the last few centimetres.
  material.transparent=true;
  material.forceSinglePass=true;
  water.renderOrder=-1;
  uniforms.railCentre=scene.userData.valleyTrain={value:{x:0,y:0,z:0}};
  uniforms.bankImage={value:target.texture};
  uniforms.inverseSize={value:inverseSize};
  uniforms.bankVisible={value:0};
  material.fragmentShader=`
    uniform sampler2D bankImage;
    uniform vec3 railCentre;
    uniform vec2 inverseSize;
    uniform float bankVisible;
  `+material.fragmentShader.replace('if (reflectionStrength > 0.5) {',`
    if(bankVisible>.001){
      vec2 screen=gl_FragCoord.xy*inverseSize;
      vec2 uvBank=vec2(screen.x,1.-screen.y);
      float windward=dot(p,vec2(.9,2.17))-time*.66;
      float crosswind=dot(p,vec2(1.4,.46))+time*.79;
      float diagonal=dot(p,vec2(-1.8,1.05))-time*.52;
      float waveA=cos(windward+.51*sin(crosswind))*(1.-smoothstep(.8,2.8,fwidth(windward)));
      float waveB=cos(diagonal+.38*sin(windward))*(1.-smoothstep(.8,2.8,fwidth(diagonal)));
      float stripe=.58*waveA+.42*waveB;
      vec2 wake=vec2(.0025*waveB,.0034*waveA);
      vec2 warp=normal.xz*vec2(.083,.19)*(.82+.18*stripe)+wake;
      vec2 samplePoint=clamp(uvBank+warp,.001,.999);
      vec3 bank=texture2D(bankImage,samplePoint).rgb;
      bank+=.5*(texture2D(bankImage,samplePoint+vec2(.001,.002)).rgb+
                texture2D(bankImage,samplePoint-vec2(.001,.002)).rgb);
      sky=mix(sky,mix(bank*.5,vec3(.24,.37,.44),.09)+vec3(.013,.021,.025)*(.5+.5*stripe),bankVisible);
    }else if(reflectionStrength>.5){`)
    .replace('vec3 reflected = reflect(-eye, normal);',`
      vec2 crest=vec2(dot(p,vec2(5.8,12.2)),dot(p,vec2(-11.1,4.6)));
      vec2 filterWave=1.-smoothstep(vec2(.46),vec2(2.8),fwidth(crest));
      vec2 rippleSlope=cos(crest-time*vec2(4.2,3.7)+vec2(b,c))*filterWave;
      normal=normalize(normal+vec3(rippleSlope.x,0.,rippleSlope.y)*.009);
      // Short line source under the jets. Compute derivatives before the
      // local branch so footprints stay valid at the edge of the cove.
      vec2 pool=p-vec2(19.,-46.1);
      vec2 offset=pool-vec2(clamp(pool.x,-1.43,1.43),0.);
      float radiusPool=length(offset);
      float footprintPool=fwidth(radiusPool);
      float froth=0.;
      if(radiusPool<5.6){
        float eddy=.14*b+.10*c+.08*a;
        float rPool=radiusPool+eddy;
        vec2 phasePool=vec2(6.4,10.7)*rPool-vec2(7.92,10.24)*time;
        vec2 band=1.-smoothstep(vec2(.65),vec2(2.9),footprintPool*vec2(6.4,10.7));
        float swell=dot(cos(phasePool)*band,vec2(.066,.031));
        float envelope=smoothstep(.08,.55,radiusPool)*(1.-smoothstep(.72,5.6,radiusPool));
        normal.xz-=offset/max(radiusPool,.08)*swell*envelope;
        normal=normalize(normal);
        float crestPool=dot(sin(phasePool)*band,vec2(.58,.42));
        float flecks=smoothstep(.06,.78,crestPool+.33*b+.17*c);
        froth=(1.-smoothstep(.24,1.21,rPool))*(.68+.27*flecks)
          +.32*flecks*(1.-smoothstep(.72,2.85,rPool));
      }
      vec3 reflected=reflect(-eye,normal);`)
    .replace('vec3 color = mix(tint',`
      // Intersect the water reflection ray with the visible side of the five coaches.
      float side=sign(p.y-railCentre.z);
      float dz=railCentre.z+.89*side-p.y;
      float tRail=dz/(abs(reflected.z)>.001?reflected.z:.001);
      vec2 hit=vWorld.xy+reflected.xy*tRail-railCentre.xy;
      float localX=mod(hit.x+2.73,5.46)-2.73;
      float seam=abs(mod(localX+.34,.68)-.34);
      float aa=clamp(.48*length(fwidth(hit)),.028,.42);
      float mask=(1.-smoothstep(13.52,13.76,abs(hit.x)))*step(.01,tRail)
        *step(.01,reflected.y)*step(1.,railCentre.y)*smoothstep(1.6,3.,abs(dz));
      mask*=1.-smoothstep(.78-aa,.78+aa,abs(hit.y-1.08));
      float pane=(1.-smoothstep(.258-aa,.258+aa,seam))*(1.-smoothstep(.338-aa,.338+aa,abs(hit.y-1.2)));
      vec3 coach=mix(vec3(.033,.077,.091),vec3(.92,.67,.32),pane*(1.-smoothstep(2.27,2.39,abs(localX))));
      sky=mix(sky,coach,mask*.85);
      vec3 color = mix(tint`)
    .replace('0.23 + fresnel * 0.71','0.205 + fresnel * 0.76')
    .replace('vec4(mix(color, fogColor, fog), 1.0)', 'vec4(mix(color, fogColor, fog), waterAlpha)')
    .replace(/float beach = smoothstep[^]*?(?=float fog = 1.0 - exp\(-dist)/,`
      // Match _n in the lake basin, including the rise below the overlook.
      vec2 slope=(p-vec2(23.,33.))/vec2(20.,16.);
      float rise=max(0.,1.-dot(slope,slope));
      float bed=.18+.13*sin(p.x*.15+p.y*.035)+.15*sin(p.y*.13)+.1*sin(p.x*.33+p.y*.17)
        -1.68*(1.-smoothstep(.8,1.07,shore))+4.2*rise*rise;
      float depthHere=max(0.,vWorld.y-bed);
      float swash=depthHere+.024*a+.014*b;
      float waterAlpha=mix(.17+.39*fresnel,1.,smoothstep(-.015,.43,swash));
      float shallows=(1.-smoothstep(.0,.68,swash))*(1.-.78*fresnel);
      vec3 stones=mix(vec3(.16,.139,.097),vec3(.075,.22,.19),smoothstep(.0,.53,swash));
      color=mix(color,stones*(.89+.12*b+.09*a),shallows*.74);
      float lace=1.-smoothstep(.0,.066+fwidth(swash),abs(swash-.057));
      float broken=smoothstep(.23,.72,.5+.28*a+.22*b);
      color+=vec3(.077,.087,.075)*lace*broken;
      color=mix(color,vec3(.70,.9,.89),min(.96,froth));
    `)
    .replace('float fog = 1.0 - exp(-dist',`
      // Sun ray through the near face and crown of each railway arch.
      float travel=(p.y+18.64)/63.;
      float pier=abs(mod(p.x+22.*travel+7.,10.)-5.);
      float vault=length(vec2(pier,max(0.,travel*11.+vWorld.y-.32)*1.125));
      float cut=smoothstep(4.1,4.54,vault)*(1.-smoothstep(5.03,5.44,11.*travel+vWorld.y))
        *smoothstep(-.046,.008,travel);
      float deck=smoothstep(4.94,5.24,travel*11.+vWorld.y)*
        (1.-smoothstep(5.27,5.54,(travel-.044)*11.+vWorld.y));
      cut=max(cut,deck);
      // Train shadow follows the same daylight vector as the bridge.
      float railTravel=(p.y-railCentre.z)/63.;
      float trainShade=(1.-smoothstep(13.3,13.94,abs(p.x+22.*railTravel-railCentre.x)))
        *(1.-smoothstep(.77,1.12,abs(vWorld.y+railTravel*11.-railCentre.y-1.05)))*step(1.,railCentre.y);
      cut=max(cut,trainShade);
      float glint=pow(max(0.,dot(reflected,sunDirection)),920.);
      color+=vec3(1.,.795,.48)*glint*(.13+.67*abs(rippleSlope.y));
      color*=mix(vec3(1.),vec3(.52,.68,.76),cut*.87);
      float fog = 1.0 - exp(-dist`)
    .replace('0.023 * a + 0.012 * c','0.009 * a + 0.006 * c')
    .replace('0.013 * a + 0.017 * b','0.006 * a + 0.008 * b');
  let mirror,key;
  scene.userData.drawLake=(renderer,camera)=>{
    const {x,y,z}=camera.position;
    const {x:pitch,y:yaw,z:roll=0}=camera.rotation;
    // Cull only when the entire lake is behind the camera or outside its far
    // plane. Its maximum radius is 34*(1+.10+.055), with room for the bank.
    const depth=((x-23)*Math.sin(yaw)+(z+17)*Math.cos(yaw))*Math.cos(pitch)
      +(level-y)*Math.sin(pitch);
    if(y<=level||depth< -42||depth>camera.far+42){
      uniforms.bankVisible.value=0;
      return;
    }
    inverseSize.x=1/renderer.domElement.width;
    inverseSize.y=1/renderer.domElement.height;
    // Keep the same mirror while walking, panning and resting. Only its
    // resolution depends on the quality tier, never its visibility.
    const pose=[x,y,z,pitch,yaw,roll,camera.fov,camera.aspect,camera.zoom,camera.near,camera.far].join(',');
    if(key!==pose){
      if(!mirror)mirror=camera.clone();
      mirror.position.set(x,2*level-y,z);
      mirror.rotation.set(-pitch,yaw,roll ? -roll : 0,'YXZ');
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      // Leave close grass and the moving train out of the cached landscape.
      mirror.layers.disable(1);
      const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
      water.visible=false;renderer.shadowMap.autoUpdate=false;
      try{
        renderer.setRenderTarget(target);renderer.render(scene,mirror);
        key=pose;
      }finally{
        renderer.setRenderTarget(previous);renderer.shadowMap.autoUpdate=shadows;water.visible=true;
      }
    }
    uniforms.bankVisible.value=1;
  };
  material.addEventListener('dispose',()=>target.dispose());
};

// Trace the sun direction from carriage surfaces back to the window openings.
// The carriage stays stationary while the timetable rotates the sun.
window.atlasValley.carriage=function(r,scene,light){
  const direction={value:light.position};
  const surfaces=new Set();
  scene.traverse(object=>{
    const mat=object.material;
    if(!mat?.isMeshStandardMaterial||surfaces.has(mat)||mat.transparent)return;
    surfaces.add(mat);
    mat.onBeforeCompile=s=>{
      s.uniforms.trainSun=direction;
      s.vertexShader='varying vec3 carriagePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec4 railPoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          railPoint=instanceMatrix*railPoint;
        #endif
        carriagePos=(modelMatrix*railPoint).xyz;
        #include <project_vertex>`);
      s.fragmentShader='varying vec3 carriagePos; uniform vec3 trainSun;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 sun=normalize(trainSun);
        float wall=sign(sun.x)*1.59;
        vec3 hit=carriagePos+sun*((wall-carriagePos.x)*sign(sun.x)/max(.05,abs(sun.x)));
        float frame=abs(mod(hit.z,2.9)-1.45);
        float pane=(1.-smoothstep(1.15,1.36,frame))*smoothstep(.93,1.07,hit.y)*(1.-smoothstep(1.92,2.05,hit.y));
        float side=smoothstep(.2,.85,abs(sun.x))*(1.-smoothstep(16.9,17.5,abs(hit.z)));
        float light=max(dot(normal,mat3(viewMatrix)*sun),0.);
        float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
        outgoingLight+=side*pane*directionalLights[0].color*vec3(1.,.73,.43)*
          (.012+diffuseColor.rgb*(.19+1.1*light)+.115*rim);
        #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey=()=> 'valleyCarriage';
  });
};
