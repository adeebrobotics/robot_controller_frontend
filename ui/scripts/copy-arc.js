/**
 * Script to copy arc.py from backend resources to public/pyscript directory
 */

const fs = require('fs');
const path = require('path');

// Define paths
const srcPath = path.resolve(__dirname, '../../backend_resources/adeeb_robotics_controller_backend/arc.py');
const destPath = path.resolve(__dirname, '../public/pyscript/arc.py');

console.log('Copying arc.py from backend to pyscript directory...');
console.log(`Source: ${srcPath}`);
console.log(`Destination: ${destPath}`);

try {
  // Ensure destination directory exists
  const destDir = path.dirname(destPath);
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }

  // Copy the file
  fs.copyFileSync(srcPath, destPath);
  console.log('✅ File copied successfully!');
} catch (error) {
  console.error('❌ Error copying file:', error.message);
  process.exit(1);
}
