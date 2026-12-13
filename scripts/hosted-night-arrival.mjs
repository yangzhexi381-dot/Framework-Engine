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
  return source;
}
