// Draw the mess once. Erase a continuous path, measuring coverage on a
// sparse grid so a quick swipe counts even between two pointer samples.
export function wipeGame(surface,done,sound,signal) {
  const size=600;
  let ctx,points,needed,drag;
  function clear(){
    surface.replaceChildren();
    drag=ctx=null;
  }
  function start(dish){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    canvas.setAttribute('aria-hidden','true');
    surface.append(canvas);
    ctx=canvas.getContext('2d');
    const cold=dish==='iceCream',fruit=dish==='melon';
    for(let i=0;i<36;i++) {
      const a=i*2.4,r=Math.sqrt(i)*37;
      const x=300+Math.cos(a)*r,y=300+Math.sin(a)*r*.77;
      const radius=fruit?56+24*Math.sin(i*5):98;
      const fill=ctx.createRadialGradient(x,y,0,x,y,radius);
      fill.addColorStop(0,fruit?'#ff606e':cold?'#d1faffed':'#fffce1d4');
      fill.addColorStop(fruit?.85:.43,fruit?'#f5335b':cold?'#8bdefcca':'#fffef9b8');
      fill.addColorStop(1,fruit?'#ff747900':cold?'#acdcff00':'#fff7f000');
      ctx.fillStyle=fill;
      ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
    for(let i=0;i<24;i++) {
      const x=300+232*Math.sin(2.41*i)*Math.sqrt(i/24),y=300+179*Math.cos(2.41*i)*Math.sqrt(i/24);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(i*1.25);
      ctx.fillStyle=fruit?'#631b40':'#ffffff9e';
      ctx.strokeStyle='#ffffffbf';
      ctx.lineWidth=4;
      ctx.lineCap='round';
      if(cold) {
        for(let j=0;j<6;j++) {
          ctx.rotate(Math.PI/3);
          ctx.beginPath();
          ctx.moveTo(0,0);ctx.lineTo(0,27);
          ctx.moveTo(-8,15);ctx.lineTo(0,21);ctx.lineTo(8,15);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.ellipse(0,0,fruit?5:8,fruit?11:12,0,0,2*Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(4,-18,5,11,0,0,Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }
    points=[];
    // Read the painted area once. Transparent gaps between splats never count.
    const pixels=ctx.getImageData(0,0,size,size).data;
    for(let y=5;y<size;y+=10)for(let x=5;x<size;x+=10)
      if(pixels[(y*size+x)*4+3]>90)points.push({x,y});
    needed=points.length*(dish==='soup'?.5:.32);
    ctx.globalCompositeOperation='destination-out';
    ctx.lineWidth=134;
    ctx.lineCap='round';
  }
  function erase(from,to) {
    if(!ctx)return;
    ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x+.01,to.y);ctx.stroke();
    const dx=to.x-from.x,dy=to.y-from.y;
    const length=dx*dx+dy*dy||1;
    points=points.filter(p=>{
      const x=p.x-from.x,y=p.y-from.y;
      const t=Math.min(1,Math.max(0,(x*dx+y*dy)/length));
      return (x-t*dx)**2+(y-t*dy)**2>67**2;
    });
    if(points.length<=needed)done();
  }
  function point(e) {
    const rect=surface.getBoundingClientRect();
    return {id:e.pointerId,x:(e.clientX-rect.left)*size/rect.width,y:(e.clientY-rect.top)*size/rect.height};
  }
  surface.addEventListener('pointerdown',e=>{
    if(!ctx || e.button!==0 || !e.isPrimary)return;
    surface.setPointerCapture(e.pointerId);
    drag=point(e);
    sound.cue('wipe');
    erase(drag,drag);
  },{signal});
  surface.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const from=drag;
    drag=point(e);
    erase(from,drag);
  },{signal});
  surface.addEventListener('lostpointercapture',()=>{drag=null;},{signal});
  return {clear,start,assist(){
    // Keyboard and tap alternative. Clear one remaining strip per press.
    const y=points[Math.floor(points.length/2)].y;
    sound.cue('wipe');
    erase({x:0,y},{x:size,y});
  }};
}
