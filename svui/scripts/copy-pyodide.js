import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');

const SOURCE_DIR = path.join(PROJECT_ROOT, 'node_modules', 'pyodide');
const DEST_DIR = path.join(PROJECT_ROOT, 'static', 'pyodide');

console.log("📦 Copying Pyodide runtime files...");


if (!fs.existsSync(SOURCE_DIR)) {
    console.error(`❌ Error: ${SOURCE_DIR} not found`);
    console.error("Run 'pnpm install' first");
    process.exit(1);
}

if (!fs.existsSync(DEST_DIR)) {
    fs.mkdirSync(DEST_DIR, { recursive: true });
}

const filesToCopy = [
    'pyodide.mjs',
    'pyodide.asm.js',
    'pyodide.asm.wasm',
    'python_stdlib.zip',
    'pyodide-lock.json'
];

try {
    console.log("Copying runtime files...");
    filesToCopy.forEach(file => {
        const srcFile = path.join(SOURCE_DIR, file);
        const destFile = path.join(DEST_DIR, file);
        
        fs.copyFileSync(srcFile, destFile);
    });

    console.log("✅ Pyodide runtime files copied successfully!");
} catch (err) {
    console.error("❌ Error during copying process:", err.message);
    process.exit(1);
}
