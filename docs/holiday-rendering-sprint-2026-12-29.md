# Holiday Rendering Sprint — checkpoint 1

Window: 2026-12-29 10:04 to 2026-12-30 08:00 UTC+8. Baseline: `fc60b9b437df03bacc81eba0c8d651019443a850` (PR #98). Existing dirty checkout and old Codex branches were left untouched. Scope: shared rendering only, no layout, authored palette, routes, or interactions changed.

* Atlas offscreen AA: choose a supported 4x/2x color/depth sample count under an 8.4 million pixel-sample budget. QHD gets 2x where supported instead of abruptly losing geometric AA. Mobile/low/medium paths remain unchanged. HDR/attachment ownership and reallocation preserved.
* Shared cinema physical materials: add a bounded microfacet roughness term from derivatives of the perturbed normal relative to the geometric normal. The existing geometric AA stays in Three; extra filtering reduces sparkles on finely detailed materials without adding a draw pass or texture lookup. Glass and custom shader materials are left intact. Shared module/cache revisions updated.
* Tests: updated framebuffer format/sample-selection and shader guard regressions; dedicated before/after CI captures actual high-quality school and train views, actual framebuffer sizes, sample allocations and software-rendered frame interval samples. These are not handset FPS. Visual inspection and CI must pass before merge/deployment. Local cloud Chromium executable is unavailable; hosted CI is the render environment.

Next phases: natural environment, night & cosmos, abstract spaces, global performance. Carry forward any failed validation instead of claiming completion. No new work after the deadline; no unverified merge.
