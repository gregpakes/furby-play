import { need, thoughts, wish } from './progress.js';

// Keep the left-to-right order of the antennas. Pack overlapping bubbles
// in both directions and average the two layouts to share the displacement.
// The bounds reserve room for neighbours even at the edges of the screen.
export function spreadThoughts(row,width,size) {
  const gap=Math.ceil(2.05*size);
  row.sort((a,b)=>a.x-b.x);
  for (let i=0;i<row.length;i++) {
    const a=row[i];
    a.min=gap/2;
    a.right=a.x;
    for (let j=0;j<i;j++) {
      const b=row[j];
      if (Math.abs(a.y-b.y)>=gap) continue;
      a.min=Math.max(a.min,b.min+gap);
      a.right=Math.max(a.right,b.right+gap);
    }
  }
  for (let i=row.length-1;i>=0;i--) {
    const a=row[i];
    a.max=width-gap/2;
    a.left=a.x;
    for (let j=i+1;j<row.length;j++) {
      const b=row[j];
      if (Math.abs(a.y-b.y)>=gap) continue;
      a.max=Math.min(a.max,b.max-gap);
      a.left=Math.min(a.left,b.left-gap);
    }
    a.centre=Math.round(Math.min(a.max,Math.max(a.min,(a.left+a.right)/2)));
  }
}

export function thoughtBubbles(root) {
  const bar=root.querySelector('.meadowBar');
  const bubbles=[],visible=[];
  let size;
  return (anchors,width,height,cast)=>{
    visible.length=0;
    for (let i=0;i<Math.max(anchors.length,bubbles.length);i++) {
      const point=anchors[i],pet=cast[i]?.pet;
      const request=point && pet && (pet.sleep?'asleep':need(pet));
      let bubble=bubbles[i];
      if (!request) {
        if (bubble && !bubble.hidden) bubble.hidden=true;
        continue;
      }
      // A reunion can replace a guest or another resident mid-visit.
      if (!bubble) {
        bubble=bubbles[i]=document.createElement('span');
        bubble.className='meadowThought';
        bubble.setAttribute('role','img');
        root.insertBefore(bubble,bar);
      }
      if (bubble.hidden || bubble.dataset.need!==request || bubble.dataset.friend!==pet.name) {
        bubble.dataset.friend=pet.name;
        bubble.dataset.need=request;
        bubble.textContent=pet.sleep?'Zzz':thoughts[request];
        bubble.setAttribute('aria-label',pet.name+' · '+(pet.sleep?'Asleep':wish(pet)));
        bubble.hidden=false;
      }
      visible.push({bubble,x:Math.round(point.x),y:Math.round(point.y)});
    }
    if (!visible.length) return;
    const font=Math.round(Math.max(18,Math.min(30,.037*Math.min(width,height))));
    if (font!==size) {
      size=font;
      root.style.setProperty('--thought-size',size+'px');
    }
    spreadThoughts(visible,width,size);
    for (const {bubble,x,y,centre} of visible) {
      bubble.style.transform=`translate(${centre}px,${y}px) translate(-50%,-100%)`;
      bubble.style.setProperty('--tail',(x-centre)+'px');
    }
  };
}
