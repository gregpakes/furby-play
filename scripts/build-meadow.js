import { build } from 'esbuild';
import { hash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

await build({
  entryPoints:['meadow/index.js'],
  outfile:'public/meadow.min.js',
  bundle:true, format:'esm', minify:true, target:'es2022',
  banner:{js:'/*!\n'+readFileSync('node_modules/three/LICENSE','utf8')+'\n*/'}
});

const version = hash('sha256', readFileSync('public/meadow.min.js')).slice(0, 16);
writeFileSync('public/meadow-url.js', `export const rendererUrl = './meadow.min.js?v=${version}';\n`);
