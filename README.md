# Orbit — 3D landing page mockup

A design mockup of a product landing page with an interactive 3D hero. "Orbit" and all copy are placeholders.

Stack (same as the portfolio): Next.js 16.4.6 (App Router), React 19.3, TypeScript, Tailwind CSS 4.3.3 (Turbopack loader), Motion, next-themes, lucide-react, ESLint, Playwright + axe. 3D: three.js 0.187 with @react-three/fiber 9.8.

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck
npm run test:e2e     # builds and serves production on port 3400
```

- The hero scene (`src/components/hero-scene.tsx`) loads client-side only; a surface-coloured placeholder holds its space while three.js loads and when WebGL is unavailable.
- Reduced motion: the scene renders once and stays still.
- Light/dark follow the device; the header toggle stores a manual choice.
