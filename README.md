# 智绘糖艺 · Sugar Atelier

A naturally scrolling, real-time 3D sugar-painting museum. One continuous architectural world, five spatial stations, Swiss editorial typography, translucent amber sugar and tactile sculpted clay.

- Three.js continuous scroll-driven camera, layered 3D foreground, responsive typography
- Procedural rounded architecture, detailed clay figurines, extruded sugar butterflies, piped sugar linework, animated dragon
- Interactive sugar plate, templates, free drawing, SVG export
- Playwright desktop/mobile smoke tests and screenshot artifacts in GitHub Actions

```sh
npm install
npm run dev
npm run build
npx playwright install chromium
npm test
```

GitHub Pages deploys the built frontend on main. Brand copy is independent from service integration.

Version 0.6 adds indexed implicit-surface sculpting with gradient normals for connected face, hair, garment and hand meshes, and an asymmetrical sugar arch.

0.8: Local mesh indentation with damped spring recovery, a constrained Verlet sugar strand, animated visitor-made sugar sculpture and session-local motion phases. The strand models a filament, not a full volumetric fluid. No visitor data is transmitted; drawing collection stays in browser storage.

0.9: Continuous Hermite camera path, station-specific lens and three-point light choreography, procedural contact shadows and artistic caustic patterns, desktop depth-aware postprocessing with adaptive direct rendering for mobile. Optical caustics are stylized, not ray-traced. Typography remains a separate crisp layer.

A small workshop sugar sculpture uses marching cubes to rebuild a two-source implicit field at up to 15 Hz; it is a stylized fusion/separation effect, not a mass-conserving fluid solver.

0.10: child-specific rounded implicit facial geometry, larger heads, blinking eyes and sculpted locks; fresh coral/mint/sky/amber art direction; continuous camera velocity modulation, layered title reveals and a single butterfly traveling from the entrance into the gallery. No new external assets or UI screens.

0.11: scroll-linked character gaze and gestures, guide butterfly doorway clearance, continuous sugar-colored floor inlay, independent portrait shot framing, and settled-frame screenshot verification. The animation remains reversible and uses no external assets.

0.12: return to the original amber/cream/sage/sky design direction, round unified faces without blush, one full-quality 3D scene on desktop and mobile, and a branded initialization cover that fades only after real rendering. No illustrated fallback or lightweight material substitution. WebGL failure shows a retry message; no alternative animated site. Portrait framing remains responsive; the optional foreground overlay is desktop-only and postprocessing requires a supported float render target.

0.13: editorial brand continuation with Swiss grid and Vimo-inspired restrained pointer-ring particles, suspended 3D drawing while the editorial section covers the viewport. Startup errors now originate from the actual module import or renderer, rather than unrelated global script exceptions; slow loading remains recoverable and retry refreshes the HTML URL.

0.13.1: the production HTML obtains the current hashed module entry from a cache-busted release manifest. Transient startup failures keep the branded cover visible and trigger up to four fresh-document retries with increasing delays. A verified first frame clears retry state. Persistent failures remain explicit and allow a manual retry.

0.14: self-hosted generated WebP editorial imagery, unified floor-to-canopy sugar sculpture, sculpted fringe and bun, calmer entrance portrait and alternating warm/blue rooms. Standard navigation and reload start at the entrance, while direct section links still work. Camera easing uses elapsed time to avoid software-renderer timeouts.

0.14.1: startup HTML embeds the compiled stylesheet and directly imports a single self-hosted bundle at a stable versioned URL. Manifest fetch is no longer a startup requirement (retained only for cached legacy HTML). Retries use a fresh module URL, with a visibility-aware stall watchdog. The optional foreground WebGL context is created only after the main scene has rendered; full-quality geometry/materials remain unchanged.

0.14.2: stage exhibit creation (entrance first, subsequent rooms on demand and idle prewarm), cache repeated primitive geometries and precompute ellipsoid constants. Main 3D first frame precedes optional cinema and foreground initialization; cap internal pixel count and transmission buffer resolution without switching models/materials. Startup timing and constructed stations are exposed in data attributes for browser diagnosis.

0.15: exact static sculpture buffers baked at build time, losslessly gzip-packed, and optionally downloaded from a content-addressed cacheable URL. Startup waits at most 450ms for the pack and falls back to the identical procedural geometry, not a simplified renderer. The dragon's tube surface now uses WebGL vertex texture sampling and a matching custom depth shader; CPU updates only its transported ring frames and animation state. The fixed sugar arch's filament is generated once. Existing physics and drawing interactions remain on CPU.

0.15.1: extend the entrance sugar stream beyond the left foreground and continuously through the first doorway to the next gallery's floor inlay. Keep the existing canopy control points; width is now driven by height so extended ground tails remain thin. The companion filament shares the same transported cross-section, and both remain static, with the updated sculpture baked during build. Pack format revision prevents an old cached arch from replacing the new geometry.
