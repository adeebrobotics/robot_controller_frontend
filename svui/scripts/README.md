# UI Build Scripts

These scripts are run from the `svui` project root using pnpm.

## Release

`pnpm run release` runs [run-release.js](./run-release.js). It removes the previous `build/` and `.svelte-kit/` outputs, installs locked dependencies, prepares Pyodide assets and packages, then runs the production frontend build.

## Asset preparation

- `pnpm run build:assets` runs [copy-assets.js](./copy-assets.js): copies the Pyodide runtime and downloads the required Python packages.
- `pnpm run copy:pyodide` runs [copy-pyodide.js](./copy-pyodide.js): copies only the Pyodide runtime.
- `pnpm run download:packages -- requests numpy` runs [run-download.js](./run-download.js) and downloads the named packages. With no names, it defaults to `micropip`, `requests`, and `packaging`.

The asset preparation scripts require Node.js, pnpm, and Python. They write generated Pyodide files to `static/pyodide/`.

## Build and verification

- `pnpm run build` builds the frontend into `build/`.
- `pnpm run verify:build` runs [verify-build.js](./verify-build.js) against an existing `build/` directory and checks that the main page, UI configuration, Pyodide runtime, Draco decoder, emergency-stop image, logo, and default robot model are present.
- For a complete release, use `pnpm run release`; then run `pnpm run verify:build` if you want to check the generated output.

The former shell-script names and `SERVER.py` URL-rewrite instructions have been removed because those scripts and behavior are not part of the current Node-based release workflow.