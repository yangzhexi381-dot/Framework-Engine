// The hosted build passes the Atlas height functions and its seasonal timetable.
window.atlasValley=function({sg,kn,xn,Mr,Ul,dg,_n,Iu,Ru,Xi}){
  function soil(r,steps){
    const rand=sg(8194);
    const map=kn(r,256,256,c=>{
      c.fillStyle='#dfdcce';c.fillRect(0,0,256,256);
      for(let i=0;i<14000;i++){
        c.fillStyle=rand()<.48?'rgba(60,46,36,.29)':'rgba(255,255,240,.47)';
        c.fillRect(rand()*256,rand()*256,.7+rand()*3,1+rand()*2);
      }
    });
    map.wrapS=map.wrapT=r.RepeatWrapping;
    map.repeat.set(1,steps/6);return map;
  }
  function valleyPlants(r,clock){
    const rand=sg(41363),tau=Math.PI*2;
    const card=new r.PlaneGeometry(1,1).translate(0,.5,0);
    const wood=new r.CylinderGeometry(.22,1,1,5).translate(0,.5,0);
    const bark=new r.MeshStandardMaterial({color:'#625044',roughness:1});
    function spray(type){
      const grass=type==='grass', needles=type==='fir';
      const size=grass?256:512;
      const map=kn(r,size,size,ctx=>{
        ctx.scale(size/512,size/512);
        ctx.lineCap='round';
        function stroke(x,y,u,v,width,tint){
          ctx.strokeStyle=tint;ctx.lineWidth=width;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
        }
        function twig(x,y,angle,length,depth){
          const u=x+Math.sin(angle)*length,v=y-Math.cos(angle)*length;
          stroke(x,y,u,v,1.8+depth*depth*.63,'#726659');
          if(depth){
            for(let i=-1;i<=1;i++){
              twig(u,v,angle*.8+i*(.45+rand()*.63)+rand()*.5-.25,length*(.55+rand()*.34),depth-1);
            }
          }else if(type!=='bare'){
            for(let j=0;j<38;j++){
              const a=rand()*tau,d=rand()*37;
              const l=38+rand()*41+(1-v/512)*19;
              ctx.fillStyle='hsl(60,9%,'+l+'%)';
              ctx.beginPath();ctx.ellipse(u+d*Math.cos(a),v+d*.7*Math.sin(a),3+rand()*5,1+rand()*2,a,0,tau);ctx.fill();
            }
          }
        }
        if(grass){
          for(let j=0;j<93;j++){
            const x=rand()*512,h=(.16+.82*rand())*(1-.46*Math.abs(x-256)/256);
            const d=(x-245)*.37+rand()*108-59;
            const g=ctx.createLinearGradient(0,512,0,512-h*512);
            g.addColorStop(0,'#414237');g.addColorStop(.53,rand()<.5?'#adad94':'#cdcfab');g.addColorStop(1,'#fff9d8');
            ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-4,512);
            ctx.quadraticCurveTo(x+d*.24,512-h*370,x+d,512-h*512);
            ctx.quadraticCurveTo(x+d*.28+9,512-h*340,x+5,512);ctx.fill();
            if(j%8===0)stroke(x+d,512-h*512,x+d*1.08,491-h*512,4,'#f6daa2');
          }
        }else if(needles){
          for(let i=0;i<32;i++){
            let y=451-i*13,w=(.44+rand()*.56)*y*.54;
            for(const side of [-1,1]){
              for(let j=0;j<95;j++){
                const t=rand(),x=256+side*t*w,v=y+t*55-22*t*t;
                stroke(x,v,x+side*rand()*26,v+rand()*24,3+rand()*4,'#687573');
                stroke(x,v,x+side*rand()*17,v-12*rand(),3,rand()<.34?'#fffcf2':'#adb9ba');
              }
            }
          }
        }else twig(256,512,0,128,5);
      });
      const m=new r.MeshStandardMaterial({map,alphaTest:grass?.31:.43,side:r.DoubleSide,roughness:1});
      // Diffuse skylight on both sides of fine foliage.
      m.onBeforeCompile=s=>{
        s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\n transformedNormal=normalMatrix*vec3(0.,1.,0.);');
        if(clock&&grass){
          s.uniforms.valleyTime=clock;
          s.vertexShader='uniform float valleyTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            vec2 root=instanceMatrix[3].xz;
            float wind=sin(root.x*.72+root.y*.36-valleyTime*1.7)+.38*sin(root.y*2.+valleyTime*2.);
            transformed.x+=.052*wind*uv.y*uv.y;
          `);
        }
        s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal *= faceDirection;');
      };
      m.customProgramCacheKey=()=>clock&&grass?"valleyWind":"valleyFoliage";
      return m;
    }
    const wildflowers=new r.MeshStandardMaterial({side:r.DoubleSide,alphaTest:.38,map:kn(r,256,256,ctx=>{
      for(let i=0;i<17;i++){
        const x=30+rand()*196,y=18+rand()*105;
        ctx.strokeStyle='#556744';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(128+(x-128)*.68,256);ctx.stroke();
        ctx.fillStyle=i%4?'#fffdfa':'#ffd551';
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*6,y+Math.sin(a)*6,6,3,a,0,tau);ctx.fill();
        }
        ctx.fillStyle='#f7b439';ctx.beginPath();ctx.arc(x,y,4,0,tau);ctx.fill();
      }
    })});
    const leaf=spray('leaf'),fir=spray('fir'),bare=spray('bare'),grass=spray('grass');
    return function grove(parent,seed){
      const random=sg(seed),rows=new Map(),dummy=new r.Object3D();
      function put(mat,x,y,z,w,h,angle,color,lean=0){
        dummy.position.set(x,y,z);dummy.rotation.set(0,angle,lean,'YXZ');
        dummy.scale.set(w,h,w);dummy.updateMatrix();
        if(!rows.has(mat))rows.set(mat,[]);
        rows.get(mat).push([dummy.matrix.clone(),new r.Color(color)]);
      }
      function tree(x,y,z,h,kind,tint){
        if(kind==='palm'){
          put(bark,x,y-.09,z,h*.028,h,0,0xffffff);
          for(let j=0;j<12;j++)put(leaf,x,y+h*.94,z,h*.24,h*.39,j*2.4,tint,1.18+random()*.75);
          return;
        }
        const pine=kind==='fir',angle=random()*tau;
        put(bark,x,y-.09,z,h*.024,h*.88,angle,0xffffff);
        if(pine){
          for(let j=0;j<3;j++)put(fir,x,y+h*.08,z,h*.48,h,angle+j*1.047,tint);
          return;
        }
        const spread=.52+random()*.52;
        for(let j=0;j<9;j++){
          const a=angle+j*2.4,s=j/9,b=h*(.21+s*.51+random()*.07),tilt=(1-s)*(.68+random()*.55);
          const len=h*(.19+.14*(1-s)),dx=Math.sin(tilt)*len;
          put(bark,x,y+b,z,h*.007,len,a,0xffffff,-tilt);
          const col=new r.Color(tint).multiplyScalar(.54+.52*s+random()*.38);
          const px=x+Math.cos(a)*dx*.78,pz=z-Math.sin(a)*dx*.78;
          put(kind==='bare'?bare:leaf,px,y+b+len*Math.cos(tilt)*.78,pz,
            h*spread*(.84-.37*s),h*(.44-.18*s),a+.25+random()*1.35,col,-.21+random()*.42);
        }
      }
      function tuft(x,y,z,h,tint,bloom=false){
        if(bloom){
          const color=Math.sin(x*.94+z*.32)+random()<.42?'#bf98ef':'#fffced';
          for(let j=0;j<2;j++)put(wildflowers,x,y,z,h*1.03,h*1.42,j*1.57+random()*.52,color);
        }
        const a=random()*tau,w=h*(1.3+random());
        for(let j=0;j<2;j++)put(grass,x,y-.081,z,w,h,a+j*1.57,tint);
      }
      function finish(){
        for(const [material,items] of rows){
          const mesh=new r.InstancedMesh(material===bark?wood:card,material,items.length);
          items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
          mesh.castShadow=material!==grass;mesh.receiveShadow=true;
          mesh.computeBoundingSphere();parent.add(mesh);
        }
      }
      return {tree,tuft,finish};
    };
  }

  function valleyRidges(r,parent,rail){
    // Closed mountain chains with eroded spurs and slope-dependent snow.
    for(let layer=0;layer<3;layer++){
      const n=384,levels=9,vertices=[],colors=[],indices=[];
      for(let i=0;i<=n;i++){
        const a=i*2*Math.PI/n,t=a+layer*1.61;
        const crest= .57+.18*Math.sin(t*5)+.12*Math.sin(t*13)+.075*Math.sin(t*31)+.04*Math.sin(t*87)+.03*Math.sin(t*141);
        for(let j=0;j<=levels;j++){
          const k=j/levels,wave=Math.sin(43*t+3*k)+.51*Math.cos(117*t-5*k);
          const radius=(rail?75:159)+layer*(rail?36:33)+k*22+wave*(1-k)*5;
          const h=-5+k*(8+crest*(rail?5:19)*(1+layer*.92))+wave*k*(1-k)*3;
          vertices.push(radius*Math.cos(a),h,radius*Math.sin(a));
          const col=new r.Color(['#586e64','#647889','#8290a3'][layer]);
          if(layer===2)col.lerp(new r.Color('#fff4eb'),xn(.66,.86,k+wave*.095+crest*.09));
          col.multiplyScalar(.76+.34*k+.12*wave);colors.push(col.r,col.g,col.b);
          const q=i*(levels+1)+j;
          if(i&&j)indices.push(q,q-1,q-levels-1,q-levels-1,q-1,q-levels-2);
        }
      }
      const g=new r.BufferGeometry();
      g.setAttribute('position',new r.Float32BufferAttribute(vertices,3));
      g.setAttribute('color',new r.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
      const m=new r.MeshStandardMaterial({vertexColors:true,side:r.DoubleSide,roughness:1});
      m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.36+.19*'+layer+'.0);')};
      m.customProgramCacheKey=()=> 'ridge'+layer;
      const mesh=new r.Mesh(g,m);mesh.position.z=rail?0:-34;parent.add(mesh);
    }
  }

  function terrain(material){
    material.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 fieldPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldPos=position;');
      s.fragmentShader='varying vec3 fieldPos;\n'+window.atlasValley.clouds+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 u=fieldPos.xz;
        float rough=valleyNoise(u*8.)+.6*valleyNoise(u*29.);
        float shade=valleyNoise(u*.23+rough*.15);
        diffuseColor.rgb*=.32+.39*rough+.64*shade;
      `);
    };
    return material;
  }
  function valleyField(r,parent,density,trees,clear,clock){
    const rand=sg(371),grove=valleyPlants(r,clock)(parent,732);
    valleyRidges(r,parent,false);
    trees.push([-4.6,27.9,7.6,'green'],[-5.9,23.1,6.5,'green']);
    for(const [x,z,h,kind] of trees){
      const tint=kind==='gold'?'#da923d':kind==='fir'?'#819590':kind==='bare'?'#cbbaa1':rand()<.48?'#92aa49':'#688a43';
      grove.tree(x,_n(x,z),z,h,kind,tint);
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
      const c=new r.Color('#42693f').lerp(new r.Color('#baba66'),patch*.89);
      const shade=.88+.22*Math.sin(.37*x-.25*z)+.27*Math.sin(.61*z+.09*x);
      c.multiplyScalar(shade);
      c.lerp(new r.Color('#d4dfdc'),xn(45,95,-z));
      grove.tuft(x,_n(x,z),z,.2+patch*.42,c,z> -50&&patch>.48&&rand()<.19);
    }
    grove.finish();
    // Soft ground contact stays visible when shadow maps are disabled.
    const shadow=kn(r,128,128,ctx=>{
      const g=ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,255,255,.69)');
      g.addColorStop(.58,'rgba(255,255,255,.4)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    });
    const pos=[],uv=[],idx=[];
    for(const [x,z,h] of trees){
      for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
        const u=i/8,v=j/8,px=x+h*(u-.36)*.91,pz=z+h*(v-.22)*1.46;
        const k=pos.length/3;
        pos.push(px,_n(px,pz)+.031,pz);uv.push(u,v);
        if(i&&j)idx.push(k,k-9,k-1,k-1,k-9,k-10);
      }
    }
    const geometry=new r.BufferGeometry();
    geometry.setAttribute('position',new r.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new r.Float32BufferAttribute(uv,2));geometry.setIndex(idx);
    parent.add(new r.Mesh(geometry,new r.MeshBasicMaterial({map:shadow,color:'#1d3032',side:r.DoubleSide,transparent:true,depthWrite:false})));
  }

  function valleyRail(r,scene,density){
    const plants=valleyPlants(r);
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
    earth.repeat.set(31,22);
    const palette=color=>new r.Color(color).lerp(new r.Color(color===Iu[0].ground?'#d3edff':'#80aa53'),.43);
    const segments=Iu.map(({kind,ground},i)=>{
      const group=new r.Group(),rand=sg(121+i*763),grove=plants(group,i+517);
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

        const tint=palette(ground).lerp(palette(next.ground),.5*xn(36,66,Math.abs(z)));
        tint.lerp(new r.Color('#827456'),1-xn(2,6,Math.abs(x)));
        const periodic=(z-i*Xi)*2*Math.PI/(Xi*Iu.length);
        const light=.87+.18*Math.sin(x*.59+periodic*29)+.13*Math.cos(x*.24-periodic*63);
        tint.multiplyScalar(light);
        colors.push(tint.r,tint.g,tint.b);
      }
      g.setAttribute('color',new r.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      group.add(new r.Mesh(g,new r.MeshStandardMaterial({vertexColors:true,map:earth})));
      for(let j=0;j<145*density;j++){
        const side=j%2?1:-1,z=rand()*130-65,x=side*((side>0?9:16.7)+rand()**1.55*67);
        if(Math.abs(x)<28&&Math.cos(z*.076+i*2)>.06)continue;
        const snow=kind==='snow',bloom=['cherry','peach'].includes(kind);
        const tint=snow?'#afc2c5':kind==='maple'?'#d17731':bloom&&j%3?'#ffd1c5':'#90a84a';
        grove.tree(x,height(x,z)-.11,z,(3+rand()*6)*(kind==='orchard'?.65:1),
          snow?(j%3?'fir':'bare'):kind,new r.Color(tint).multiplyScalar(.56+rand()*.66));
      }
      for(let j=0;j<105*density;j++){
        const x=(j%2?1:-1)*(46+rand()*29),z=rand()*132-66;
        if(Math.sin(z*.105+x*.02)<-.34)continue;
        grove.tree(x,height(x,z)-.23,z,3+rand()*5,kind==='snow'?'fir':'green','#647d57');
      }
      for(let j=0;j<5200*density;j++){
        const x=(j%2?1:-1)*(2.9+rand()**1.6*23),z=rand()*Xi-Xi/2;
        if(x<0&&Math.abs(x-route(z,i))<1.8)continue;
        grove.tuft(x,height(x,z),z,.18+.63*rand(),kind==='snow'?'#c3d5e5':j%3?'#94a54e':'#caba67',kind==='meadow'&&j%3===0);
      }
      grove.finish();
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
  return {rail:valleyRail,field:valleyField,soil,terrain};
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
  float cover=smoothstep(.49,.68,n)*smoothstep(.01,.16,y);
  vec3 cloud=mix(vec3(1.46,1.25,1.06),vec3(.46,.54,.69),smoothstep(.55,.76,n));
  vec3 sky=mix(base,cloud,cover*daylight);
  sky+=vec3(1.,.53,.23)*daylight*(.38*pow(a,8.)+1.22*pow(a,158.)+11.*smoothstep(.99956,.99982,a));
  return sky;
}`;
