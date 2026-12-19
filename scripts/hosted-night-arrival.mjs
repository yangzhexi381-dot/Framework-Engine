// FE-only art direction for the East Quay transfer. Keep the WBS offline
// runner, route graph and saves untouched. Fail on upstream hook drift.
export function hostedNightArrival(source) {
  function hook(anchor, replace) {
    if (source.split(anchor).length !== 2) throw new Error('02:17 arrival hook changed: ' + anchor);
    source = source.replace(anchor, () => replace);
  }

  hook('P.glow(0,2.47,.52,9437153,5.2,.84,"always")', `P.glow(0,2.47,.52,9437153,5.2,.84,"always");
    // Existing shelter: lacquered transit metal, warm cover, cool way out.
    const railAmber = v(0xffca79,.8,"always");
    const quayTeal = v(0x7ccdd4,.62,"always");
    P.box(0,2.565,.64,5.5,.045,.064,railAmber);
    P.box(-2.42,1.48,-.577,.055,1.45,.047,railAmber);
    P.box(-2.14,.73,-.57,.46,.039,.05,railAmber);
    P.box(2.33,1.88,-.556,.72,.041,.046,quayTeal);
    P.glow(-2.15,2.34,.43,0xffbf73,4.35,.68,"always");
    P.glow(1.95,2.29,.51,0x9cdae1,3.4,.43,"always");
    de(P,-1.60,1.45,-.557,1.10,.57,pe("LIGHTBOUND","02:17 / RETURN PLATFORM","#263234","#ffdda1",{kind:"always",power:.83}));
    de(P,.21,1.09,-.555,1.14,.64,pe("EAST QUAY","CITY WALK / LIT SIDEWALK","#1e323c","#a4d8d9",{kind:"always",power:.7}));

    // At the end of the shelter, a blade sign reads from the sidewalk rather
    // than only from the road. Opposite faces distinguish the direction.
    const quayWayFace = pe("EAST QUAY","CITY WALK / KEEP TO THE LAMPS","#253837","#ffe0aa",{kind:"always",power:.78});
    const quayBackFace = pe("LIGHTBOUND","02:17 / RETURN PLATFORM","#30291f","#ffdc9f",{kind:"always",power:.86});
    const quayWay = new e.Mesh(new e.PlaneGeometry(1.18,.47),quayWayFace);
    quayWay.position.set(5.65,2.13,-25.94);
    quayWay.rotation.y=Math.PI;
    t.add(quayWay);
    const quayBack = new e.Mesh(new e.PlaneGeometry(1.18,.47),quayBackFace);
    quayBack.position.set(5.65,2.13,-25.90);
    t.add(quayBack);
    const quayBlade = new e.Mesh(new e.BoxGeometry(1.25,.53,.039),_);
    quayBlade.position.set(5.65,2.13,-25.92);
    t.add(quayBlade);
    // Reflective studs lie flush with the existing pavement. No new collider.
    for (let step=0; step<7; step++) {
      n(4.59,.047,-29.1+step*.56,.14,.012,.19,step<3?railAmber:quayTeal);
    }
    o(5.35,1.84,-25.91,0xffcb85,3.6,.59,"always")`);

  hook('if (wbsEmbedded) {\n  document.body.classList.add', `if (wbsEmbedded) {
  const fromLightbound = new URLSearchParams(window.parent.location.search).get('arrival') === 'lightbound';
  document.body.classList.add`);
  hook('  Rt();\n  $e(false);', `  Rt();
  if (fromLightbound) {
    // Begin just ahead of the shelter's waiting area, facing the already walkable quay.
    // Direct visitors retain the established street spawn and controls.
    i.position.set(4.97,1.72,-27.55);
    i.lookAt(4.34,1.97,-13.8);
    i.rotation.reorder('YXZ');
    pt=i.rotation.y; ae=i.rotation.x; ye=i.position.y;
    document.body.dataset.feArrival='lightbound-east-quay';
  }
  $e(false);`);
  // Shape wetness around the gutters and broken puddles rather than applying more glow.
  hook('float patchyWet=mix(.12,.57,pools)*wet;', `
      float gutters=(1.-smoothstep(.045,.46,abs(side-4.23)))*float(mainRoad);
      float canopyShelter=smoothstep(5.18,6.82,side)*float(!road&&!lane);
      float patchyWet=(mix(.075,.54,pools)+gutters*.14)*wet*(1.-canopyShelter*.59);`);
  hook('vec2 wave=vec2(wobble*(.002+rain*.007), (cracks-.22)*.014);',`
      vec2 wave=vec2(wobble*(.002+rain*.007), (cracks-.22)*.014);
      vec2 cell=floor(p*1.26);
      float phase=fract(tick*.67+noise(cell));
      // Jitter the impact centres and keep the ring inside its cell.
      vec2 jitter=vec2(noise(cell+12.7),noise(cell-5.3))-.5;
      vec2 local=fract(p*1.26)-.5-jitter*.28;
      float radius=length(local);
      float ring=radius-.34*phase;
      float resolved=1.-smoothstep(.013,.052,fwidth(radius));
      wave+=resolved*local*(.012*rain*pools)*sin(ring*98.)*exp(-abs(ring)*42.)*(1.-phase);
      patchyWet*=1.+.11*grazing*(.5-noise(p*23.));`);
  hook('mix(vec3(gray),r,1.28)', 'mix(vec3(gray),r,1.13)');
  // One inhabited noodle shop in the foreground, rather than repeating the same detail everywhere.
  const shop='function ge(P,C,B,S,U,q,te=50){';
  hook(shop,shop+`const noodle=S.name==="LUCKY NOODLE";
    const trim=noodle&&y(0x532f25), cloth=noodle&&y(0xd9b288), shade=noodle&&y(0x68453d);
    const paper=noodle&&v(0xd8ad78,.39,"always"), inside=noodle&&v(0xa26d54,.18,"always");`);
  const pane='P.box(tt,1.37,.037,ce-.12,2.5,.034,Z&&Pe!==Ve-1?se:Oe)';
  hook(pane, `(()=>{${pane};
    if(!noodle)return;
    const ww=ce-.15;
    // Deep surround, split short curtains, wood counter with a few bowls.
    P.box(tt,.83,.062,ww,.085,.08,trim);
    P.box(tt,1.22,.058,ww*.95,.63,.024,inside);
    P.box(tt,1.52,.083,ww*.97,.078,.13,shade);
    P.box(tt,2.50,.077,ww,.04,.049,trim);
    for(let z=0;z<8;z++){
      const bx=tt+(z/7-.5)*ww*.91;
      P.box(bx,2.306+.03*Math.cos(z*.9),.074,ww*.106,.38+.05*Math.sin(z),.025,z%3?cloth:shade);
    }
    for(const k of [-1,1]){
      P.box(tt+k*ww*.27,1.587,.103,.116,.057,.062,paper);
      P.box(tt+k*ww*.26,1.29,.062,.035,.39,.039,trim);
      P.box(tt+k*ww*.26,1.46,.085,.165,.041,.12,shade);
    }
  })()`);
  const market='function Ue(){let S=re(7,10.5,-d/2),U=R[2];';
  hook(market,market+`const shelves=y(0x566d6d,{roughness:.74}),labels=v(0x9fc3bb,.30,"always");`);
  const shopGlass='S.box(tt,1.44,.05,1.32,2.24,.028,fe)';
  hook(shopGlass, `(()=>{${shopGlass};
    // Keep real doors/fittings behind the glazing; shallow backlit shelf accents
    // are readable from the sidewalk without a second reflection buffer.
    if(Pe===1)return;
    S.box(tt,1.08,.067,1.12,1.05,.011,shelves);
    for(let j=0;j<3;j++){
      const sy=.72+j*.34;
      S.box(tt,sy,.074,1.15,.033,.038,labels);
      for(let k=0;k<6;k++){
        const sx=tt+(k-2.5)*.17;
        S.box(sx,sy+.10,.078,.085+.015*(k%2),.175+(k%3)*.016,.029,[Je,ke,ae,Ee][(k+j+Pe)%4]);
      }
    }
  })()`);
  return source;
}
