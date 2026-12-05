import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';


const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const SCRIPT_DIR = __dirname;

const colors = {
    cyan: '\x1b[36m',
    green: '\x1b[32m',
    blue: '\x1b[34m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    reset: '\x1b[0m'
};


const log = {
    step: (msg) => console.log(`\n${colors.cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n${msg}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`),
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
    error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`)
};


async function main() {
    console.log(`\n${colors.green}🚀 UNIFIED PRODUCTION RELEASE BUILD (Node.js Edition)${colors.reset}\n`);
    log.info(`Project Root: ${PROJECT_ROOT}`);

    try {

        log.step("STEP 1: Cleaning previous build output");
        ['build', '.svelte-kit'].forEach(dir => {
            const dirPath = path.join(PROJECT_ROOT, dir);
            if (fs.existsSync(dirPath)) {
                log.info(`Removing ${dir}...`);
                fs.rmSync(dirPath, { recursive: true, force: true });
                log.success(`${dir} cleaned`);
            }
        });


        log.step("STEP 2: Installing dependencies");
        const install = spawnSync('pnpm', ['install', '--frozen-lockfile'], { stdio: 'inherit', shell: true, cwd: PROJECT_ROOT });
        if (install.status !== 0) throw new Error("pnpm install failed");


        log.step("STEP 3: Copying assets");
        const copyAssets = spawnSync(process.execPath, [path.join(SCRIPT_DIR, 'copy-assets.js')], {
            stdio: 'inherit',
            shell: false,
            cwd: PROJECT_ROOT
        });
        if (copyAssets.status !== 0) throw new Error("Asset copying failed");


        log.step("STEP 4: Building frontend (SvelteKit)");
        const build = spawnSync('pnpm', ['run', 'build'], {
            stdio: 'inherit',
            shell: true,
            cwd: PROJECT_ROOT,
            env: { ...process.env, NODE_ENV: 'production', RELEASE_MODE: 'true' }
        });
        if (build.status !== 0) throw new Error("SvelteKit build failed");

        // FINAL SUMMARY
        log.step("BUILD COMPLETE");
        log.success("Production release build completed successfully!");
        log.info(`Build Artifacts: ${path.join(PROJECT_ROOT, 'build')}`);
        log.info(`To preview: pnpm run preview`);

    } catch (err) {
        log.error(`Build failed: ${err.message}`);
        process.exit(1);
    }
}

main();
