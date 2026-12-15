import {clamp,trail} from './trail.js';
import { friendshipLevel, signatureMove } from '../public/progress.js';

// A spectator responds to what the performer is doing. When asked what
// to play next, the same spectator answers with their own favourite thing.
const lines={
  Pip:       ['Read it aloud!', 'listen', 'Story time!'],
  Mochi:     ['Shhh…', 'sleep', 'Nap race!'],
  Fin:       ['Land ahoy!', 'wonder', 'Treasure hunt!'],
  Sunny:     ['Over here!', 'cheer', 'Beach ball!'],
  Plum:      ['My jam!', 'groove', 'Dance party!'],
  Pepper:    ['Home run!', 'cheer', 'Let’s play catch!'],
  Pebble:    ['What’s that?', 'listen', 'Hide and seek!'],
  Honey:     ['Save me one!', 'wonder', 'Bake a cake!'],
  Frost:     ['What a jump!', 'cheer', 'Snowball fight!'],
  Cloud:     ['Bless you!', 'giggle', 'Catch snowflakes!'],
  Buttercup: ['Smells lovely!', 'listen', 'Pick daisies!'],
  Lagoon:    ['Pop! Pop!', 'giggle', 'Dive for pearls!'],
  Dusk:      ['How?!', 'wonder', 'Pick a card!'],
  Maple:     ['Yeehaw!', 'groove', 'A barn dance!'],
  Mint:      ['Love you too!', 'giggle', 'Group hug!'],
  Misty:     ['More magic!', 'wonder', 'Cast a spell!'],
  Marigold:  ['Your Majesty!', 'bow', 'A royal ball!'],
  Skye:      ['Up you go!', 'cheer', 'Fly to the moon!'],
  Moon:      ['Made a wish!', 'wonder', 'Count the stars!'],
  Saffron:   ['Bravo!', 'groove', 'Ballet!'],
  Snow:      ['Encore!', 'groove', 'Start a band!'],
  Ash:       ['Uh-oh!', 'giggle', 'Build a robot!'],
  Peach:     ['Love the colours!', 'listen', 'Paint a rainbow!'],
  Splash:    ['Aye aye!', 'bow', 'Pool party!'],
  Poppy:     ['Nice twirl!', 'groove', 'Spin with me!'],
  Ripple:    ['Pop! Pop!', 'giggle', 'Blow bubbles!']
};
const prompts=['What’s next?', 'Pick a game!', 'Got a plan?'];
const ease=x=>{const k=clamp(x,0,1);return k*k*(3-2*k);};
const pulse=x=>Math.sin(Math.PI*clamp(x,0,1));
const wave=(t,beats)=>Math.sin(2*Math.PI*beats*t);

function watch(style,t) {
  const response=pulse((t-.28)/.72);
  switch(style) {
    case 'sleep':return {blink:response,lean:.32*response,ears:.49*response};
    case 'bow':return {blink:response,pitch:.56*response,squish:.16*response};
    case 'groove':return {lean:.28*wave(t,3),bounce:.14*wave(t,3)**2,ears:.27*wave(t,3)};
    case 'cheer':return {bounce:.29*wave(response*.5,1)**2,ears:-.37*response,glow:response};
    case 'wonder':return {pitch:-.36*response,eyes:.16*response,ears:-.24*response,glow:1.5*response};
    case 'giggle':return {pitch:.19*wave(t,5)*response,blink:response,squish:.13*wave(t,4)**2};
    default:return {lean:.21*response,pitch:.26*response,ears:-.22*response};
  }
}

// Sample both faces and the shared prop from one clock. No trail coordinates,
// care events or save data are changed by the rendering pass.
export function together(scene,kit) {
  const ball=kit.group(scene);
  ball.name='catch ball';
  ball.visible=false;
  kit.assemble(ball,add=>{
    add(kit.egg,0xff3873,0,0,0,1);
    add(kit.ring,0xffe241,0,0,0,1,1,1,0,0,Math.PI/2);
    for(const side of [-1,1]){
      add(kit.round,0xffdc42,0,side*.78,0,.65,.29,.65);
      add(kit.star,0xfff6be,0,0,side*.94,.53,.53,.46,0,side<0?Math.PI:0);
    }
  });
  const sparkle=kit.group(ball);
  kit.assemble(sparkle,add=>{
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5;
      add(kit.star,0xfff483,1.55*Math.cos(angle),1.55*Math.sin(angle),.25,.27,.27,.27);
    }
  });
  function toss(first,second,t,weight) {
    // Three short parabolic passes. Keep the endpoints just in front of
    // each beak, including when the path slopes away from the camera.
    const path=clamp((t-.12)/.76,0,1)*3;
    const leg=Math.min(2,Math.floor(path)),u=path-leg;
    const fraction=leg===1?1-u:u,height=4*u*(1-u);
    const dx=second.x-first.x;
    const z=trail(first.x)+first.d,dz=trail(second.x)+second.d-z;
    const along=fraction+(1-2*fraction)*.60/Math.hypot(dx,dz);
    ball.position.set(first.x+dx*along,first.y+(second.y-first.y)*along+.82+height*1.12,z+dz*along+.52);
    ball.rotation.set(.4,1.4*path,-Math.sign(dx)*fraction*6.28);
    ball.scale.setScalar(.214*weight);
    ball.visible=weight>0;
    return [fraction,1-fraction].map(distance=>{
      const contact=1-ease(distance*4);
      return {eyes:.18*height,ears:.3*contact-.18*height,pitch:.29*contact-.27*height,
        mouth:.58*contact,squish:.12*contact,bounce:.105*pulse(distance*3)};
    });
  }
  return (pair,members,cast)=>{
    ball.visible=false;
    if(!pair)return;
    const {kind,a,b,age,duration}=pair,t=age/duration;
    const weight=ease(age*4)*ease((duration-age)*4);
    const poses=[];
    let speech;
    function say(i,line,from,to) {
      if(t<from || t>=to)return;
      const u=(t-from)/(to-from);
      speech={speaker:i,listener:i===a?b:a,line};
      poses[i].mouth=.23+.51*Math.abs(wave(u,3));
    }
    if(pair.participants && kind!=='catch'){
      for(const [n,i] of pair.participants.entries()){
        const beat=wave(t-n*.035,3);
        const side=Math.sign(members[a].p.x-members[i].p.x);
        poses[i]=kind==='hug'?
          {lean:-side*.32*pulse(t),squish:.12*pulse(t),blink:pulse(t),glow:pulse(t)*2,ears:.4*pulse(t)}:
          {lean:.32*beat,kick:beat,bounce:.24*beat**2,ears:.3*beat,glow:beat**2,turn:.32*beat};
      }
      if(pair.invitation)say(a,kind==='hug'?'Group hug!':'Dance party!',.05,.65);
    } else if(kind==='watch'){
      const [line,style]=lines[cast[a].identity];
      poses[b]=watch(style,t);
      say(b,line,style==='sleep'?.23:.39,.99);
    } else if(kind==='catch'){
      const first=members[a].p;
      const other=members[b]?.p ?? {...first,x:first.x+1.2};
      const leader=cast?.[a].pet;
      sparkle.visible=!!leader && signatureMove(leader.kind)==='catch' && leader.moves.catch>=3;
      sparkle.rotation.z=t*6;
      sparkle.scale.setScalar(1+.16*wave(t,6));
      const [thrower,receiver]=toss(first,other,t,weight);
      poses[a]=thrower;
      if(b>=0)poses[b]=receiver;
    } else if(kind==='chat'){
      const nod=.16*wave(t,3);
      poses[a]={pitch:t<.5?nod:.12+nod,lean:.15,ears:-.21*wave(t,2)};
      poses[b]={pitch:t<.5?.12-nod:-nod,lean:-.14,ears:.21*wave(t,2),bounce:.16*pulse((t-.5)*4)};
      const caring=(i,j)=>cast[j].pet?.sick && cast[i].pet && friendshipLevel(cast[i].pet)>=2;
      say(a,caring(a,b)?'Here for you!':prompts[pair.round%prompts.length],.04,.47);
      say(b,caring(b,a)?'Feel better soon!':lines[cast[b].identity][2],.52,.98);
    } else {
      // The second dancer copies the first half a beat later.
      for(const i of [a,b]){
        const beat=wave(Math.max(0,t-(i===a?0:.074)),3);
        poses[i]={lean:.29*beat,kick:beat,bounce:.21*beat**2,ears:.29*beat,glow:beat**2,turn:.26*beat};
      }
      say(a,'Copy me!',.035,.38);
      say(b,'Ta-da!',.63,.98);
    }
    for(const i of pair.participants ?? [a,b]){
      const pose=poses[i];
      if(!pose)continue;
      for(const key in pose)pose[key]*=weight;
      pose.weight=weight;
    }
    return {poses,speech};
  };
}
