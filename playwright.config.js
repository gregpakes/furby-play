import { defineConfig } from '@playwright/test';

// Each browser's save suite fits the normal per-minute allowance. Give each
// its own local Worker and D1 so parallel runs don't share one rate limit.
const browsers = ['chromium','webkit'];
const origin = index => 'http://127.0.0.1:'+(8794+index);
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  use: {
    viewport: { width: 1024, height: 768 },
    hasTouch: true
  },
  projects: browsers.map((browserName,index)=>({
    name:browserName, use:{browserName,baseURL:origin(index)}
  })),
  webServer: browsers.map((name,index)=>{
    const data = '.wrangler/playwright-'+name;
    return {
      command: `npx wrangler d1 migrations apply SAVES --local --persist-to ${data} && npm run dev -- --port ${8794+index} --inspector-port ${9294+index} --persist-to ${data}`,
      url: origin(index),
      timeout: 60000
    };
  })
});
