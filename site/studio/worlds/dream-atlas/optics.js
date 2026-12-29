// Runs inside the bundled Three renderer. Keep its single scene and depth
// target so the film and camera paths see exactly the same linear light.
(() => {
  'use strict';

  function resize(T, renderer, target, size, quality, uhd) {
    const gl = renderer.getContext();
    const pixels = size.x * size.y;
    const desktop = quality !== 'low' && (navigator.deviceMemory || 8) > 4;
    const hdr = (uhd || (desktop && pixels <= 6000000)) &&
      gl.getExtension('EXT_color_buffer_float');
    const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
    let samples = 0;
    // The canvas MSAA setting does not apply to offscreen attachments.
    // A 4x half-float + depth buffer costs another 48 bytes per pixel.
    if (desktop && quality === 'high' && pixels <= 4200000) {
      const counts = format =>
        gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) || [];
      const color = counts(hdr ? gl.RGBA16F : gl.RGBA8);
      const depth = counts(gl.DEPTH_COMPONENT24);
      // Keep the same upper multisample attachment budget as 1080p x4.
      // QHD and GPUs with only 2x resolve still get true geometric AA.
      for (const n of [4, 2]) {
        if (pixels*n <= 8400000 && color.includes(n) && depth.includes(n)) {
          samples = n;
          break;
        }
      }
    }
    // setSize disposes the old framebuffer only when its dimensions change.
    // Changing quality in place must also replace the GPU attachments.
    if (size.x === target.width && size.y === target.height &&
        (target.texture.type !== type || target.samples !== samples)) target.dispose();
    target.setSize(size.x, size.y);
    target.texture.type = type;
    target.samples = samples;
  }

  // Only evaluated at nonzero aperture. A disk with depth rejection avoids
  // eight displaced copies of bright signs and bleed across in-focus edges.
  const lens = `
    vec2 stepUV=texel*radius*clamp(1./(1080.*texel.y),.8,2.);
    vec2 axis=vec2(1.,0.);
    vec4 sum=c;
    float total=1.;
    for(int i=0;i<16;i++){
      axis=mat2(-.737369,.675490,-.675490,-.737369)*axis;
      vec2 uv=point+axis*stepUV*sqrt((float(i)+.5)/16.);
      float zTap=texture2D(depth,uv).x;
      float distanceTap=.075*farPlane/(farPlane-zTap*(farPlane-.075));
      float error=abs(d-distanceTap)/max(.1,min(d,distanceTap));
      float weight=1.-smoothstep(.035,.25,error);
      sum+=texture2D(image,uv)*weight;
      total+=weight;
    }
    c=sum/total;
  `;
  window.feAtlasOptics = Object.freeze({ resize, lens });
})();
