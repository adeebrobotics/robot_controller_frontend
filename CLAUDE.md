# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Adeeb Robot Controller UI is a cross-platform robot control application built with SvelteKit + Tauri. It communicates with a robot backend at `http://127.0.0.1:55000` via HTTP, provides real-time jog/motion control, 3D visualization via Three.js, and an embedded Python scripting environment (Pyodide/PyScript).

## Commands

All commands are run from within the `svui/` directory with `pnpm`.

```bash
pnpm dev              # Dev server at http://localhost:5173
pnpm build            # Production build
pnpm build:release    # Production build with RELEASE_MODE=true
pnpm release          # Full release build (downloads Pyodide, copies assets, builds)
pnpm check            # Type-check with svelte-check
pnpm check:watch      # Type-check in watch mode
pnpm test             # Run Vitest tests
```

For the release build, asset preparation is automated via `scripts/run-release.js`. If Pyodide assets are missing, run `pnpm copy:pyodide && pnpm download:packages` before building.

## Architecture

### Data Flow

```
Svelte 5 Components
  → Stores (Runes: $state, $derived, $effect)
  → Services (business logic)
  → API Layer (axios, base URL: http://127.0.0.1:55000)
  → Robot Backend
```

### Key Layers

**`src/lib/api/`** — Thin axios wrappers. `base.ts` configures the HTTP client; `server.ts` and `config.ts` define endpoint functions. All robot backend calls go through here.

**`src/lib/services/`** — Business logic layer between stores and the API. Notable services: `motion.service.ts`, `jog.service.ts`, `simulation.service.ts`, `system.service.ts`, `pyodideWorker.service.ts` (runs Python in a Web Worker).

**`src/lib/stores/`** — Svelte 5 runes-based reactive state. Files use the `.svelte.ts` extension. The `controller/` subdirectory holds robot configuration state (axis, config, status, ethercat, etc.). The `roboViz/` subdirectory holds 3D visualization state.

**`src/lib/config/`** — Static and runtime UI configuration. Sourced from `static/ui-config.json` (deployed to `build/ui-config.json`) for zero-compile tweaking of intervals, timeouts, jog drawing params, colors, and 3D Draco/interpolation settings.

**`src/lib/components/panels/`** — Top-level UI panels, each roughly mapping to a feature: `jog/`, `viz3d/`, `settings/`, `scripting/`, `console/`, `log-console/`, etc. The main page (`src/routes/+page.svelte`) composes these panels in a resizable pane layout.

**`src/lib/robo_models/`** — Kinematics implementations for each robot type (Delta, SCARA, Serial DH). Interfaces are in `interfaces/`.

**`src/lib/painters/`** — Three.js drawing utilities for the 3D visualization. Organized by axis type under `axes/`.

### Robot Backend

The app connects to a backend process at `http://127.0.0.1:55000`. A Rust-based dummy/mock server lives in `backend_resources/adeeb_robotics_controller_dummy/` for local development without hardware. The app defaults to simulation mode when no hardware is connected.

### Desktop Packaging

`src-tauri/` contains the Tauri (Rust) wrapper for native desktop builds. The web app runs inside a WebView; the Rust side exposes native APIs. Desktop builds are separate from the web build and are only needed for Tauri-specific features.

### Test Routes

Integration and visual test pages live at `src/routes/(tests)/` — these are not Vitest unit tests but browser-navigable routes for manual testing of 3D rendering, Pyodide, syslog, etc.

## Technology Choices

- **Svelte 5 runes** (`$state`, `$derived`, `$effect`) — not the older Svelte store API. Reactive state files use `.svelte.ts` extension.
- **shadcn-svelte / bits-ui** for UI components; configured via `components.json`.
- **TailwindCSS v4** — uses the new CSS-first config (see `app.css`), not `tailwind.config.js` plugins.
- **pnpm** — do not use npm or yarn.
