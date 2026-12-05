import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const buildDir = path.join(projectRoot, 'build');

const requiredFiles = [
  'index.html',
  'ui-config.json',
  'ui-config.schema.json',
  'adeeb_robotics_logo.png',
  'assets/estop_1.png',
  'pyodide-worker.mjs',
  'pyodide/pyodide.mjs',
  'pyodide/pyodide.asm.wasm',
  'draco/draco_decoder.wasm',
  'models/Adeeb-D1000Z/upper_plate_draco.glb'
];

const missingFiles = requiredFiles.filter((file) => !fs.existsSync(path.join(buildDir, file)));

if (missingFiles.length > 0) {
  console.error('Build verification failed. Missing required release files:');
  for (const file of missingFiles) console.error(`  - ${file}`);
  console.error("Run 'pnpm run build:assets' and 'pnpm run build' before verification.");
  process.exitCode = 1;
} else {
  console.log(`Build verification passed (${requiredFiles.length} required files found in build/).`);
}
