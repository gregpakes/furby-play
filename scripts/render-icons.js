// Export the controller's existing SVG mascot as opaque Home Screen PNGs.
// Leave the corners square so iPadOS can apply its own mask.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await page.setContent(html);
  await page.addStyleTag({ content: `
    body { margin: 0; background: linear-gradient(#58ceff, #b8ffeb); }
    .pet { display: block; width: 100vw; height: 100vh; }
    .bulb { fill: #ff378e }
    .glow { fill: #fff; opacity: .5 }
  ` });
  await page.evaluate(() => {
    const pet = document.querySelector('svg.pet');
    pet.setAttribute('viewBox', '40 -13 330 330');
    pet.prepend(document.querySelector('.petArt defs'));
    pet.querySelectorAll('use[href="#foot"]').forEach(foot => foot.remove());
    document.body.replaceChildren(pet);
  });
  for (const size of [180, 167, 152]) {
    await page.setViewportSize({ width: size, height: size });
    const suffix = size === 180 ? '' : '-' + size;
    await page.screenshot({ path: 'public/apple-touch-icon' + suffix + '.png' });
  }
} finally {
  await browser.close();
}
