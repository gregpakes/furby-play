import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export async function emptyBag(page) {
  await page.addInitScript(()=>{
    const key='furby.world.v4';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({village:{bag:{}}}));
  });
}

export async function muteSpeakers(context) {
  await context.addInitScript(() => {
    // Keep native playback, events and currentTime, including detached new Audio() players.
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function(...args) {
      this.muted = true;
      return play.apply(this, args);
    };

    // Silence only the live output. OfflineAudioContext must still render real samples.
    if (!(window.AudioContext?.prototype instanceof BaseAudioContext)) return;
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args);
        const output = this.createGain();
        output.gain.value = 0;
        output.connect(this.destination);
        Object.defineProperty(this, 'destination', { value: output });
      }
    };
  });
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await muteSpeakers(context);
    await use(context);
  }
});
