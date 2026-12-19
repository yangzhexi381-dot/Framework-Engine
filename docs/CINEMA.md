# FE rendering inventory

The navigation terminal's **4K UHD** switch saves a preference on this origin. A URL ending in `?quality=4k` (or `&quality=4k`) selects UHD for the tab. Use `quality=auto` to override it for a tab. Automatic mode keeps per-world motion and arrival budgets. Existing city and night controls still select UHD individually. A 16:9 viewport fits 3840 × 2160, a portrait viewport fits the rotated rectangle. Hardware viewport, texture and renderbuffer limits take priority. Internal resolution is independent of display resolution.

| Runtime | Locations and entrances | Rendering work |
| --- | --- | --- |
| The Between | Threshold, mezzanine, Central Station, Platform Zero, Station West, Institute, Narrative Archive | Batched PBR surfaces, glass, masonry, fine foliage, directional skylight and cloud depth |
| Dream Atlas gallery | Valley Platform and its walkable gates | Shared surface and viewport logic, static sun shadow, movement budget |
| Atlas departure, train, English Lightbound | Rail platforms, carriage, station transitions and broadcast | Timetable-driven sky, differential star motion, deep dust and planet layers |
| Atlas fields, city | Seasons, lakeside road, One Last Day and pier | Vegetation, soil, lake reflection, shared material response and depth grading |
| Atlas night | The Night Beyond, east basin, shops, roof, flight | Per-world stars, jets, fireworks and lantern reflections retained under the shared viewport and fine surface pass |
| Atlas stairs, school | Infinite Floors, hidden After the Bell | Exhibit detailing and shared surface, edge and depth finish |
| Studio | Last Summer and 2:17 AM, embedded, direct and legacy pages | Terrain, puddles, surface detail and resolution. Legacy exports receive the shared hooks only at build time |
| Walking links | Coastal boardwalk and river footbridge, both directions | Cached mirrored scene, refracted bed and moving Fresnel ripples |
| ENDLESS | Continuous and guided theatre, backstage, alley, debate, bar and roads | Shared textures across sections, curved geometry, wet street reflections and material detail |
| The Unwritten Worlds | Platform Zero, lake echo, train broadcast, archive echoes | Host renderers above. No separate world state or save format |
| Chemistry Framework | External repository, linked from the Institute | Separate chemical renderer and lab views, separately deployed |

The Story reader, structure viewer, route maps and non-WebGL fallbacks keep their native text and 2D presentation. The build keeps the original offline sources in place. Summer embeds the same cinema runtime to satisfy its existing CSP.

The surface pass leaves authored shaders, unlit text, particles and cutouts intact. RGBA data packs slopes, roughness and cavity detail. Atlas uses half-float intermediate color when UHD and float attachments are available, plus its existing depth sampler. Reflection buffers have separate budgets. This is not a guarantee of real-time UHD on every device.

Run `npm run check`, `npm test` and `npm run build:static`. Serve dist over HTTP. Check both modes, including a fresh direct train opening, moving between worlds, a portrait resize and a return to automatic quality. Inspect actual WebGL drawing buffers and shader errors in addition to screenshots.
