# Holiday performance / ENDLESS lifetime
The #104 deployment failed twice at the existing 30-second independent ENDLESS
journey reload, while the other regression jobs and all Infinite Floors visual
checks passed. The log establishes a reload timeout, not a proven GPU cause.
The old document's renderer had no explicit terminal lifecycle. Stop the RAF
and release the renderer context on a non-BFCache pagehide, after saving. A
BFCache page retains its scene and resumes on pageshow. The existing reload
wait and functional assertions are not weakened; pending requests are logged
if a reload actually times out again.

ENDLESS previously kept the full static buffer while translating or turning.
Detect actual camera pose movement, hold a bounded 350 ms settle interval and
limit the high automatic drawing buffer to 80% of its linear static size
(64% pixel area); the low tier only reduces large buffers. Restore the exact
original size at rest or before photography. Explicit UHD is unchanged.
No changes to simulation, scene geometry, materials, lighting, chapters,
navigation, control gestures, photograph framing or save schema. Resize only
when the size changes. Test actual touch camera turns, buffer restoration,
photography and live scene reload/resume in high-density portrait emulation;
software WebGL is not device FPS. Production must pass every existing gate.
