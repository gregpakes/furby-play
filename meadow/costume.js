import * as T from 'three';

// The curved hem follows the fleece. A straight cylinder would swallow the
// feet and cut into the sides when the body leans towards the camera.
function jacket() {
  const mesh=new T.CylinderGeometry(1,1,1,40,8,true);
  const p=mesh.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=.5-p.getY(i),r=.732-.04*t-.272*t*t;
    p.setXYZ(i,r*p.getX(i),-.206-.41*t,r*.962*p.getZ(i));
  }
  mesh.computeVertexNormals();
  return mesh;
}

// Pleats flare out behind the feet and dip between the folds at the hem.
function cape() {
  const mesh=new T.CylinderGeometry(1,1,1,48,8,true,1.06,Math.PI*2-2.12);
  const p=mesh.attributes.position;
  for(let i=0;i<p.count;i++) {
    const t=.5-p.getY(i),x=p.getX(i),z=p.getZ(i);
    const fold=Math.cos(12*Math.atan2(x,z));
    const r=.688+t*(.174+.052*fold);
    p.setXYZ(i,r*x,-.191-t*(.462+.034*fold),r*z-.136*t);
  }
  mesh.computeVertexNormals();
  return mesh;
}

function frame(kind) {
  const shape=new T.TorusGeometry(1,.117,8,48);
  const p=shape.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i);
    if(kind==='heart')p.setY(i,y+.08-.29*Math.exp(-9*x*x)-.22*Math.max(0,-y)**3);
    if(kind==='goggles')p.setXYZ(i,x*(1+.32*y*y),y*(1+.32*x*x),p.getZ(i));
  }
  shape.computeVertexNormals();
  return shape;
}

const gold=0xffcf39,white=0xfff9e9,navy=0x182242,red=0xf63152;
const halfPi=Math.PI/2;

// Build once alongside the other shared shapes. Each costume is assembled
// in body space, with a single instanced draw per shape for all its details.
export function tailoring({egg,round,leaf,cone,group,assemble}) {
  const band=new T.TorusGeometry(1,.152,8,40);
  const cloak=cape(),shirt=jacket(),tube=new T.CylinderGeometry(1,1,1,32);
  const frames={round:frame('round'),heart:frame('heart'),goggles:frame('goggles')};

  return function dress(body,{colour:c,detail:d,hat,frames:specs,wear}) {
    const costume=group(body);
    costume.name='costume';
    assemble(costume,add=>{
      const bead=(colour,x,y,z,r)=>add(round,colour,x,y,z,r);
      const brim=(colour,width,height=.527)=>add(egg,colour,0,height,.055,width,.055,width*.87);
      const bow=(colour,x,y,z,size)=>{
        for(const s of [-1,1])
          add(leaf,colour,x+s*size,y,z,size*.94,size*1.24,size*.59,-s*1.35);
        bead(gold,x,y,z+.04,size*.62);
      };
      const flower=(x,y,z,r)=>{
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4;
          bead(white,x+r*Math.sin(a),y+r*Math.cos(a),z,r*.76);
        }
        bead(gold,x,y,z+r*.55,r*.84);
      };
      switch(hat) {
        case 'nightcap':
        case 'wizard':
          add(cone,c,.046,.714,.081,.419,.452,.401,-.204);
          brim(hat==='wizard'?c:d,hat==='wizard'?.54:.423,.532);
          add(tube,d,0,.557,.06,.408,.081,.397);
          if(hat==='nightcap') {
            add(leaf,c,.236,.828,.097,.113,.237,.125,-1.96);
            bead(white,.461,.74,.08,.097);
          } else bead(d,.138,.78,.219,.052);
          break;
        case 'chef':
          add(tube,white,0,.602,.067,.341,.194,.337);
          for(const s of [-1,1])add(egg,white,s*.221,.764,.08,.179,.153,.26);
          add(egg,white,0,.764,.22,.211,.174,.26);
          break;
        case 'top':
          brim(c,.48);
          add(tube,c,0,.689,.045,.295,.295,.283);
          add(tube,d,0,.644,.045,.304,.09,.29);
          add(tube,c,0,.837,.045,.312,.039,.3);
          break;
        case 'sailor':
          add(egg,c,0,.636,0,.372,.156,.338);
          add(tube,navy,0,.565,0,.391,.127,.39);
          bead(gold,0,.572,.397,.059);
          break;
        case 'straw':
        case 'cowboy':
        case 'safari':
          brim(c,hat==='straw'?.615:.547);
          add(egg,c,0,.632,.02,.357,hat==='cowboy'?.219:.163,.35);
          add(tube,d,0,.591,.02,.365,.074,.355);
          if(hat==='straw')flower(.307,.651,.235,.076);
          if(hat==='cowboy')for(const s of [-1,1])
            add(egg,c,s*.44,.625,.04,.17,.044,.33,s*.46);
          break;
        case 'cap':
        case 'visor':
          if(hat==='cap'){
            add(egg,c,0,.592,.039,.391,.211,.39);
            bead(d,0,.793,.039,.044);
          }
          add(tube,c,0,.586,.04,.399,.102,.394);
          add(egg,c,.105,.543,.388,.401,.036,.237,-.055,-.21);
          add(egg,d,0,.644,.417,.068,.065,.02);
          break;
        case 'beret':
          add(egg,c,-.066,.643,.056,.44,.149,.38,.21);
          add(tube,c,-.118,.812,.077,.039,.12,.039,.23);
          add(tube,d,0,.551,.06,.367,.107,.355);
          break;
        case 'tiara':
          brim(d,.375,.549);
          for(const s of [-1,0,1]){
            add(cone,d,s*.192,.663,.192,.136,s?.252:.369,.122,-s*.4);
            bead(d,s*.238,s?.795:.85,.192,.041);
          }
          bead(0x14d8ca,0,.627,.307,.077);
          break;
        case 'phones':
        case 'muffs':
          add(band,c,0,.125,.01,.676,.609,.48);
          for(const s of [-1,1]){
            add(egg,c,s*.678,.079,.122,.156,.254,.23);
            add(egg,d,s*.714,.088,.195,.123,.195,.177);
          }
          break;
        case 'ribbon':
          bow(c,.259,.596,.304,.128);
          break;
        case 'pilot':
          add(tube,navy,0,.562,.044,.44,.109,.41);
          for(const s of [-1,1]){
            add(round,navy,s*.164,.603,.38,.16,.144,.076,0,s*.32);
            add(band,d,s*.164,.608,.423,.136,.125,.158,0,s*.32,-.24);
            bead(white,s*.161-.03,.656,.462,.028);
          }
          break;
      }

      if(specs) {
        const rim=frames[specs]||frames.round;
        for(const s of [-1,1]){
          add(rim,c,s*.263,.131,.636,.237,specs==='goggles'?.201:.226,.244,0,s*.32,-.22);
          add(egg,c,s*.543,.142,.441,.035,.036,.162,0,-s*.29);
          if(specs==='cat'||specs==='mask')
            add(leaf,c,s*.465,.279,.573,.071,.139,.044,-s*.79,s*.32);
          if(specs!=='mask')bead(white,s*.384,.316,.589,.024);
        }
        add(egg,c,0,.128,.727,.078,.032,.031);
      }

      // Scarves and necklaces leave the bib visible. Jackets have a curved
      // collar and a hem, with contrasting buttons, lapels or straps.
      const collar=colour=>add(band,colour,0,-.224,0,.633,.614,.496,0,0,halfPi+.105);
      switch(wear) {
        case 'bow': bow(d,0,-.318,.674,.122);break;
        case 'tie':
          collar(d);
          add(cone,d,0,-.405,.607,.174,.302,.084,Math.PI,0,.32);
          bead(d,0,-.292,.685,.083);
          break;
        case 'scarf':
        case 'moon':
          collar(d);
          add(band,d,0,-.312,0,.607,.589,.477,0,0,halfPi+.087);
          add(leaf,d,.318,-.457,.533,.094,.231,.049,.32,0,.32);
          if(wear==='moon'){
            bead(c,0,-.335,.674,.099);
            bead(d,.042,-.297,.712,.075);
          } else add(band,white,0,-.269,0,.629,.609,.125,0,0,halfPi+.095);
          break;
        case 'float':
          add(band,d,0,-.377,0,.724,.694,.799,0,0,halfPi);
          for(const s of [-1,1])add(egg,white,s*.316,-.375,.627,.135,.125,.115);
          break;
        case 'lei':
          for(let i=-6;i<=6;i++) {
            const a=i*.222;
            bead([white,d,gold][(i+6)%3],.624*Math.sin(a),-.191-.183*Math.cos(a),.609*Math.cos(a),.093);
          }
          break;
        case 'flower':
          for(const s of [-1,1])add(leaf,d,s*.14,-.33,.632,.089,.177,.04,-s*1.23);
          flower(0,-.338,.676,.078);
          break;
        case 'note':
        case 'whistle':
          for(let i=-6;i<=6;i++){
            const a=i*.172;
            bead(d,.607*Math.sin(a),-.168-.174*Math.cos(a),.633*Math.cos(a),.056);
          }
          if(wear==='note'){
            add(tube,d,.024,-.408,.646,.023,.209,.023);
            add(egg,d,-.028,-.485,.63,.082,.058,.038,.23);
            add(leaf,d,.076,-.351,.635,.038,.076,.028,.97);
          } else {
            bead(c,0,-.41,.645,.104);
            add(tube,c,.103,-.39,.641,.053,.171,.049,-1.24);
            bead(white,0,-.41,.724,.041);
          }
          break;
        case 'cape':
        case 'royal':
          // Both sides of the folds show when looking past the feet.
          costume.add(new T.Mesh(cloak,new T.MeshLambertMaterial({
            color:wear==='royal'?c:d,side:T.DoubleSide
          })));
          collar(wear==='royal'?white:d);
          bead(gold,0,-.285,.703,.106);
          bead(wear==='royal'?0x12bead:c,0,-.285,.776,.067);
          break;
        case 'tutu':
          for(let i=0;i<16;i++){
            const a=i*Math.PI/8;
            add(egg,i%2?d:c,.598*Math.sin(a),-.464,.583*Math.cos(a),.182,.082,.221,0,a,.44);
          }
          bow(c,0,-.335,.682,.103);
          break;
        default:
          add(shirt,c,0,0,0,1);
          add(band,d,0,-.226,0,.643,.623,.286,0,0,halfPi);
          if(wear==='tux'){
            add(cone,white,0,-.378,.64,.186,.302,.065,Math.PI,0,.56);
            bow(d,0,-.284,.728,.091);
          } else if(wear==='apron'||wear==='overalls'||wear==='paint'){
            for(const s of [-1,1]){
              add(egg,wear==='apron'?d:navy,s*.247,-.298,.627,.06,.174,.044,s*.34,s*.36,.44);
              bead(gold,s*.225,-.34,.645,.041);
            }
            add(egg,wear==='overalls'?navy:d,0,-.435,.628,.219,.103,.045,0,0,.52);
            if(wear==='paint')for(const [i,col] of [gold,red,0x28efda].entries())
              bead(col,(i-1)*.103,-.421,.677,.046);
          } else if(wear==='dots'){
            for(let i=-3;i<=3;i++){
              const a=i*.464;
              bead(d,.636*Math.sin(a),-.397,.625*Math.cos(a),.061);
            }
          } else {
            if(wear==='jersey') {
              for(const s of [-1,1])add(egg,d,s*.259,-.329,.641,.035,.136,.032,s*.26,s*.29,.55);
            } else {
              add(band,d,0,-.388,0,.595,.573,.154,0,0,halfPi);
            }
            for(const y of [-.3,-.456])bead(wear==='jersey'?navy:d,0,y,.897+.55*y,.039);
          }
      }
    });
    return costume;
  };
}
