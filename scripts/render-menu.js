// Export the menu illustrations once. Home and Remote need no WebGL runtime.
import { writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const bundle=await build({
  entryPoints:['scripts/menu-art.js'],bundle:true,write:false,format:'iife',globalName:'art'
});
const browser=await chromium.launch();
try {
  const page=await browser.newPage();
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  for (const name of await page.evaluate(()=>Object.keys(art.pictures))) {
    const src=await page.evaluate(key=>art.render(key),name);
    await writeFile('public/menu/'+name+'.webp',Buffer.from(src.split(',')[1],'base64'));
  }
} finally {
  await browser.close();
}
