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
