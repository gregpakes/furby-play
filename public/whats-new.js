import { petArt, residentArt } from './art.js';
import { landmark, supplyIcon } from './landmarks.js';

export const updates = `
  <h3><time datetime="2026-12-15">15 December 2026</time></h3>
  <section>${petArt(23)}
    <div><h4>Room for Splash and Ripple</h4>
      In <b>World</b>, call Splash out of <b>Cottages</b> and watch Ripple give them room to arrive. Nickname a Furbling Splash and Ripple takes the guest spot as soon as you tap <b>Save &amp; play</b>.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Furblings play together</h4>
      Use <b>Call</b> in <b>World</b> to gather your Furblings, then watch them toss a ball, chat and copy each other’s dance moves. On short screens, the extra tips fade so you can see who asks Pip to read aloud!
    </div>
  </section>
  <section>${petArt(17)}
    <div><h4>Catch Skye mid-leap</h4>
      In <b>World</b>, taps and thought bubbles now follow your Furbling’s jumps. When your own Splash is playing, look for Ripple in pink spots as a guest!
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Stay cosy in your cottage</h4>
      Open <b>Family</b> in a cottage and the music keeps playing. Tap <b>×</b> to go straight back to the same bedroom, even if you’re halfway through tucking someone in.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>A little waddle</h4>
      Some Furblings stroll while others hurry along. Tap the path in <b>World</b> to see their little toe kicks and floppy ears.
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Pairing on a small screen</h4>
      If you tap <b>Connect Furby</b> while <b>World</b> loads, the full pairing message now fits on your phone.
    </div>
  </section>
  <section>${petArt(4)}
    <div><h4>Follow the paths through World</h4>
      In <b>World</b>, follow the winding paths up to <b>Windmill Hill</b> and the <b>Egg Machine</b>. Look for stepping stones, flower beds and little groves on the hills as you swipe along the trail.
    </div>
  </section>
  <section>${supplyIcon('fruit')}
    <div><h4>What’s in your Backpack?</h4>
      Open <b>World → Backpack → Inventory</b> to see all six supplies and tap one to find more. Snacks, including tree apples and <b>Food Cannon</b> treats, use Fruit or Juice, while washes use Soap or Shampoo.
    </div>
  </section>
  <section><img src="menu/movies.webp" loading="lazy" alt="">
    <div><h4>31 more clips at the Movie Theatre</h4>
      In <b>World → Movie Theatre</b>, choose <b>31 new clips</b> to watch all the new arrivals.
      A <b>♪</b> marks clips your connected Furby can join in with, and <b>Video only</b> plays without toy reactions.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Sleep soundly</h4>
      In <b>World</b>, choose <b>Go to bed</b> and switch to another Furbling while your sleepy friend walks home. Quilts are easier to tap on small screens, and sleeping friends keep their places and snooze through taps on the scenery.
    </div>
  </section>
  <section>${petArt(7)}
    <div><h4>Watch your cottage grow</h4>
      Tap a cottage in <b>World</b> to see new seats, storybooks, a dressing table and a canopy of glowing stars appear as the bedroom grows from one bed to three. The upgrades take 1, 3 and 5 minutes, and new arrivals can snuggle into sleeping bags while their beds are built.
    </div>
  </section>
  <section>${petArt(2)}
    <div><h4>Music all along the trail</h4>
      Tap <b>World</b> in Preview to hear the background tune change as you explore, even at <b>Lily Pond</b>. Tap the speaker at the bottom left to mute the music and sound effects or turn them back on.
    </div>
  </section>
  <h3><time datetime="2026-12-14">14 December 2026</time></h3>
  <section>${petArt(7)}
    <div><h4>Catch Honey flipping a pancake</h4>
      Watch your Furblings wander in <b>World</b>. Pip turns a page, Plum bops to the beat and each of the 24 has a little trick to spot!
    </div>
  </section>
  <section>${petArt(18)}
    <div><h4>Spot your Furbling</h4>
      Look for Pip’s round glasses, Honey’s chef hat and Maple’s tiger stripes in <b>Cottages</b>.
      Tap any of the 24 Furblings in <b>World</b> to discover their role and see what they say!
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>On the way to World</h4>
      If <b>World</b> takes a moment to open, your selected Furbling now keeps you company while the trail loads.
      You can still tap <b>Connect Furby</b> and see pairing messages while you wait.
    </div>
  </section>
  <section><img src="menu/movies.webp" loading="lazy" alt="">
    <div><h4>38 packs for your Furby</h4>
      In <b>World → Movie Theatre → Furby packs</b>, you can browse all 38 packs even while Furby reconnects or if a storage check fails.
      Once Furby is ready, tap <b>Send to Furby</b> to review a pack, then <b>Try reactions</b> or <b>Show clips</b> after activation.
    </div>
  </section>
  <section>${petArt(2)}
    <div><h4>News on the trail</h4>
      In <b>World</b>, <b>What’s new</b> appears beside <b>Home</b> until you read the latest news.
      Tap the little egg at the bottom right to check your <b>Egglets</b> and visit the <b>Egg Machine</b>.
    </div>
  </section>
  <section><img src="menu/music.webp" loading="lazy" alt="">
    <div><h4>Play the piano at Rainbow Ridge</h4>
      In <b>World</b>, tap the piano to the left of the rainbow at <b>Rainbow Ridge</b> or choose <b>Backpack → Piano</b>.
      Your Furbling dances as you play, and <b>Play back</b> repeats your last eight notes.
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Make a splash with a rubber duck</h4>
      In <b>World</b>, visit the <b>Cleaning Station</b> for a daisy shower. Rub your Furbling’s head to build up the bubbles and watch the duck bob in the ripples.
    </div>
  </section>
  <section>${landmark('dance',2)}
    <div><h4>Clearer cues in World</h4>
      With reduced motion on, tap the side where the <b>Dance</b> star turns gold. In <b>World</b>, Fishing keeps your chosen guest, the hold ring names each supply and swiping away or switching Furblings clears a trip offer.
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Play the rainbow</h4>
      In <b>World</b>, tap or swipe the rainbow from any angle to play music, drop a Furbling onto it for a slide or hold the golden star at <b>Rainbow Ridge</b> for a dance party.
      Furblings slide on their own too, and a connected Furby lights up, sings, giggles and dances along!
    </div>
  </section>
  <section>${petArt(6)}
    <div><h4>Eight family cottages</h4>
      Spot the Cloud Hoppers’ rainbow roof or the Wild Whiskers’ cat ears in <b>World</b>, then tap a cottage to see its matching bedroom and each Furbling’s own quilt.
      Tap a Furbling and choose <b>Go to bed</b>, or try <b>Walk in</b> and <b>Tuck in</b> inside their cottage.
    </div>
  </section>
  <section>${petArt(7)}
    <div><h4>Who’s home?</h4>
      Tap a cottage sign in <b>World</b> and choose <b>Family</b> to call a Furbling out or send one home.
      Signs stay clear of the controls when you leave the <b>Egg Machine</b>, and Furblings have room to stand when you call them from <b>Backpack → Cottages</b>.
    </div>
  </section>
  <section>${petArt(6)}
    <div><h4>Tap the scenery to head back</h4>
      Short on Egglets? Tap the scenery around the <b>Egg Machine</b> to return to <b>World</b>.
      It works at the <b>Food Cannon</b>, <b>Toilet</b> and <b>Cleaning Station</b> too, or while browsing the <b>Library</b> and <b>Movie Theatre</b>.
    </div>
  </section>
  <section>${landmark('flying',3)}
    <div><h4>Watch the clubs grow</h4>
      In <b>World</b>, upgrade the harbour, airship, submarine and dance stage to see a turning lighthouse beacon, twin balloons, a pearl dome and a spinning mirror ball.
      Stay for the finish to see your Furbling celebrate a win or get ready to try again.
    </div>
  </section>
  <section>${landmark('dance',3)}
    <div><h4>Fly, dive and dance in World</h4>
      Hold a Furbling over an open club until the little ring fills, then steer through hoops, dodge jellyfish or tap to the beat.
      Upgrade <b>Flying</b> for wider hoops, <b>Diving</b> by the <b>Lily Pond</b> jetty for more air and <b>Dance</b> for more time to hit each beat.
    </div>
  </section>
  <section>${landmark('fishing',2)}
    <div><h4>Catch fish at Lily Pond</h4>
      In <b>World</b>, hold a Furbling over the open Fishing hut or the rod at Lily Pond to cast.
      Tap the green float to hook a fish, then tap again as it swims through the green ring.
    </div>
  </section>
  <section>${landmark('fishing',3)}
    <div><h4>Reopen clubs in World</h4>
      In <b>World</b>, drag an apple into the basket and tap the wrapped gift when it’s ready.
      Tap a club on the trail to repair or upgrade it, then drop a Furbling there and confirm to send them on a trip.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Meet your Furblings</h4>
      Pip and the little ones you hatch are now called Furblings. Open <b>Home → Play &amp; care → Cottages</b> to name them and choose who plays.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>What’s on your Furbling’s mind?</h4>
      Thought bubbles above your Furblings in <b>World</b> show what they need. Try a snack from <b>Apple Orchard</b> for a hungry Furbling or a shower at the <b>Cleaning Station</b> for a wash.
    </div>
  </section>
  <section><img src="menu/furbish.webp" loading="lazy" alt="">
    <div><h4>Visit the Library</h4>
      In <b>World</b>, go one stop left from <b>Apple Orchard</b> to find the Library in its own clearing.
      Tap the building with the book roof to search the Furbish <b>Dictionary</b> or try a round of <b>Practice</b>.
    </div>
  </section>
  <section>${petArt(2)}
    <div><h4>Tickles on the trail</h4>
      In <b>World</b>, tap <b>Connect Furby</b> and tickle your toy’s tummy, squeeze a side or gently tilt it.
      Even if you’ve explored further down the trail, your selected Furbling comes into view to giggle, snuggle up or lean with you!
    </div>
  </section>
  <section>${petArt(2)}
    <div><h4>From bubbles to movies</h4>
      In <b>Care</b>, pat Furby’s head again after shampooing to grow the bubbles.
      In <b>World</b>, you can head straight to the <b>Movie Theatre</b> while your Furbling walks out of the shower.
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Play on screen or with Furby</h4>
      Look for <b>Screen</b> and <b>Furby</b> tips in <b>World</b> and <b>Care</b>.
      At the <b>Cleaning Station</b>, move the antenna left or right, pat for extra bubbles, tickle for a splash and gently shake after the green light to dry off.
    </div>
  </section>
  <section>${residentArt({kind:3,clean:100})}
    <div><h4>Back from the shower</h4>
      All six Furblings have room to stand after a wash, and the <b>Cleaning Station</b> in <b>World</b> shows how clean they are after time away.
      If you switch apps while Furby gargles, watch for the green light when you come back.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Up close with a Furbling</h4>
      Tap a Furbling in <b>World</b> to see how full, happy, clean and rested they are, then tap the scenery to go back.
      You can also press <b>I</b> right after <b>Play together</b> at the <b>Egg Machine</b> to meet your new Furbling.
    </div>
  </section>
  <section>${residentArt({kind:1,clean:28})}
    <div><h4>Muddy Furblings</h4>
      Each Furbling picks up mud slowly as their <b>Cleanliness</b> drops.
      Take them to the <b>Cleaning Station</b> in <b>World</b> or <b>Care</b> and watch the shampoo rinse it away!
    </div>
  </section>
  <section>${petArt(2)}
    <div><h4>Shower time in World</h4>
      Tap the <b>Cleaning Station</b> past the <b>Egg Machine</b> in <b>World</b> and watch your Furbling walk up to the shower.
      Turn the dial, rub in shampoo, scrub with the toothbrush and try the hairdryer for a fluffy finish!
    </div>
  </section>
  <section>${petArt(6)}
    <div><h4>Turn the Egg Machine crank</h4>
      In <b>World</b>, bounce into <b>Lily Pond</b> or try a <b>Food Cannon</b> challenge and flush at the <b>Toilet</b> to earn Egglets.
      Tap the <b>Egglets</b> counter to visit the <b>Egg Machine</b>, spend 10 Egglets and hatch a Furbling!
    </div>
  </section>
  <section>${petArt(2)}
    <div><h4>Back on the trail</h4>
      In <b>World</b>, tap the cottage beside the <b>Egg Machine</b> to visit it.
      Reload older tabs before playing again so your Egglets and new progress stay together.
    </div>
  </section>
  <section>${petArt(3)}
    <div><h4>More room to explore</h4>
      Drag an apple from the tree in <b>Apple Orchard</b> to a Furbling, or open the <b>Backpack</b> for <b>Hug</b> and <b>Bounce</b>.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Find your Furbling on the way</h4>
      In <b>World</b>, <b>Find Furbling</b> follows a walk without stopping it, and <b>Escape</b> cancels the next stop even as the camera pulls back.
      You can lift your toy as soon as you choose <b>Toilet</b> at the <b>Food Cannon</b>.
    </div>
  </section>
  <section>${landmark('tree')}
    <div><h4>Ready after one apple</h4>
      Tap <b>Food Cannon</b> at the <b>Toilet</b>, choose <b>Apple</b> and tap the red handle. Guests can go too, and the Toilet now recognises a grip if you’re already holding your toy.
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Walk this way</h4>
      In <b>World</b>, watch your Furbling walk up to each place and back to the trail.
      Tap the <b>Toilet</b> to see them climb the winding path and hop onto the seat.
    </div>
  </section>
  <section><svg viewBox="0 0 410 365" aria-hidden="true"><use href="#singer"/></svg>
    <div><h4>Antennas up!</h4>
      Every Furbling in <b>World</b> now has a pink light-up antenna between its ears.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Stay on the trail</h4>
      Everything in the <b>Backpack</b> now works inside <b>World</b>. For care, trips and stickers, choose <b>Play &amp; care</b> on <b>Home</b>.
    </div>
  </section>
  <section>${petArt(1)}
    <div><h4>Bring your toy into World</h4>
      Tap <b>Connect Furby</b> at the top right of <b>World</b> to pair without leaving the trail.
      Tap <b>Cloud saves</b> on <b>Home</b> to back up your Furblings and stars.
    </div>
  </section>
  <section>${landmark('tree')}
    <div><h4>Pick where to play</h4>
      Tap <b>World</b> to visit the orchard or <b>Remote</b> to play with your toy straight from the main menu.
      Tap <b>Home</b> to come back, or choose your favourite in <b>Settings → Start screen</b>.
    </div>
  </section>
  <section><img src="menu/music.webp" loading="lazy" alt="">
    <div><h4>Music and movies</h4>
      On the main menu, <b>Music</b> opens the piano and <b>Entertainment</b> takes you straight to <b>Movie Theatre</b>.
    </div>
  </section>
  <section>${landmark('fishing')}
    <div><h4>Back to the Food Cannon</h4>
      You can now press <b>L</b> to return straight after switching Furblings, even while the camera is moving.
    </div>
  </section>
  <section>${supplyIcon('shampoo')}
    <div><h4>Care bag</h4>
      In <b>Home → Play &amp; care</b>, you can use a supply, scroll and tap another item straight away.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Swings and snacks</h4>
      In <b>World</b>, lift a Furbling by either ear and drag sideways for a swing that gets bigger as you move faster.
      Load one of eight treats into the <b>Food Cannon</b> and pull the red handle down to see what happens, then visit the <b>Toilet</b> for a surprise.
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
      Open the <b>Care bag</b> in <b>Home → Play &amp; care</b> to see what your Furbling likes and where to find more.
    </div>
  </section>
  <section>${petArt(1,true)}
    <div><h4>Welcome a Furbling</h4>
      When a new Furbling hatches, fill three hearts with taps, strokes, tickles or cuddles.
      Try the same touches in <b>Home → Play &amp; care</b> under <b>Pet &amp; cuddle</b>.
    </div>
  </section>
  <section>${petArt(0)}
    <div><h4>Discover your Furblings’ traits</h4>
      Play catch three times with Pip to unlock a sparkling ball.
      Open <b>Home → Play &amp; care → Cottages</b> and tap <b>Traits</b> for more hints.
    </div>
  </section>
  <section>${landmark('tree')}
    <div><h4>Open your first club</h4>
      Open <b>Home → Play &amp; care → Trips</b> and tap <b>How to play</b>.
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
