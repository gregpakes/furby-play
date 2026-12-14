import { build } from 'esbuild';
import { readFileSync } from 'node:fs';

await build({
  entryPoints:['meadow/index.js'],
  outfile:'public/meadow.min.js',
  bundle:true, format:'esm', minify:true, target:'es2022',
  banner:{js:'/*!\n'+readFileSync('node_modules/three/LICENSE','utf8')+'\n*/'}
});
