# ENDLESS — material depth pass

Scope: the stage, backstage, rainy alley, debate hall, starry bar and two roads
share one material factory. No changes to layout, lighting placements, texts,
camera, navigation, collisions, objects, control logic or sound. This is a
scene-specific pass, independent of shared renderer PR #86.

## Approach

- Replace the common painted noise used for six material classes with periodic,
  material-specific fields. Neutral base colour lets authored per-instance
  scene colours remain the palette. Long warped timber fibres, staggered brick
  joints, stone blocks, glazed tile seams, plaster pores, textile weave and deeper theatre curtain folds are
  distinct. No highlights/shadows baked as a fake light source.
- Generate a separate linear data map from the same microstructure: red stores
  height for bump sampling, green stores roughness. Mortar has lower height and
  higher roughness than the faces; smooth tile remains materially distinct from
  stone. Velvet preserves the existing sheen. The standalone wet-street
  reflection's noise texture is deliberately unchanged.
- Reuse one colour/data pair per material across the continuous world. Mobile
  uses 256-square textures and no bump sample; high uses 512, opt-in UHD 1024.
  Mesh counts and lighting are unchanged. This is a bounded PBR-oriented
  approximation, not scanned assets or a claim of commercial AAA quality.

References: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html)
and [Filament PBR material model](https://google.github.io/filament/main/filament.html).
The visual acceptance job uses the same camera and viewport for the base and
candidate, plus a separate mobile-touch entrance and movement check.
Frame timing is a short software-render browser sample, not hardware FPS.

The preview server now applies the same cinema transformation as the static build, including the legacy routes and translated train entry. Byte equality is tested for all six entry pages.

The pre-existing layout tests exercise the complete connected route. The new
field tests assert periodicity, material-specific variation and the joint-height/
roughness relationship.
