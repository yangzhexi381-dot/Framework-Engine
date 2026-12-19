# Environment art continuation · December 2026

Baseline: FE main `ff9546348980f4c6226e7020970cd0dcd900c11c` (global UHD, PR #76). This change does not create or move a world, add a control, change a collider, alter a spawn or link, or replace any scene's exposure or art direction.

## Renderer and scene inventory

| Runtime | Live scene coverage | Scope in this pass |
|---|---|---|
| The Between | Threshold and its upper landing, Central Station, Station West, Institute, Narrative Archive, conditional Platform Zero | Central Station pier masonry, Institute mineral slab and Archive warm board flooring; remaining rooms and anomaly keep existing #76 |
| Valley Platform gateway | Concourse, red wayfinding strip, landscape, semi-transparent dream entrances and train boarding | Paving joint relief and low-frequency wear without moving edges, tracks or entrances |
| Dream Atlas | Departure, Lightbound, Four Seasons, One Last Day, Transparent Night, Recursive Worlds, After the Bell | Kept #76 material / UHD behavior; no new visual claim |
| Studio | Last Summer and 2:17 AM standalone/embedded and arrivals | No changes to those scenes or their control handoff |
| Passages | Coastal Boardwalk and Rainy Footbridge, both directions | Two visual passes: ground-rooted plant clusters and shoreline scale; bridge supports, anchored riverbanks, inhabited-looking window rhythm and slow cloud drift |
| Story Framework | ENDLESS spatial sequence; Archive route to the existing interactive fiction | Kept current publication; not visually regraded |
| Chemistry Framework | Linked separate project, including Chemical Universe spaces and H₂⁺ corridor | No cross-repository write; no changes to scientific visual encodings |

The Unwritten Worlds events belong to existing hosts (station, fields, train and Archive), rather than to a new renderer. Test where those events happen. Do not count UI-only Archive/Studio/Literature screens as distinct 3D renderers.

## A/B validation

Take the same scene, initial pose, viewport and rendering tier before/after. Use the sunny coast exit, the bridge facing 2:17, the platform opening view (watch the red strip and tile joints), the station west gate (piers at the edge of frame), and the Institute and Archive from their matched entry views (matte mineral floor versus warm timber boards). Also turn to inspect both banks: every diagonal should meet a bridge frame, not stick into empty sky, and buildings should meet land rather than float. Re-test boarding and both bridge destinations with genuine touch events. Check that reduced motion holds the clouds still.

Quick comparable local Chromium/SwiftShader sample, default tier, 16 idle frame intervals after a short warm-up (not phone FPS, not a performance promise). Same scene buffers before & after: desktop 1000×600; phone emulation 702×1519 (390×844 viewport / DPR 3). Coastal median frame interval 83.3 → 83.2 ms desktop and 183.3 → 166.7 ms phone emulation; river 83.3 → 66.6 ms desktop and 183.4 → 166.6 ms phone emulation. These short software samples show no measured slowdown, not a reliable speedup. UHD platform capability and fallback remain owned by the existing pipeline. Actual handset heat, frame pacing and broader scene visual regrade remain unverified.

Subsequent round: audit the spaces not photographed here at comparable viewpoints before changing their assets. Preserve scenes that already hold up, and defer any change that makes controls or signs less readable.
