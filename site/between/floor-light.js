import * as T from './vendor/three.module.min.js';

export function floorObstacles(group, excluded) {
  const solids = [];
  group.updateWorldMatrix(true, true);
  // The root itself may be an initially hidden room.
  for (const child of group.children) child.traverseVisible(object => {
    if (object === excluded || !object.isMesh || object.isInstancedMesh ||
        object.material.transparent || object.material.isMeshBasicMaterial) return;
    const type = object.geometry.type;
    if (!['BoxGeometry', 'CylinderGeometry', 'ExtrudeGeometry'].includes(type)) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    const box = object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld);
    if (box.max.y >= .065 && box.min.y <= 1.1 && box.min.y >= -.25) solids.push(box);
  });
  return solids;
}

// Rectangles are rasterised in metres, before the permanent solids are batched.
// Each surface gets one linear texture. R = ambient visibility, G = lamp spill,
// B = roof openings, A = luminous panels. The last two are reflected in the floor.
export function floorField(bounds, solids, lamps, roof) {
  const [left, right, north, south] = bounds;
  const density = 24;
  const width = Math.ceil((right - left) * density);
  const height = Math.ceil((south - north) * density);
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data[i] = 255;

  function paint(x, z, w, d, margin, stamp) {
    const x0 = Math.max(0, Math.floor((x - left - w / 2 - margin) * density));
    const x1 = Math.min(width, Math.ceil((x - left + w / 2 + margin) * density));
    const y0 = Math.max(0, Math.floor((z - north - d / 2 - margin) * density));
    const y1 = Math.min(height, Math.ceil((z - north + d / 2 + margin) * density));
    for (let v = y0; v < y1; v++) {
      const dz = Math.max(0, Math.abs(north + (v + .5) / density - z) - d / 2);
      for (let u = x0; u < x1; u++) {
        const dx = Math.max(0, Math.abs(left + (u + .5) / density - x) - w / 2);
        stamp(4 * (u + v * width), dx * dx + dz * dz);
      }
    }
  }

  for (const { min, max } of solids) {
    const w = max.x - min.x, d = max.z - min.z;
    // Ignore floor inlays, hidden undersides and overhead objects. Lifted
    // furniture produces a softer, wider penumbra than a foot on the ground.
    const gap = Math.max(0, min.y);
    const spread = .13 + Math.min(.32, (max.y - min.y) * .091) + gap * .47;
    const weight = Math.min(.73, .37 + Math.sqrt(w * d) * .34) / (1 + gap * 2);
    paint((min.x + max.x) / 2, (min.z + max.z) / 2, w, d, spread * 2.5, (i, r2) => {
      // Max occlusion keeps overlapping trims and repeated uprights from
      // multiplying into black seams.
      const ao = weight * Math.exp(-Math.sqrt(r2) * 2 / spread);
      data[i] = Math.min(data[i], Math.round(255 * (1 - ao)));
    });
  }
  for (const [x, z, w, d, overhead = true] of lamps) {
    paint(x, z, w, d, 4.5, (i, r2) => {
      data[i + 1] = Math.min(255, data[i + 1] + Math.round(230 * Math.exp(-r2 * .37)));
      if (overhead) data[i + 3] = Math.max(data[i + 3], Math.round(255 * Math.exp(-r2 * 30)));
    });
  }
  if (roof) {
    const [x, z, w, d, bars] = roof;
    paint(x, z, w, d, 0, i => { data[i + 2] = 255; });
    for (const bar of bars) paint(...bar, 0, i => { data[i + 2] = 0; });
  }
  const texture = new T.DataTexture(data, width, height);
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function lightFloor(surface, bounds, field, sky, lampColor, lampHeight, roofHeight = lampHeight) {
  const [left, right, north, south] = bounds;
  const extent = new T.Vector4(left, north, 1 / (right - left), 1 / (south - north));
  const heights = new T.Vector2(lampHeight, roofHeight);
  const mat = surface.material;
  mat.customProgramCacheKey = () => 'fe-floor-light-1';
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      floorField: { value: field }, floorExtent: { value: extent },
      floorHeights: { value: heights }, floorSky: { value: sky }, floorLamp: { value: lampColor }
    });
    shader.fragmentShader = `
      uniform sampler2D floorField;
      uniform vec4 floorExtent;
      uniform vec2 floorHeights;
      uniform vec3 floorSky, floorLamp;
      // Reject rays outside this room; the clamped edge is not a light.
      vec4 ceiling(vec2 uv, float level) {
        vec2 edge = min(uv, 1. - uv);
        return textureLod(floorField, uv, level) * smoothstep(0., .039, min(edge.x, edge.y));
      }
    ` + shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      vec3 floorEye = inverseTransformDirection(normalize(vViewPosition), viewMatrix);
      vec3 floorNormal = inverseTransformDirection(normal, viewMatrix);
      vec3 floorPoint = cameraPosition - floorEye * length(vViewPosition);
      vec2 floorUV = (floorPoint.xz - floorExtent.xy) * floorExtent.zw;
      vec4 field = texture2D(floorField, floorUV);
      float facing = smoothstep(.7, .96, floorNormal.y);
      float visibility = mix(1., field.r, facing);
      reflectedLight.indirectDiffuse += diffuseColor.rgb * facing *
        (floorLamp * field.g * .46 + floorSky * ceiling(floorUV, 6.).b * .145);
      reflectedLight.indirectDiffuse *= visibility;
      reflectedLight.directDiffuse *= mix(1., visibility, .42);

      // Project the reflected ray onto the two actual mounting planes.
      // Broaden the highlights with distance using the field's mip chain.
      vec3 bounce = reflect(-floorEye, floorNormal);
      vec2 slope = bounce.xz / max(.05, bounce.y) * floorExtent.zw;
      float blur = 2.1 + 1.8 * (1. - clamp(bounce.y, 0., 1.));
      float panels = ceiling(floorUV + slope * floorHeights.x, blur).a;
      float glass = ceiling(floorUV + slope * floorHeights.y, blur + .48).b;
      float grazing = pow(1. - clamp(dot(floorNormal, floorEye), 0., 1.), 4.);
      reflectedLight.indirectSpecular += (floorLamp * panels * .37 + floorSky * glass * .106)
        * visibility * facing * (.55 + 2.4 * grazing) * smoothstep(.05, .23, bounce.y);
    `);
  };
}

// One depth-tested batch per lighting group. A lamp behind a pier cannot
// illuminate the front of it. Sizes are in metres at the fixture, not pixels.
export function lampHalos(parent, positions, tint) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions.flat(), 3));
  const material = new T.ShaderMaterial({
    uniforms: { viewportHeight: { value: 1 }, tint: { value: tint } },
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: `
      uniform float viewportHeight;
      varying float visibility;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(.72 * viewportHeight * projectionMatrix[1][1] / max(-eye.z,.2), 1., 192.);
        visibility = smoothstep(.35,1.8,-eye.z) * (1. - smoothstep(20.,40.,-eye.z));
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying float visibility;
      void main() {
        vec2 q = 2. * gl_PointCoord - 1.;
        float r2 = dot(q,q);
        float bloom = .17 * exp(-4.8 * r2) + .32 * exp(-27. * r2);
        gl_FragColor = vec4(tint, bloom * visibility);
        #include <colorspace_fragment>
      }`
  });
  const lights = new T.Points(geometry, material);
  lights.onBeforeRender = renderer => { material.uniforms.viewportHeight.value = renderer.domElement.height; };
  parent.add(lights);
  return lights;
}
