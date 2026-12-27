// World-space ground cover for the valley and coastal path. A plant is one
// indexed silhouette per species, instanced at different scales and bearings.
// All shoots share a root below the soil, with no camera-facing geometry.
(()=>{
  'use strict';
  function shape(T,draw){
    const points=[],tones=[],faces=[];
    const vertex=(p,tone)=>{
      points.push(...p);tones.push(...tone);return points.length/3-1;
    };
    draw(vertex,(...indices)=>faces.push(...indices));
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    geometry.setIndex(faces);geometry.computeVertexNormals();
    return geometry;
  }
  const radial=(yaw,radius,y,side=0)=>[
    radius*Math.cos(yaw)-side*Math.sin(yaw),y,radius*Math.sin(yaw)+side*Math.cos(yaw)
  ];
  const shade=t=>[t,t*.995,t*(.74+.16*t)];
  // The root is shared in space, but not normals. The two sides of the
  // midrib catch the light independently on the spreading broadleaf variety.
  function leaves(T,wide=false){
    return shape(T,(point,face)=>{
      const count=wide?5:4;
      for(let j=0;j<count;j++){
        const a=j*2.39996,reach=wide?.39+j*.076:.17+.135*j;
        const h=wide?.78-.075*j:1.1-.14*j,half=wide?.113:.039+.006*j;
        const root=point([0,-.08,0],shade(.24));
        const left=point(radial(a,reach*.35,h*.64,-half),shade(.72));
        const right=point(radial(a,reach*.35,h*.58,half),shade(.52));
        const end=point(radial(a+.145,reach,h),shade(1.09));
        if(wide){
          const rib=point(radial(a,reach*.39,h*.78),shade(.88));
          face(root,rib,left,root,right,rib,left,rib,end,rib,right,end);
        }else face(root,right,left,left,right,end);
      }
    });
  }
  // Seed pairs terminate at actual nodes of the curved culm. Sharing these
  // vertices also keeps the ear intact when the wind displaces its tip.
  function ears(T){
    return shape(T,(point,face)=>{
      for(let j=0;j<2;j++){
        const a=j*2.4,h=1.04+j*.29;
        const p=(t,w=0)=>radial(a,t*t*.34,t*h,w);
        let l=point(p(-.08,-.015),shade(.46)),r=point(p(-.08,.015),shade(.46));
        for(const t of [.48,.70,.80,.90,1]){
          const u=point(p(t,-.009),shade(.86)),v=point(p(t,.009),shade(.86));
          face(l,r,u,u,r,v);
          if(t>.70){
            const s=.050-(t-.8)*.087;
            // Traverse each shared edge opposite its stem triangle so the
            // seed and culm normals reinforce one another at the joint.
            face(l,u,point(p(t+.027,-s),[1.16,1,.58]),r,point(p(t+.044,s),[1.06,.94,.52]),v);
          }
          l=u;r=v;
        }
      }
    });
  }
  function flowers(T){
    return shape(T,(point,face)=>{
      for(let j=0;j<2;j++){
        const a=j*2.4,h=j?1.27:1.02;
        const stem=[.18,.39,.083],p=radial(a,.21,h);
        const base=point([0,-.08,0],stem);
        const mid=point(radial(a,.05,h*.52),stem),side=point(radial(a,.05,h*.52,.024),stem);
        const neck=point([p[0],h+.009,p[2]],[1.32,.59,.06]);
        face(base,mid,side,side,mid,neck);
        const wing=point(radial(a,.21,h*.72,.13),[.31,.49,.12]);
        face(mid,wing,point(radial(a,.13,h*.57,.16),stem));
        const disk=neck;
        const petal=(theta,rise,reach,tone)=>{
          const [x,y,z]=radial(theta,reach,h+rise+.31*reach*Math.cos(theta));
          return point([p[0]+x,y,p[2]+z],tone);
        };
        const buds=Array.from({length:5},(_,i)=>petal(i*1.256637,0,.031,[1.12,.62,.16]));
        for(let i=0;i<5;i++){
          const dir=(i+.5)*1.256637,l=buds[i],r=buds[(i+1)%5];
          const white=[1.18,1.14,1.07];
          const left=petal(dir-.27,.045,.096,white),right=petal(dir+.27,.057,.093,white);
          face(disk,r,l,l,r,left,left,r,right);
        }
      }
    });
  }
  window.feUnderstory=Object.freeze({leaves,ears,flowers});
})();
