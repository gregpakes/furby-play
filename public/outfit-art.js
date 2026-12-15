// Portrait layers share the colours and pieces worn on the trail. The
// theatre sees the backs of hats and jackets, without lenses or shirt fronts.
const path=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;
const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const pair=shape=>shape+`<g transform="translate(180 0) scale(-1 1)">${shape}</g>`;
const white='#fff9ef',gold='#ffcf39',navy='#212046';
const bow=colour=>path('M90 137Q63 117 68 148Q80 150 90 139Q116 157 112 128Q102 126 90 137Z',colour)+dot(90,138,5,gold);
const daisy=dot(82,137,6,white)+dot(98,137,6,white)+dot(90,130,6,white)+dot(90,144,6,white)+dot(90,137,5,gold);

function headwear({hat,colour:c,detail:d},back) {
  const band=(colour)=>path('M55 34Q90 28 125 34L126 44Q90 39 54 44Z',colour);
  const brim=path('M38 43Q90 29 142 43Q145 54 90 47Q35 54 38 43Z',c);
  switch(hat) {
    case 'nightcap': return path('M56 38Q87-16 131 25L122 31L105 25L122 41Z',c)+band(d)+dot(129,28,9,white);
    case 'sailor': return path('M58 39Q29 6 90 9Q151 6 122 39Z',c)+band(navy)+(back?'':dot(90,37,6,gold));
    case 'phones':
    case 'muffs': return `<path d="M24 92C15 3 165 3 156 92" fill="none" stroke="${c}" stroke-width="11"/>`+
      pair(`<ellipse cx="24" cy="92" rx="15" ry="24" fill="${c}"/><ellipse cx="20" cy="91" rx="9" ry="17" fill="${d}"/>`);
    case 'visor':
    case 'cap': return (hat==='cap'?path('M54 40Q58 7 90 8T126 40Z',c):'')+band(c)+
      (back?'':path('M63 41Q142 27 146 47Q132 56 63 41Z',c)+dot(90,33,5,d));
    case 'safari':
    case 'cowboy':
    case 'straw': return path('M54 40Q58 6 90 10Q122 6 126 40Z',c)+band(d)+
      (hat==='cowboy'?path('M35 27Q90 56 145 27Q140 56 90 46Q40 56 35 27Z',c):brim)+
      (hat==='straw'&&!back?`<g transform="translate(56 -64) scale(.72)">${daisy}</g>`:'');
    case 'chef': return path('M62 45L59 32C30 31 49 1 73 14C79 0 101 0 107 14C131 1 150 31 121 32L118 45Z',white);
    case 'top': return path('M63 41L59 8H121L117 41Z',c)+band(d)+brim;
    case 'wizard': return path('M53 44L111 5L124 44Z',c)+band(d)+brim+dot(102,22,4,d);
    case 'tiara': return path('M57 42L50 13L75 29L90 6L105 29L130 13L123 42Z',d)+dot(90,33,8,'#12cbc4');
    case 'ribbon': return `<g transform="translate(40 -123) rotate(12 90 138)">${bow(c)}</g>`;
    case 'pilot': return band(navy)+(back?'':pair(`<circle cx="73" cy="29" r="15" stroke="${d}" stroke-width="5" fill="${navy}"/>`+dot(69,25,3,white)));
    case 'beret': return band(d)+path('M84 13L81 5L90 4L93 12C150 4 137 29 99 35S26 29 84 13Z',c);
    default:return '';
  }
}

function glasses({frames,colour:c}) {
  if(!frames)return '';
  const lens=frames==='goggles'?'<rect x="40" y="78" width="47" height="40" rx="12"/>':
    frames==='heart'?'<path d="M64 123C17 94 46 63 64 79C83 63 110 95 64 123Z"/>':
    '<circle cx="64" cy="98" r="23"/>';
  const point=frames==='cat'||frames==='mask'?path('M46 98Q32 85 32 71L57 78Z',c):'';
  return `<g fill="none" stroke-opacity="1" stroke="${c}" stroke-width="5">
    ${pair(point+lens+'<path d="M29 94L41 98"/>')}<path d="M86 96Q90 93 94 96"/></g>`+
    pair(dot(49,82,2,white));
}

function clothes({wear,colour:c,detail:d},back) {
  const collar=colour=>path('M22 113Q90 142 158 113L155 126Q90 154 25 126Z',colour);
  const jacket=path('M22 117Q90 148 158 117Q155 154 90 152T22 117Z',c);
  const pocket=path('M72 134H108V146Q90 154 72 146Z',d);
  switch(wear) {
    case 'bow': return back?'':bow(d);
    case 'tie': return collar(d)+(back?'':path('M74 133L90 154L106 133Z',d)+dot(90,134,6,d));
    case 'scarf':
    case 'moon': return collar(d)+(back?'':path('M109 133L121 157L134 151L122 128Z',d))+
      (wear==='moon'&&!back?dot(90,135,10,c)+dot(94,131,7,d):'');
    case 'flower': return back?'':pair(path('M90 142Q65 145 63 128Q85 126 90 142Z',d))+daisy;
    case 'note':
    case 'lei':
    case 'whistle': {
      const chain=Array.from({length:15},(_,i)=>{
        const x=(i-7)*9;
        return dot(90+x,136-x*x/191,wear==='lei'?7:4,wear==='lei'?[white,d,gold][i%3]:d);
      }).join('');
      if(back||wear==='lei')return chain;
      if(wear==='note')return path('M90 148V130L103 136V141L94 138V148Z',d)+dot(86,147,6,d)+chain;
      return chain+dot(90,143,9,c)+path('M96 138L111 135L112 142L96 145Z',c)+dot(90,143,3,white);
    }
    case 'float': return path('M22 113Q90 139 158 113Q182 124 156 137Q90 159 24 137Q-2 124 22 113Z',d)+
      pair(path('M46 121L62 124L59 146L43 143Z',white));
    case 'cape':
    case 'royal': return (back?path('M24 102H156L168 153H12Z',wear==='royal'?c:d):
      pair(path('M28 111L63 130L12 153Z',wear==='royal'?c:d)))+collar(wear==='royal'?white:d)+
      (back?'':dot(90,133,10,gold)+dot(90,133,6,wear==='royal'?'#12bead':c));
    case 'tutu': return path('M33 120Q90 146 147 120L166 144L141 142L130 153L112 147L90 156L68 147L50 153L39 142L14 144Z',d)+bow(c);
    default:
      if(back)return jacket;
      switch(wear) {
        case 'apron':
        case 'overalls':
        case 'paint': return jacket+pair(path('M53 120L63 123L78 144L67 144Z',navy)+dot(70,136,4,gold))+
          (wear==='overalls'?path('M72 134H108V146Q90 154 72 146Z',navy):pocket)+
          (wear==='paint'?dot(79,141,4,gold)+dot(90,139,4,c)+dot(101,142,4,'#28efda'):'');
        case 'tux': return jacket+path('M72 130H108L90 152Z',white)+bow(d);
        case 'dots': return jacket+pair(dot(44,133,4,d)+dot(68,142,4,d))+dot(90,144,4,d);
        case 'jersey': return jacket+pair(path('M55 129L62 131L68 148L61 146Z',d))+dot(90,141,4,navy);
        case 'pyjamas': return jacket+`<path d="M31 135Q90 153 149 135" stroke="${d}" stroke-width="3" fill="none"/>`+dot(90,138,4,d);
      }
  }
}

export function outfitArt(outfit,back=false) {
  return `<g class="costume" stroke="#351534" stroke-opacity=".38" stroke-width="2">
    ${clothes(outfit,back)}${headwear(outfit,back)}
    </g>${back?'':glasses(outfit)}`;
}
