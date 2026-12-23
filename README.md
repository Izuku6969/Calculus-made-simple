# Calculus Studio

> **An open-source, 100% offline interactive visual Calculus learning studio** — built as a native desktop app (Windows `.exe`, macOS `.dmg`, Linux `.AppImage`) using Tauri v2, React, TypeScript, HTML5 Canvas, and Three.js.

Every equation drives a live, real-time 2D or 3D visual simulation. Drag parameters, scrub time, roll hikers down gradients, and sculpt solids of revolution—paired with plain-English **Kid Mode** intuition and formal **Exam Mode** rigor.

## Download

Get the standalone offline Windows desktop app (no Node.js or Rust needed):

| Download | Description |
|----------|-------------|
| **[Calculus-Studio-v1.0.0-Windows.zip](https://github.com/Izuku6969/Calculus-made-simple/raw/main/downloads/Calculus-Studio-v1.0.0-Windows.zip)** | Complete Windows bundle (NSIS setup `.exe`, `.msi`, portable `.exe`, README & LICENSE) — also stored in [`downloads/`](./downloads/) |
| **[Calculus Studio_1.0.0_x64-setup.exe](https://github.com/Izuku6969/Calculus-made-simple/releases/download/v1.0.0/Calculus.Studio_1.0.0_x64-setup.exe)** | Direct Windows installer (adds desktop shortcut & logo) |
| **[All Release Assets (v1.0.0)](https://github.com/Izuku6969/Calculus-made-simple/releases/tag/v1.0.0)** | Portable `.exe`, `.msi` installer, and release notes |

> **Windows SmartScreen:** Because this open-source build is unsigned, click **More info → Run anyway** if Windows prompts on first launch.

## Architecture

```mermaid
flowchart LR
  subgraph Desktop["apps/desktop (Tauri v2 / Rust)"]
    Shell["Native Window + State Persistence"]
    Store["tauri-plugin-store (Offline JSON)"]
  end

  subgraph Web["apps/web (React + TS + Tailwind)"]
    Dash["Dashboard + Search/Filters"]
    Lab["Split-Pane Lab Workspace"]
    Sandbox["Custom Equation Sandbox"]
    Ch["Challenge & Mastery Engine"]
  end

  subgraph Packages["Shared Monorepo Packages"]
    Math["packages/math-engine\n(mathjs AST sanitizer, symbolic/numeric\nderivatives, Simpson & Riemann sums, RK/ODEs)"]
    Curr["packages/curriculum\n(8 modules, Kid & Exam modes,\n24+ live challenge validators)"]
    V2D["packages/visualizers-2d\n(High-DPI 60fps Canvas)"]
    V3D["packages/visualizers-3d\n(Three.js + React Three Fiber)"]
  end

  Shell --> Web
  Store <--> Web
  Web --> Math
  Web --> Curr
  Web --> V2D
  Web --> V3D
  V2D --> Math
  V3D --> Math
  Curr --> Math
```

## Included Interactive Modules (All 8 Implemented)

| # | Module | Dim | Topic | Key Interactive Visuals |
|---|--------|-----|-------|-------------------------|
| 01 | **Motion & Road Trip** | 2D | Derivatives | Animated car track + velocity/accel arrows + `s(t), v(t), a(t)` + Secant→Tangent limit |
| 02 | **Cooling Coffee** | 2D | Diff Eq | Mug with dynamic thermal color + steam tied to `\|dT/dt\|` + live thermometer |
| 03 | **Dissolving Sugar** | 2D | Diff Eq | Chemistry beaker with crystal bed shrinking + diffusing particles + `dC/dt` curve |
| 04 | **Filling & Draining a Tank** | 2D | Integrals | Animated water tank + pipes + Left/Right/Midpoint/Trapezoid Riemann sums + exact error % |
| 05 | **Pendulum & Harmonic Motion** | 2D | Derivatives | Swinging pendulum + energy bars + `(x, v)` phase portrait + trig derivative overlays |
| 06 | **Population & Epidemic Curve** | 2D | Diff Eq | Live habitat dot grid + logistic S-curve + inflection peak (`K/2`) + `dP/dt` bell curve |
| 07 | **Spinning Vase / Solids of Revolution** | 3D | Integrals | Editable `y = f(x)` revolved around X or Y axis + animated disk/shell slices + error % |
| 08 | **Mountain Hike & Gradient Descent** | 3D | Multivariable | Editable `z = f(x, y)` terrain + contour map + `−∇f` hiker trail + `∂z/∂x, ∂z/∂y` slice planes |

Plus a dedicated **Custom Equation Sandbox** supporting any `f(x)` or `f(x, y)` with real-time syntax validation, friendly hints, symbolic derivatives/partials, definite integrals, and local equation bookmarks.

## Local Development

### Prerequisites
- Node.js `>= 20` (tested on Node 24)
- Rust toolchain (`rustup` / `cargo`) for Tauri desktop builds
- On Windows: [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) & WebView2 Runtime (pre-installed on Windows 10/11)

### Run in Browser (Fast Dev Mode)
```bash
npm install
npm run dev
```

### Run Tests & Typecheck
```bash
npm run typecheck    # Strict TypeScript across all workspaces
npm test             # Vitest unit tests (math engine + curriculum + challenge validators)
npm run build        # Production Vite bundle (offline KaTeX fonts included)
npm run test:e2e     # Playwright end-to-end smoke tests
```

### Build Standalone Windows `.exe`
Download pre-built Windows installers directly from **[GitHub Releases](https://github.com/Izuku6969/Calculus-made-simple/releases/latest)**, or compile locally:
```bash
npm run icons        # Regenerate PNG & Windows .ico icons
npm run build:desktop
```
Outputs are placed in:
- `apps/desktop/src-tauri/target/release/bundle/nsis/Calculus Studio_1.0.0_x64-setup.exe`
- `apps/desktop/src-tauri/target/release/bundle/msi/Calculus Studio_1.0.0_x64_en-US.msi`
- `apps/desktop/src-tauri/target/release/calculus-studio.exe`

### Automated GitHub Releases
Push a version tag (e.g. `git tag v1.0.0 && git push --tags`) to trigger `.github/workflows/release-exe.yml`, which automatically compiles and attaches signed-ready installers for Windows (`.exe`/`.msi`), macOS (`.dmg`), and Linux (`.AppImage`/`.deb`).

> **Note on Windows SmartScreen:** Unsigned open-source `.exe` installers may show *"Windows protected your PC"*. Click **More info → Run anyway** when testing local builds, or configure an EV / Azure Trusted Signing certificate inside the GitHub Actions workflow before public distribution.

## Keyboard Shortcuts
- `Space` — Play / Pause simulation
- `R` — Reset camera & simulation time
- `←` / `→` — Scrub time (`Shift` for fine steps)

## Repository Layout
```text
calculus-studio/
├── apps/
│   ├── desktop/           # Tauri v2 Rust shell, config, icons, installers
│   └── web/               # React + TS + Tailwind studio app + Playwright E2E
├── packages/
│   ├── math-engine/       # Safe parser, symbolic/numeric calculus, ODE models, Vitest
│   ├── curriculum/        # 8 modules, Kid/Exam explanations, 24+ challenge validators
│   ├── visualizers-2d/    # High-DPI 60fps HTML5 Canvas engines
│   └── visualizers-3d/    # Three.js / React Three Fiber 3D scenes
├── scripts/               # Pure-Node PNG/ICO icon generator
├── .github/workflows/     # CI & cross-platform .exe release pipelines
├── CONTRIBUTING.md
└── LICENSE (MIT)
```

## License
Released under the [MIT License](./LICENSE).
