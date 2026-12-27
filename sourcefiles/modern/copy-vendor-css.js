// Copies prebuilt vendor CSS from node_modules into plugin/public/modern/css.
// These libs ship ready-to-use dist CSS - no compile step needed, unlike modern-scss/style.scss.
const fs = require('fs');
const path = require('path');

const outDir = path.resolve(__dirname, '../../plugin/public/modern/css');
fs.mkdirSync(outDir, { recursive: true });

const files = [
  ['node_modules/bootstrap/dist/css/bootstrap.min.css', 'bootstrap.min.css'],
  ['node_modules/tom-select/dist/css/tom-select.bootstrap5.min.css', 'tom-select.bootstrap5.min.css'],
  ['node_modules/sweetalert2/dist/sweetalert2.min.css', 'sweetalert2.min.css'],
  ['node_modules/node-waves/dist/waves.min.css', 'waves.min.css'],
  ['node_modules/animate.css/animate.min.css', 'animate.min.css'],
];

files.forEach(([src, destName]) => {
  const srcPath = path.resolve(__dirname, src);
  const destPath = path.resolve(outDir, destName);
  fs.copyFileSync(srcPath, destPath);
  fs.chmodSync(destPath, 0o644); // Some packages ship executable files, git would see a change.
  console.log(`copied ${destName}`);
});
