import { petArt } from './art.js';
import { features, hops } from './pip-hunt.js';

export const pipBoard=`
  <div class="pipGame" hidden>
    <div class="pipModes" role="group" aria-label="Choose a mystery"></div>
    <div class="pipField" role="group" aria-label="Hiding spots"></div>
  <svg width="0" height="0" aria-hidden="true">
    <defs>
      <linearGradient id="pip-wood" x2=".17" y2="1"><stop stop-color="#ffdc87"/><stop offset=".45" stop-color="#ec9b52"/><stop offset="1" stop-color="#9e4c2a"/></linearGradient>
      <linearGradient id="pip-berry" x2=".12" y2="1"><stop stop-color="#ff9db5"/><stop offset=".4" stop-color="#fc5087"/><stop offset="1" stop-color="#b81869"/></linearGradient>
      <linearGradient id="pip-azure" x2=".12" y2="1"><stop stop-color="#82f3ff"/><stop offset=".4" stop-color="#279aff"/><stop offset="1" stop-color="#3447bf"/></linearGradient>
      <g id="pip-arch" stroke-linejoin="round">
        <path d="M7 108V53a48 48 0 0 1 96 0v55Z" fill="url(#pip-wood)" stroke="#803c2e" stroke-width="4"/>
        <path d="M17 108V54a38 38 0 0 1 76 0v54Z" fill="var(--door)" stroke="#7b392f" stroke-width="4"/>
        <path d="M36 22v83M55 17v89M74 22v84" fill="none" stroke="#20204c" stroke-opacity=".2" stroke-width="3"/>
        <path d="M22 61V52Q23 23 53 21" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>
        <path d="M6 69h18l5 5-5 4H6ZM6 89h18l5 5-5 4H6Z" fill="#672c32"/>
        <circle cx="82" cy="79" r="8" fill="#ffbc28" stroke="#943a28" stroke-width="3"/><circle cx="80" cy="77" r="2.6" fill="#fffab4"/>
        <circle cx="55" cy="50" r="22.5" fill="#fff4c4" stroke="#924228" stroke-width="2.5"/>
      </g>
      <g id="pip-apple" stroke-linejoin="round">
        <path d="M55 43C41 33 33 57 48 65Q52 67 55 64C72 73 78 33 55 43Z" fill="#ff4c38" stroke="#ab2927" stroke-width="2"/>
        <path d="M55 45l-1 -10" stroke="#8e441d" stroke-width="3" stroke-linecap="round"/>
        <path d="M55 42q2 -12 13 -9q-1 10 -13 9" fill="#31933f"/>
        <ellipse cx="46" cy="49" rx="2.6" ry="4" fill="#ffce99" transform="rotate(26 46 49)"/>
      </g>
      <g id="pip-note" fill="#582b9f">
        <path d="M45 41L68 34V55H64V43L49 48V60H45Z"/>
        <ellipse cx="43" cy="60" rx="6.7" ry="5.4" transform="rotate(-23 43 60)"/>
        <ellipse cx="62" cy="55" rx="6.7" ry="5.4" transform="rotate(-23 62 55)"/>
      </g>
      <g id="pip-cap">
        <ellipse cx="55" cy="70" rx="45" ry="7" fill="#244d39" opacity=".23"/>
        <path d="M42 44Q30 71 47 71H64Q78 70 68 44Z" fill="#ffedbd" stroke="#994532" stroke-width="3"/>
        <path d="M11 47C14 62 96 62 99 47Z" fill="#ffc975" stroke="#9e412d" stroke-width="3"/>
        <path d="M10 48C10 -10 100 -10 100 48Q99 56 10 48Z" fill="var(--door)" stroke="#812d52" stroke-width="3"/>
        <g fill="#fff6ce"><ellipse cx="27" cy="28" rx="7" ry="9" transform="rotate(40 27 28)"/><ellipse cx="80" cy="20" rx="8" ry="5.6" transform="rotate(35 80 20)"/><circle cx="90" cy="39" r="5"/></g>
      </g>
    </defs>
  </svg>
  </div>`;

export function drawSpots(field,hunt,reveal){
  field.classList.toggle('caps',hunt.hill);
  field.replaceChildren();
  for(let i=0;i<hunt.count;i++){
    const spot=document.createElement('button');
    spot.type='button';
    spot.dataset.story='spot'+i;
    const tried=hunt.guesses.includes(i);
    spot.disabled=reveal || tried;
    spot.classList.toggle('picked',hunt.cursor===i);
    if(reveal && i===hunt.goal){
      spot.className='pipHere';
      spot.setAttribute('aria-label','Pip is here, spot '+(i+1));
      spot.innerHTML=petArt(0);
    }else{
      let label,art,number=i+1;
      if(hunt.hill){
        label='Mushroom '+number;
        art='<use href="#pip-cap"/>';
        spot.dataset.tone=i%2?'pink':'blue';
        if(tried && hunt.counting && i===hunt.guesses.at(-1)){
          number='?';
          label+=', counting';
        }else if(tried){
          const distance=hops(i,hunt.goal);
          number=distance+(distance===1?' hop':' hops');
          label+=', '+number;
          spot.className='measured';
        }
      }else{
        const [down,pink,song]=features(hunt,i);
        spot.dataset.tone=pink?'pink':'blue';
        label='Door '+number+', '+(down?'down':'up')+', '+spot.dataset.tone+', '+(song?'music':'apple');
        art='<use href="#pip-arch"/><use href="#pip-'+(song?'note':'apple')+'"/>';
        if(tried)number='×';
      }
      spot.setAttribute('aria-label',label);
      spot.innerHTML='<svg viewBox="0 0 110 '+(hunt.hill?78:112)+'" preserveAspectRatio="xMidYMax meet" aria-hidden="true">'+art+'</svg><b>'+number+'</b>';
    }
    field.append(spot);
  }
}
