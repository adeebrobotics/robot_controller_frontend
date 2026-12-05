import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_DIR = __dirname;

console.log("🚀 Starting asset copying process...");

function getPythonCommand() {
    const cmds = ['python', 'python3', 'py'];
    for (const cmd of cmds) {
        try {
            const result = spawnSync(cmd, ['--version'], { encoding: 'utf8', shell: true });
            if (result.status === 0 && result.stdout.toLowerCase().includes('python')) {
                return cmd;
            }
        } catch (e) { continue; }
    }
    return null;
}

console.log("Step 1: Copying Pyodide runtime files");
const copyPyodide = spawnSync(process.execPath, [path.join(SCRIPT_DIR, 'copy-pyodide.js')], {
    stdio: 'inherit',
    shell: false,
    cwd: path.join(SCRIPT_DIR, '..')
});

if (copyPyodide.status !== 0) {
    console.error("❌ Error: Failed to copy Pyodide runtime files");
    process.exit(1);
}

console.log("Step 2: Downloading essential Python packages...");
const python = getPythonCommand();
if (!python) {
    console.error("❌ Error: Python not found! Please install Python.");
    process.exit(1);
}

const downloadPkgs = spawnSync(python, [
    path.join(SCRIPT_DIR, 'download-packages.py'),
    'micropip', 'requests', 'packaging'
], {
    stdio: 'inherit',
    shell: false,
    cwd: path.join(SCRIPT_DIR, '..')
});

if (downloadPkgs.status !== 0) {
    console.error("❌ Error: Failed to download Python packages");
    process.exit(1);
}

console.log("Step 3: 3D models configured in static/models/ (Adeeb-D1000Z, ARC1000, KUKA-LBR-iiwa-14-R820)");

console.log("\n✅ All assets copied successfully!\n");
console.log("Pyodide packages installed:");
console.log("  - micropip (package installer)");
console.log("  - requests (HTTP library)");
console.log("  - packaging (version handling)\n");