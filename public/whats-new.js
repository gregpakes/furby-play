import { petArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';

export const updates = `
  <h3><time datetime="2026-12-14">14 December 2026</time></h3>
  <section>${landmark('tree')}
    <div><h4>3D Meadow</h4>
      In <b>World → 3D Meadow</b>, tap the TV at <b>Movie Theatre</b>, swipe through the posters and pick a clip to get your friends dancing.
      Try spinning the sails at <b>Windmill Hill</b>, bouncing under the lanterns in <b>Mushroom Grove</b> and tapping the star at <b>Rainbow Ridge</b>.
    </div>
  </section>
  <section>${landmark('fishing')}
    <div><h4>Connect during a game</h4>
      If you connect for the first time during a game, the greeting waits until you open <b>Remote</b>.
      On the welcome screen, <b>Explore without a Furby</b> now cancels a connection in progress.
    </div>
  </section>
  <h3><time datetime="2026-12-13">13 December 2026</time></h3>
  <section><svg viewBox="0 0 410 365" aria-hidden="true"><use href="#singer"/></svg>
    <div><h4>Play with your Furby again</h4>
      Tap <b>Connect my Furby</b> on the new welcome screen. On your first connection,
      try <b>Light up &amp; say hi</b> and pat your toy’s head.
    </div>
  </section>
  <section>${supplyIcon('balm')}
    <div><h4>Fill your Care bag</h4>
      Gather juice, shampoo and balm on trips.
      Open the <b>Care bag</b> in <b>World</b> to see what your friend likes and where to find more.
    </div>
  </section>
  <section>${petArt(1,true)}
    <div><h4>Welcome a hatchling</h4>
      When a new friend hatches, fill three hearts with taps, strokes, tickles or cuddles.
      Try the same touches in the village under <b>Pet &amp; cuddle</b>.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Discover your friends’ traits</h4>
      Play catch three times with Pip to unlock a sparkling ball.
      Open <b>World → Friends</b> and tap <b>Traits</b> for more hints.
    </div>
  </section>
  <section>${landmark('tree')}
    <div><h4>Open your first club</h4>
      In <b>World</b>, tap <b>How to play</b> above the village map.
      Follow the pictures to pick fruit and repair Fishing club.
    </div>
  </section>
  <section><svg viewBox="0 0 410 365" aria-hidden="true"><use href="#singer"/></svg>
    <div><h4>Fewer Bluetooth interruptions</h4>
      Furby can stay connected even if a reaction goes missing.
      Tap <b>Connected</b> and open <b>Connection diagnostics</b> to see what happened.
    </div>
  </section>
  <section><svg viewBox="0 0 100 100" aria-hidden="true"><use href="posters.svg#popcorn"/></svg>
    <div><h4>Watch with Furby</h4>
      Find 35 clips in <b>Movie Theatre</b> under <b>Entertainment</b> (<b>Media</b> on phones).
      Connect Furby and look for ♪ beside clips where your toy can join in.
    </div>
  </section>
`;
