// The sign and its hit target are HTML. The illustration shares a baseline
// across the map and the detail view.
const drawings = {
  tree:`<path fill="#bf764c" stroke="#935343" d="M88 124Q98 97 72 71L90 62L103 79L122 55L131 68Q103 98 118 124Z"/>
    <path fill="#179871" stroke="#118067" d="M37 57Q23 18 76 21C98-10 147 8 146 37C199 54 165 116 123 95Q99 113 71 95C21 115 3 73 37 57"/>
    <path fill="#63d766" d="M37 57Q23 18 76 21C98-10 147 8 146 37Q171 44 168 62Q146 81 125 64Q95 94 71 70Q57 85 28 75Z"/>
    <path d="M51 43Q60 30 78 34" stroke="#beff79" stroke-width="8"/>
    ${[[52,70],[103,44],[141,70]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M0 0l4-18" stroke="#833d41"/><path d="M0-11C-26-22-20 21 0 15C21 21 24-23 0-11" fill="#ff5266" stroke="#c42b51"/><circle cx="-7" cy="-4" r="4" fill="#fff4ce"/></g>`).join('')}`,
  flying:`<path d="M57 62L77 107H126L145 62" fill="none" stroke="#78405a"/>
    <path d="M66 95H134Q132 132 83 119Z" stroke="#985236" fill="#ffae50"/>
    <path d="M47 46L13 21L18 54L10 73L58 60" fill="#ee5b62" stroke="#ae3d58"/>
    <ellipse cx="105" cy="49" rx="75" ry="42" fill="#ff675d" stroke="#b84b59"/>
    <path d="M105 9Q61 45 104 89Q78 88 65 81Q36 47 70 15M127 11Q169 52 127 88L144 84Q182 50 147 16" fill="#fff2ba"/>
    <path d="M33 55Q94 93 178 47Q172 89 102 90Q47 89 33 55" fill="#b23864" opacity=".28"/>
    <path d="M70 27q18-11 42-10" stroke="#fff" opacity=".8" stroke-width="7"/>
    <path d="M90 105h3m14 0h3" stroke="#893f4c" stroke-width="8"/>`,
  dance:`<path d="M41 64H159V119H41Z" fill="#ffbf77" stroke="#854376"/>
    <path d="M76 121V94a24 24 0 0 1 48 0v27" fill="#77387f"/>
    <path d="M22 72Q12 60 65 30Q99 9 138 30Q182 53 178 72Z" fill="#f66296" stroke="#a03979"/>
    <path d="M66 32Q98 14 136 32L163 51Q86 36 32 58Z" fill="#ff96b5"/>
    <path d="M28 67H172" stroke="#ffeb91" stroke-width="9" stroke-dasharray="1 15"/>
    <path d="M95 37V11L121 6V30" stroke="#663086" fill="none" stroke-width="7"/><g fill="#69318c"><ellipse cx="87" cy="36" rx="11" ry="8"/><ellipse cx="113" cy="30" rx="11" ry="8"/></g>
    <path d="M53 78V115M147 78V115" stroke="#ffefbb" stroke-width="9"/>`,
  bloom:`${[[-43,24,.72],[40,26,.75],[0,-3,1]].map(([x,y,s])=>`<g transform="translate(${100+x} ${y}) scale(${s})">
    <path d="M0 122V68M0 116Q-38 118-40 88Q-10 86 0 116Q11 88 40 91Q35 117 0 116" fill="#48c97b" stroke="#1f9e70"/>
    <path d="M0 54V28M0 54L25 45M0 54L14 75M0 54L-14 75M0 54L-25 45" stroke="#fffafd" stroke-width="38"/>
    <circle cy="54" r="22" fill="#5cd7ff" stroke="#3da0dc"/><circle cx="-7" cy="45" r="7" fill="white"/></g>`).join('')}
    <g stroke="#fff" fill="#8cefff"><circle cx="34" cy="32" r="9"/><circle cx="155" cy="20" r="14"/><circle cx="179" cy="43" r="5"/></g>`,
  gems:`${[[64,6,-27,'#ff88ce'],[135,9,28,'#52deec'],[96,-7,3,'#b98cff']].map(([x,y,r,c])=>`<g transform="translate(${x} ${y}) rotate(${r} 0 112)">
    <path d="M-21 116L-31 57L0 17L31 57L21 116Z" fill="${c}" stroke="#6555b6"/>
    <path d="M-29 57L0 20L-10 62L-6 116H-18Z" fill="white" opacity=".6"/>
    <path d="M29 57L11 62L7 116H19Z" fill="#5e2caa" opacity=".35"/></g>`).join('')}
    <path d="M102 80C78 63 82 97 104 102C128 79 115 68 102 80" fill="#fff"/>`,
  fishing:`<path d="M40 72H137V120H40Z" fill="#ffe69a" stroke="#a35b44"/>
    <path d="M64 115V93Q63 71 86 84V115" fill="#bd6051"/>
    <path d="M20 74L59 27H116L156 74Z" fill="#ef7746" stroke="#ad4e47"/>
    <path d="M39 61H138M51 46H123" stroke="#ffbb6c" stroke-width="6"/>
    <circle cx="112" cy="94" r="12" fill="#5ad7f3" stroke="#98614c"/>
    <path d="M16 115H186M31 107V128M169 107V128" stroke="#8c5441" stroke-width="13"/>
    <path d="M16 111H186" stroke="#ecac66" stroke-width="8"/>
    <path d="M59 33Q184-28 177 72" fill="none" stroke="#6a4852"/>
    <path d="M182 86L157 97V67L182 78" fill="#ff7254"/><ellipse cx="181" cy="82" rx="16" ry="11" fill="#ff9a56"/><circle cx="189" cy="80" r="3" fill="#372754"/>`,
  diving:`<path d="M101 69V27Q101 17 123 17" stroke="#456a95" stroke-width="17" fill="none"/>
    <path d="M98 45V28Q98 16 121 14" stroke="#9bddff" stroke-width="6" fill="none"/>
    <path d="M62 80L19 49V110L60 90" stroke="#b14a3f" fill="#f86f52"/>
    <rect x="73" y="37" width="58" height="50" rx="14" fill="#ff8533" stroke="#bf5e3a"/>
    <rect x="39" y="51" width="145" height="70" rx="35" fill="#ffdb54" stroke="#c5783d"/>
    <path d="M48 99H176Q166 120 146 119H77Q57 119 48 99" fill="#ffa03a"/>
    ${[80,139].map(x=>`<circle cx="${x}" cy="84" r="22" fill="#59c4ef" stroke="#465882" stroke-width="7"/><circle cx="${x-6}" cy="78" r="7" fill="white"/>`).join('')}
    <path d="M19 120H87M114 122H175" stroke="#efffff" stroke-width="7"/>`
};
export function landmark(id) {
  return `<svg viewBox="0 0 200 140" aria-hidden="true" stroke-linejoin="round" stroke-width="4">
    <ellipse cx="100" cy="121" rx="85" ry="12" fill="#277565" opacity=".28"/>${drawings[id]}</svg>`;
}
