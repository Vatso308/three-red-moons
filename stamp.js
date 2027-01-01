// Run before publishing: gives every file a new address, so browsers can't show an old copy.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const build = Math.floor(Date.now() / 1000), edit = (f, fn) => writeFileSync(f, fn(readFileSync(f, 'utf8')));
writeFileSync('data/build.json', JSON.stringify({ build }) + '\n');
for (const f of readdirSync('js')) if (f !== 'boot.js') edit('js/' + f, (s) => s.replace(/(from '\.\/\w+\.js)(\?v=\d+)?'/g, `$1?v=${build}'`).replace(/const BUILD = \d+/, `const BUILD = ${build}`));
edit('index.html', (s) => s.replace(/(css\/style\.css)(\?v=\d+)?"/, `$1?v=${build}"`));
