import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getPythonCommand() {

    const cmds = ['python', 'python3', 'py'];
    for (const cmd of cmds) {
        try {
            
            const res = spawnSync(cmd, ['--version'], { encoding: 'utf8', shell: true });
            if (res.status === 0 && res.stdout.toLowerCase().includes('python')) {
                return cmd;
            }
        } catch (e) { continue; }
    }
    return null;
}

const python = getPythonCommand();

if (!python) {
    console.error("❌ Python not found! Please install Python from python.org");
    process.exit(1);
}


const args = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['micropip', 'requests', 'packaging'];

console.log(`🚀 Using Python: ${python} to download packages...`);


const scriptPath = path.join(__dirname, 'download-packages.py');
const run = spawnSync(python, [scriptPath, ...args], { stdio: 'inherit', shell: true });

process.exit(run.status);