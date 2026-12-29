# Infinite Floors — restrained material refinement
The observed film view has a heavily mottled stone reflection and a dark ceiling
despite the daylight from the arched windows. Preserve the existing pale
green/ivory/bronze authored colours, room and stair layout, exhibits, light
positions, portals, input, physics and reduced-motion policy.

- Retain the original stone colour map (with its existing room palette and
  contact shading); do not use it as a height field. The separate 1024 × 1536
  linear data map stores subtle aggregate height in R and relative roughness
  in G. Matte joints are recessed and rougher than the stone faces.
- The existing planar reflection uses the actual material roughness for its
  mip level, with less normal-induced UV displacement. Do not add a reflection
  pass, alter the reflection budget or change the stair transition fade.
- Soft, neutral diffuse bounce on downward faces follows the existing window
  direction; reduce high-frequency wall noise. No new lamps, portals,
  colours, meshes, geometry, room layout, or animated objects.
- The single texture is shared across recycled storeys (approximately 8 MiB
  including mipmaps if stored RGBA8). No new per-frame texture update.

The dedicated CI captures matched reduced-motion desktop/high and portrait/
medium renders of the hall, slab and soffit, verifies real draw/triangle
counts and stair entry/exit. It uses Chromium software WebGL, not handset
or hardware FPS. Commercial AAA quality remains an aspiration.
