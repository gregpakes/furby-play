import { friends, families } from './progress.js';

// All drawings use fixed palettes and shapes. Player names stay in text nodes.
export const crests = [
  '<path d="M90 49Q41 52 40 16Q78 8 90 40Q93 7 133 8Q143 39 90 49Z"/>',
  '<path d="M48 81C-24 82 16-1 69 53M132 81C204 82 164-1 111 53"/>',
  '<path d="M72 52Q72 23 115 9L111 25L130 19L113 52M34 82Q2 66 9 111L33 124M146 82Q178 66 171 111L147 124"/>',
  '<path d="M54 55L49 28L73 35L90 9L107 35L131 28L126 55Z"/>',
  '<path d="M44 59Q52 12 26 8Q-1 17 23 36Q43 24 44 59M136 59Q128 12 154 8Q181 17 157 36Q137 24 136 59"/>',
  '<path d="M65 55Q48 36 59 20L78 30L92 6L106 33L129 19L119 57Z"/>'
];
// Each trio of nest friends has a shared silhouette and a tier colour.
const familyStyles=[];
for (const [row,family] of families.entries()) {
  for (const kind of family.kinds) {
    crests[kind]=crests[row];
    familyStyles[kind]=row;
  }
}

export function meadowAppearance(kind) {
  const [coat,accent]=friends[kind].slice(4);
  const family=familyStyles[kind];
  return {coat,accent,style:family??kind,nest:family!==undefined};
}

function outline(index) {
  return `${crests[index]}
    <ellipse cx="57" cy="148" rx="25" ry="13"/><ellipse cx="123" cy="148" rx="25" ry="13"/>
    <path d="M90 40C40 40 28 66 22 99Q9 154 90 151Q171 154 158 99C152 66 140 40 90 40Z"/>`;
}

export function silhouette(index) {
  return `<svg viewBox="0 0 180 178" aria-hidden="true" fill="currentColor">${outline(index)}
    <text x="90" y="125" fill="white" text-anchor="middle" font-size="85">?</text></svg>`;
}

export function petArt(index, egg = false) {
  const [, , , , colour, shade] = friends[index];
  const body = egg ? `<path d="M90 15C39 15 5 153 90 153S141 15 90 15" fill="${colour}" stroke="${shade}" stroke-width="5"/>
    <path d="M39 94L60 78L90 94L117 78L141 94" stroke="#fff8dc" stroke-width="10" fill="none"/>
    <g fill="white"><circle cx="81" cy="49" r="10"/><circle cx="68" cy="119" r="7"/><circle cx="110" cy="113" r="11"/></g>` :
  `<g stroke="${shade}" stroke-width="4" fill="${colour}">
    ${outline(index)}
    </g>
    <path d="M35 112Q41 81 66 86L90 92L114 86Q139 81 145 112C152 159 28 159 35 112" fill="#fff8df"/>
    ${index<6?'':`<path d="M90 49L95 59L106 61L98 69L100 80L90 75L80 80L82 69L74 61L85 59Z" fill="#fff9ce" stroke="${shade}" stroke-width="3"/>`}
    <path d="M51 66Q58 58 69 57" stroke="white" stroke-width="7" opacity=".55" fill="none" stroke-linecap="round"/>
    <g class="eyes" fill="#402654"><ellipse cx="64" cy="99" rx="9" ry="12"/><ellipse cx="116" cy="99" rx="9" ry="12"/>
    <g fill="white"><circle cx="61" cy="95" r="3.5"/><circle cx="113" cy="95" r="3.5"/></g></g>
    <path fill="#402654" d="M79 109Q90 113 101 109Q101 125 90 125Q79 125 79 109"/>
    <path d="M83 119Q90 113 97 119Q90 129 83 119" fill="#f58091"/>
    <g fill="#ff9f9d"><ellipse cx="47" cy="114" rx="9" ry="5"/><ellipse cx="133" cy="114" rx="9" ry="5"/></g>`;
  return `<svg viewBox="0 0 180 178" aria-hidden="true" stroke-linejoin="round"><ellipse cx="90" cy="155" rx="72" ry="12" fill="#204869" opacity=".16"/>${body}</svg>`;
}
