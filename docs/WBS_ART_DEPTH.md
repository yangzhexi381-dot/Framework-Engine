# Dream Atlas / art depth pass 02

Hosted-only extension of the original Atlas and materials pass 01.
The offline bundle, world IDs, route order, station clock, controller,
save keys and existing collision definitions are unchanged.

- Lightbound: muted upholstery overlays, brass rack ribs and seat fittings,
  timber edge trim; existing seasonal window scenery and dawn remain active.
- Four Seasons Fields: seeded clumps of grass and flowers follow the actual
  terrain height and avoid path and lake; cold-season palette follows the
  existing northward terrain transition. A low distant ridge sits beyond
  the walk/fly bounds.
- Transparent Night: repeated building fronts gain shallow cornice, sill and
  vertical edge detail; the existing window/streetlight progression and
  shadow interaction are untouched. Lower fog density preserves depth.
- After the Bell: desk trim, a few small paper objects, wall rail and
  wall-mounted panels; existing exam papers and interactions remain intact.
- The Last Day: lower, warmer directional sunlight and a warmer distant
  atmosphere, preserving route geometry and seeded layout.

All geometry is original procedural 3D. No downloaded photos or new light
sources or reflection passes. New instanced geometry is owned by the scene.
Night facade pieces use shared materials and the existing box batching.

Use `&art=depth` to revisit this art pass from the current hosted build.
Use `&art=first` for the material-pass baseline and
`&materials=classic` for the original baseline; neither changes saves.
The browser comparison takes two fixed-camera views each of train, fields,
night, school and city, records draw calls/triangles, and verifies additional
rendered geometry with bounded draw-call growth. It uploads screenshots
as a CI artifact. Existing world round-trip and touch tests remain.

This is an incremental depth pass, not a finished photorealistic remake.
True-device performance, final aesthetic approval, and the independent
Summer / 02:17 worlds are outside this pass. Infinite Floors keeps the
previous material upgrade. No claim of live deployment until Pages passes.
