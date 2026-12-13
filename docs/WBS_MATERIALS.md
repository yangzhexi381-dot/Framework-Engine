# Dream Atlas / materials pass 01

This is a hosted material pass, rather than a new world or package of
photographic backgrounds. Existing geometry, world IDs, route order, timing,
controller and saves are untouched. The original offline single-file source
is untouched and remains the upstream input.

- Lightbound: palette-matched matte wood with board seams and subtle grain;
  existing terrain strip colors turn from cooler and drier to more verdant;
  the existing skylight gains a small, distance-driven dawn offset (visual
  only; does not write to the service clock).
- Infinite Floors: cool limewash and blue-green terrazzo, applied to the
  existing surfaces. No new reflective render pass.
- Four Seasons Fields: pale fine-grained texture over the existing landscape
  vertex colors. Transparent Night: granular asphalt and cooler concrete.
- The Last Day: weathered warm plaster and damp road grain on the original
  bike route, preserving its seeded street layout.
- After the Bell: older plaster and grained wood in the existing classroom.

All added texture pixels are deterministic Canvas drawings. They are
generated on demand at 256 × 256, not downloaded. Compare the same route
with and without `&materials=classic` in the Atlas URL; this query switch does
not affect player storage. The independent summer and 02:17 experiences
remain on their own material pipelines and were not recolored here.
