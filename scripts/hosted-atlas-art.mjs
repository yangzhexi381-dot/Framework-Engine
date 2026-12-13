// Dream Atlas second art pass: hosted only, non-interactive geometry, original save and route contracts.
const runtime = "\nfunction feDreamArt(){return !feAtlasClassic() && new URLSearchParams(location.search).get(\"art\")!==\"first\"}\nfunction feDreamInstances(r,parent,geometry,rows,base){\n  if(!rows.length){geometry.dispose();return}\n  const material=new r.MeshStandardMaterial({color:base,roughness:.88});\n  const mesh=new r.InstancedMesh(geometry,material,rows.length), dummy=new r.Object3D();\n  rows.forEach(([x,y,z,w,h,d,ry=0,rz=0,color],i)=>{\n    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz);dummy.updateMatrix();\n    mesh.setMatrixAt(i,dummy.matrix);if(color!==undefined)mesh.setColorAt(i,new r.Color(color));\n  });\n  mesh.computeBoundingSphere();parent.add(mesh);\n  return mesh;\n}\nfunction feDreamMeadow(r,parent,density){\n  if(!feDreamArt())return;\n  const random=yr(221907), grass=[], flowers=[], hills=[];\n  for(let j=0;j<Math.round(90*density);j++){\n    const z=38-random()*142,side=j%2?1:-1;\n    const x=Ul(z)+side*(dg(z)+1.1+random()*4.3);\n    if(Mr(x,z).radius<1.12 || (z>39&&Math.abs(x)<4))continue;\n    for(let k=0;k<7;k++){\n      const xx=x+(random()-.5)*1.1,zz=z+(random()-.5)*1.2;\n      if(Mr(xx,zz).radius<1.09||Math.abs(xx-Ul(zz))<dg(zz)+.35)continue;\n      const height=.12+random()*.36;\n      const autumn=xn(15,70,-zz);\n      const tint=new r.Color(\"#718b51\").lerp(new r.Color(\"#b4a47a\"),autumn).lerp(new r.Color(\"#d4ded0\"),xn(65,105,-zz)*.65);\n      grass.push([xx,_n(xx,zz)+height*.43,zz,.025+random()*.035,height,.035,random()*6,.13+random()*.24,tint]);\n      if(k%4===0&&z> -57)flowers.push([xx,_n(xx,zz)+height*.85,zz,.065,.045,.065,0,0,j%3===0?\"#e8cf89\":\"#f1eee0\"]);\n    }\n  }\n  feDreamInstances(r,parent,new r.ConeGeometry(1,1,3),grass,0xffffff);\n  feDreamInstances(r,parent,new r.IcosahedronGeometry(1,0),flowers,0xffffff);\n  for(let j=0;j<15;j++){\n    const x=-138+j*19,z=-162-random()*19;\n    hills.push([x,-6,z,28+random()*23,9+random()*12,18+random()*15,0,0,j%2?\"#a2b5ac\":\"#b5c0b5\"]);\n  }\n  feDreamInstances(r,parent,new r.SphereGeometry(1,12,7),hills,0xffffff);\n}\nfunction feDreamRail(r,parent){\n  if(!feDreamArt())return;\n  const brass=[], cloth=[], wood=[];\n  for(const side of [-1,1])for(let j=0;j<12;j++){\n    if(side===1&&(j===4||j===8))continue;\n    const z=-15.95+j*2.9;\n    // Inset luggage-rack ribs and seat piping remain within the existing furniture envelope.\n    brass.push([side*1.18,2.22,z,.48,.035,.045,0,0,\"#9c8461\"]);\n    brass.push([side*.56,.62,z+.38,.025,.28,.035,0,0,\"#bfa67b\"]);\n    cloth.push([side*1.04,.615,z,.84,.035,.58,0,0,j%3===0?\"#75695a\":\"#536d68\"]);\n    wood.push([side*1.52,.9,z,.045,.055,1.38,0,0,\"#a07a50\"]);\n  }\n  feDreamInstances(r,parent,new r.BoxGeometry(),brass,0xffffff);\n  feDreamInstances(r,parent,new r.BoxGeometry(),cloth,0xffffff);\n  feDreamInstances(r,parent,new r.BoxGeometry(),wood,0xffffff);\n}\nfunction feDreamSchool(r,parent){\n  if(!feDreamArt())return;\n  const frames=[],paper=[],metal=[];\n  // Wall-mounted panels and desk edge trim, no new floor obstruction or exam replacement.\n  for(let j=0;j<5;j++)for(const x of [-4,-2,0,2,4]){\n    const z=-3.34+j*1.5;\n    frames.push([x,.745,z+.353,1.24,.035,.022,0,0,\"#806449\"]);\n    if((j+x)%3===0)paper.push([x+.42,.838,z-.18,.14,.009,.17,0,0,\"#c9bba0\"]);\n  }\n  for(let j=0;j<4;j++){\n    const z=-4.8+j*3.15;\n    frames.push([6.005,.58,z,.055,.12,2.9,0,0,\"#9a8d72\"]);\n    metal.push([6.005,2.75,z,.05,.46,.35,0,0,\"#a7a69a\"]);\n  }\n  feDreamInstances(r,parent,new r.BoxGeometry(),frames,0xffffff);\n  feDreamInstances(r,parent,new r.BoxGeometry(),paper,0xffffff);\n  feDreamInstances(r,parent,new r.BoxGeometry(),metal,0xffffff);\n}\n";
const hooks = [
  ["let N=new r.CylinderGeometry(.12,.27,1,7),V=new r.IcosahedronGeometry(1,1);", "let N=new r.CylinderGeometry(.12,.27,1,7),V=new r.IcosahedronGeometry(1,1);const feNightTrim=feDreamArt()?o('#829b9a'):null,feNightSill=feDreamArt()?o('#53676c'):null;"],
  [
    "let ve=og(r,e,t),de=lg(r,e,s,a)",
    "feDreamRail(r,e);let ve=og(r,e,t),de=lg(r,e,s,a)"
  ],
  [
    "T();function N(X,S,Q)",
    "T();feDreamMeadow(r,o,i);function N(X,S,Q)"
  ],
  [
    "let ze=he-R*(ce/2+.02);for(let Me=0;Me<fe;Me++)",
    "let ze=he-R*(ce/2+.02);if(feDreamArt()){const trim=feNightTrim,sill=feNightSill;for(let floor=0;floor<fe;floor++){i(trim,ze-R*.14,2.29*floor+.38,ne,.18,.055,Ae-.38);i(sill,ze-R*.12,2.29*floor+2.02,ne,.11,.08,Ae-.45)}for(const edge of [-1,1])i(sill,ze-R*.15,Ee*.5,ne+edge*(Ae*.5-.24),.12,Ee,.11)}for(let Me=0;Me<fe;Me++)"
  ],
  [
    "e.fog=new r.FogExp2(\"#182740\",.014)",
    "e.fog=new r.FogExp2(feDreamArt()?\"#263e51\":\"#182740\",feDreamArt()?.009:.014)"
  ],
  [
    "return o(),{spawn:{x:.95",
    "return feDreamSchool(r,t),o(),{spawn:{x:.95"
  ],
  [
    "h.position.set(-34,38,18),c.add(l,h)",
    "h.position.set(-34,38,18),c.add(l,h);if(feDreamArt()){h.position.set(-46,21,24);h.color.set('#ffe0a3');e.fog.color.set('#dfd4b7');e.background.set('#e0dfce')}"
  ]
];
export function hostedAtlasArt(source){
 let html=source;
 for(const [anchor,replacement] of [['function zt(r,e,t,n=1,i=!1)',runtime+'function zt(r,e,t,n=1,i=!1)'],...hooks]){
  if(html.split(anchor).length!==2)throw new Error('Atlas art hook changed: '+anchor);
  html=html.replace(anchor,()=>replacement);
 }
 return html;
}
