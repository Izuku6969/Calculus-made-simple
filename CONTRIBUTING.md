# Contributing to Calculus Studio

Thank you for helping make Calculus intuitive and visual for everyone!

## Development Workflow
1. Fork this repository and clone it locally.
2. Install dependencies with `npm install`.
3. Create a feature branch (`git checkout -b feat/your-module`).
4. Run checks before opening a PR:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
5. Open a pull request describing the mathematical intuition, visual behavior, and tests added.

## Adding a New Module
- Add pure math/physics equations in `packages/math-engine/src/physics.ts` with Vitest coverage.
- Add metadata, sliders, Kid/Exam explanations, and at least 3 real-time challenge validators in `packages/curriculum/src/`.
- Implement the responsive visualizer in `packages/visualizers-2d/` or `packages/visualizers-3d/`.
- Wire the module into `LabWorkspace.tsx` and add a mini-preview SVG in `MiniPreview.tsx`.

## Code Style
- Strict TypeScript (`noUnusedLocals`, `noUnusedParameters`, zero `any`).
- Offline-first: never rely on external CDNs or runtime network calls.
- Keep math calculations pure and unit-tested outside React components.
