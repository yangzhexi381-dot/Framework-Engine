/* Transparent Night street art: deterministic, shared 3D geometry. */
(function () {
  'use strict';
  function rng(seed) {
    let s=seed>>>0;
    return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
  }
  function treePlan(x,z,detail=1) {
    const random=rng(Math.round(x*1009+z*7907+4313));
    const branches=[{a:[x,0,z],b:[x+.14,3.35,z-.08],radius:.22}];
    const leaves=[];
    const count=Math.round(7+3*detail);
    for(let i=0;i<count;i++){
      const angle=i*2.39996+(random()-.5)*.55, reach=1.0+random()*1.45;
      const base=[x+.08,2.05+random()*1.15,z];
      const tip=[x+Math.cos(angle)*reach,3.5+random()*1.45,z+Math.sin(angle)*reach];
      branches.push({a:base,b:tip,radius:.075+random()*.035});
      for(let j=0;j<Math.round(22+22*detail);j++){
        const theta=random()*Math.PI*2, rad=Math.sqrt(random())*.92;
        leaves.push({p:[tip[0]+Math.cos(theta)*rad,tip[1]+(random()-.4)*1.1,tip[2]+Math.sin(theta)*rad],scale:.18+random()*.28,rotation:[random()*3,random()*6.28,random()*3],tone:random()});
      }
    }
    return {branches,leaves};
  }
  function create(THREE,group,quality) {
    const materials=new Map(),branches=[],leaves=[];
    const mat=(color,roughness=.86)=>{
      const key=color+':'+roughness;
      if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness}));
      return materials.get(key);
    };
    const trim=mat('#797975'),deep=mat('#343b40'),concrete=mat('#606363'),metal=mat('#79818a',.64);
    const slate=mat('#454b54'),paver=mat('#65676a'),joint=mat('#3a4147'),earth=mat('#383b31');
    const frame=mat('#4d565d'),glass=mat('#414b58',.34);
    const detail=Number.isFinite(quality?.vegetation)?quality.vegetation:.72;
    function facade(box,{side,front,z,width,depth,height,floors,index}){
      const outward=-side, edge=z+depth*.5-.62;
      // Recessed-looking entry with layered frame, canopy and riser.
      box(deep,front+outward*.09,1.04,edge,.16,2.04,1.04);
      box(frame,front+outward*.19,1.04,edge,.09,1.98,.86);
      box(glass,front+outward*.245,1.26,edge,.035,.91,.62);
      box(metal,front+outward*.27,.88,edge+.22,.035,.21,.035);
      box(concrete,front+outward*.35,2.17,edge,.83,.11,1.34);
      box(trim,front+outward*.24,.065,edge,.62,.13,1.25);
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
          box(glass,center,y,zz+sign*.045,.78,.94,.025);
          box(trim,center,y-.59,zz+sign*.10,1.13,.10,.26);
        }
      }
    }
    function tree(x,z){const plan=treePlan(x,z,detail);branches.push(...plan.branches);leaves.push(...plan.leaves);}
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
    function finish(){
      const up=new THREE.Vector3(0,1,0),obj=new THREE.Object3D();
      const barkGeo=new THREE.CylinderGeometry(.61,1,1,8);
      const wood=new THREE.InstancedMesh(barkGeo,mat('#514e43'),branches.length);
      for(let i=0;i<branches.length;i++){
        const {a,b,radius}=branches[i],start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
        obj.position.copy(start).add(end).multiplyScalar(.5);
        obj.quaternion.setFromUnitVectors(up,dir.clone().normalize());
        obj.scale.set(radius,dir.length(),radius);obj.updateMatrix();wood.setMatrixAt(i,obj.matrix);
      }
      wood.computeBoundingSphere();group.add(wood);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.45,.44,0,0,.53,.12,.45,.44,0,0,1,0],3));
      geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,3]);geo.computeVertexNormals();
      const foliage=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:.89}),leaves.length);
      const dark=new THREE.Color('#30483a'),light=new THREE.Color('#829263');
      for(let i=0;i<leaves.length;i++){
        const leaf=leaves[i];
        obj.position.set(...leaf.p);obj.rotation.set(...leaf.rotation);
        obj.scale.set(leaf.scale,leaf.scale*1.34,leaf.scale);obj.updateMatrix();
        foliage.setMatrixAt(i,obj.matrix);foliage.setColorAt(i,dark.clone().lerp(light,leaf.tone));
      }
      foliage.computeBoundingSphere();group.add(foliage);
    }
    return {facade,tree,street,finish};
  }
  window.atlasNightCity=Object.freeze({create,treePlan});
})();
