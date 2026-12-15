import { friends, families } from './progress.js';
import { dirtLevel } from './cleanliness.js';
import { outfitArt } from './outfit-art.js';
import { outfits } from './outfits.js';
import { looks } from './looks.js';

// The family sets the ear shape. Each member has its own plumage.
const familyStyles=[];
for (const [row,family] of families.entries()) {
  for (const kind of family.kinds) familyStyles[kind]=row;
}

export function meadowAppearance(kind) {
  const family=familyStyles[kind];
  const name=friends[kind][0];
  return {...looks[name],identity:name,outfit:outfits[name],style:family??kind,nest:family!==undefined};
}

// Mirror the left ear and cheek. Paths stay inside the coat so multiple
// portraits on one page don't need unique SVG clip or gradient IDs.
const ears=[
  'M48 76Q8 64 9 16Q49 13 60 59Z',
  'M52 78Q10 83 5 44Q3 17 44 36L62 64Z',
  'M46 76Q15 65 22 7Q61 20 59 62Z',
  'M53 76Q12 74 7 28Q46 15 60 56Z',
  'M49 75C15 66 3 30 23 12Q49 12 60 61Z',
  'M51 76Q22 70 28 5Q66 30 57 63Z'
];
const tufts={
  sprout:'M90 49Q54 53 53 19Q79 13 89 36Q94 8 125 9Q124 44 90 49Z',
  puffs:'M64 47C46 38 57 17 75 24C80 2 107 5 108 24C130 21 132 47 111 48Z',
  fin:'M66 48Q68 22 108 9L103 24L126 19L108 49Z',
  sun:'M65 48L49 25L74 29L76 10L92 24L111 7L109 28L130 25L113 50Z',
  wings:'M90 48C60 48 50 11 63 10Q85 11 90 35Q97 8 119 10C131 13 115 48 90 48Z',
  flame:'M67 49Q54 36 61 17L78 30L93 6L103 33L119 19Q122 39 109 49Z',
  flower:'M90 42C66 62 49 30 71 28C58 4 89 5 90 19C99-3 125 12 109 28C134 34 109 60 90 42Z',
  crystal:'M70 47L54 26L60 16L79 28L90 5L101 28L120 16L126 26L110 47Z',
  tufts:'M59 50L49 16L76 36L94 23L107 35L131 16L120 51Z',
  crown:'M65 48L56 17L77 27L90 6L103 27L124 17L115 48Z'
};
const markings={
  leaves:'M28 93Q27 66 57 67Q51 87 28 93M50 63Q60 46 78 48Q74 65 50 63M26 106Q40 107 46 133Q25 126 26 106',
  spots:'M39 77a9 9 0 1 0 18 0a9 9 0 1 0-18 0M60 57a5 5 0 1 0 10 0a5 5 0 1 0-10 0M26 104a6 6 0 1 0 12 0a6 6 0 1 0-12 0M33 124a7 7 0 1 0 14 0a7 7 0 1 0-14 0',
  waves:'M30 84Q37 64 58 71T90 69V81Q70 89 56 82T30 84M25 111Q40 118 51 102V118L33 130Z',
  rays:'M30 85L41 66L76 92ZM51 57L64 50L78 84ZM25 107L69 103L30 124Z',
  diamonds:'M32 83L44 67L56 83L44 99ZM55 61L66 49L77 61L66 74ZM28 116L38 101L48 116L38 131Z',
  tiger:'M34 78L41 65L71 81ZM55 55L68 49L73 74ZM25 102L26 92L55 101ZM29 124L26 113L50 115Z',
  bands:'M32 80L42 65Q62 56 90 57V71Q53 70 32 80M26 100L90 92V111L26 118Z',
  scallops:'M29 89Q49 88 50 71Q71 76 76 61L90 65V46Q41 41 29 89M27 111Q49 130 58 100V135Q31 133 27 111',
  mask:'M32 104C27 84 54 66 73 78S85 113 66 120Q39 130 32 104',
  flames:'M64 140Q19 132 28 93L41 110Q33 78 57 62Q52 83 72 97Z'
};

function mirror(shape) {
  return shape+'<g transform="translate(180 0) scale(-1 1)">'+shape+'</g>';
}
const bodyPath='M90 40C40 40 28 66 22 99Q9 154 90 151Q171 154 158 99C152 66 140 40 90 40Z';

export function headArt({style,crest,trim,accent,outfit}) {
  const ear=ears[style];
  const inner=trim?`<path d="${ear}" transform="translate(11 14) scale(.69)" fill="${trim}" stroke="${accent}" stroke-width="3"/>`:'';
  return mirror(`<path d="${ear}"/>${inner}`)+
    (outfit?.coversCrest?'':`<path d="${tufts[crest]}" fill="${trim||'currentColor'}"/>`);
}

export function coatArt({pattern,ink}) {
  return `<g fill="${ink}">${mirror(`<path d="${markings[pattern]}"/>`)}</g>`;
}

export function silhouette(index) {
  const {style,crest}=meadowAppearance(index);
  return `<svg viewBox="0 0 180 178" aria-hidden="true" fill="currentColor">
    ${headArt({style,crest})}<path d="${bodyPath}"/>
    ${mirror('<ellipse cx="57" cy="148" rx="25" ry="13"/>')}
    <text x="90" y="125" fill="white" text-anchor="middle" font-size="85">?</text></svg>`;
}

// Keep eggs, instructions and sample drawings independent of the save.
export const petArt = (index,egg=false) => draw(index,egg,100);
export const residentArt = ({kind,clean}) => draw(kind,false,clean);
export const bathArt = ({kind,clean}) => draw(kind,false,clean,true);

function mud(clean) {
  const level=dirtLevel(clean);
  if (!level) return '';
  // A few spatters on the bib first, then the cheeks and forehead.
  const patch=(x,y,size,tilt,start)=>{
    const amount=Math.min(1,Math.max(0,(level-start)/.55));
    if (!amount) return '';
    return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${size*(.48+.52*amount)})" opacity="${.94*amount}">
      <path fill="#794128" d="M-12 1Q-15-7-6-6Q-3-13 4-8Q10-9 10-3Q17 1 9 6Q4 12-4 7Q-14 9-12 1"/>
      <path fill="#a96136" d="M-10 0Q-10-5-4-4Q0-11 5-5Q11-5 9 1Q6 5 1 3Q-7 9-10 0"/>
      <path d="M-5-1L-2-3" stroke="#e8a667" stroke-width="2" stroke-linecap="round"/>
      <circle cx="15" cy="-7" r="3"/><circle cx="-16" cy="6" r="2"/><circle cx="10" cy="10" r="1.9"/>
    </g>`;
  };
  return `<g class="mud" fill="#8c4c2b">
    ${patch(53,127,.92,22,0)}${patch(130,78,.82,-28,.12)}
    ${patch(108,138,.82,-9,.26)}${patch(40,84,.67,30,.45)}
    ${patch(135,120,.88,-38,.54)}${patch(71,62,.62,6,.65)}
  </g>`;
}

function draw(index,egg,clean,bathing=false) {
  const look=meadowAppearance(index);
  if(bathing)look.outfit=null;
  const {coat,accent,iris,trim,nest,outfit}=look;
  const body = egg ? `<path d="M90 15C39 15 5 153 90 153S141 15 90 15" fill="${coat}" stroke="${accent}" stroke-width="5"/>
    <path d="M39 94L60 78L90 94L117 78L141 94" stroke="${trim}" stroke-width="10" fill="none"/>
    <g fill="white"><circle cx="81" cy="49" r="10"/><circle cx="68" cy="119" r="7"/><circle cx="110" cy="113" r="11"/></g>` :
  `<g stroke="${accent}" stroke-width="4" fill="${coat}">
      ${headArt(look)}
      ${mirror(`<ellipse cx="57" cy="148" rx="25" ry="13" fill="${trim}"/>`)}
      <path d="${bodyPath}"/>
    </g>
    ${coatArt(look)}
    <path d="M43 119Q47 88 67 91L90 99L113 91Q133 88 137 119C137 157 43 157 43 119" fill="#fff8df"/>
    ${nest?`<path d="M90 46L95 56L106 58L98 66L100 77L90 72L80 77L82 66L74 58L85 56Z" fill="#ffe459" stroke="${accent}" stroke-width="3"/>`:''}
    <g class="eyes">${mirror(`
      <circle cx="64" cy="98" r="20" fill="#fff" stroke="${accent}" stroke-width="5"/>
      <circle cx="65" cy="99" r="13" fill="${iris}" stroke="#392346" stroke-width="2"/>
      <circle cx="65" cy="97" r="9" fill="#2a193c"/>`)}
      <g fill="white"><circle cx="61" cy="93" r="4"/><circle cx="111" cy="93" r="4"/></g></g>
    <path fill="#70243f" d="M78 109Q90 101 102 109Q99 128 90 128Q81 128 78 109"/>
    <path d="M83 120Q90 114 97 120Q90 130 83 120" fill="#ff7891"/>
    <path d="M78 109Q90 95 102 109Q90 120 78 109" fill="#ffcb39" stroke="#de751d" stroke-width="2"/>
    <g fill="#ff969f">${mirror('<ellipse cx="49" cy="122" rx="8" ry="4"/>')}</g>
    ${outfit?outfitArt(outfit):''}${mud(clean)}`;
  return `<svg viewBox="0 0 180 178" aria-hidden="true" stroke-linejoin="round"><ellipse cx="90" cy="155" rx="72" ry="12" fill="#204869" opacity=".16"/>${body}</svg>`;
}
