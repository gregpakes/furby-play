import * as T from 'three';

const navy=0x164692,sea=0x078fb7,mint=0x49efdc,ice=0xbffaff,cream=0xfff9e6;
const peach=0xff762d,gold=0xffb521,pink=0xff397c,ink=0x422052;

// Rounded enamel edges, even on the wide rim nearest the camera.
function porcelain(profile) {
  return new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64);
}

export function bathProps(root,kit) {
  const {group,assemble,round,egg,box,ring,star}=kit;
  const pump=group(root,1.83,2.14,-.6);
  const dial=group(root,-1.83,.94,-.078);
  const brush=group(root,0,1.41,1.13);
  const duck=group(root);
  const disc=new T.CylinderGeometry(1,1,1,48);
  const basin=porcelain([[1.94,-.57],[2.14,-.31],[2.32,-.06],[2.39,.2],[2.39,.37],[2.31,.4],[2.18,.37]]);
  const lip=porcelain([[2.34,.29],[2.42,.32],[2.46,.38],[2.46,.45],[2.42,.51],
    [2.36,.53],[2.24,.53],[2.17,.49],[2.15,.42],[2.16,.34]]);
  const hose=new T.TubeGeometry(new T.CatmullRomCurve3([
    [-1.83,2.6,-.7],[-1.78,3.09,-.7],[-1.45,3.48,-.65],[-.64,3.61,-.47],[0,3.45,0]
  ].map(p=>new T.Vector3(...p))),36,.089,12);
  const bottle=porcelain([[0,1],[.32,1],[.39,1.04],[.432,1.17],[.43,1.37],
    [.385,1.56],[.32,1.67],[.21,1.75],[.172,1.81],[.172,1.91],[0,1.91]]);
  assemble(root,add=>{
    add(basin,sea,0,0,0,1);
    add(lip,cream,0,0,0,1);
    add(ring,gold,0,.236,0,2.318,2.318,1.15,0,0,Math.PI/2);
    add(ring,mint,0,.08,0,2.29,2.29,2,0,0,Math.PI/2);
    // A fluted shell backrest, with a pearl at the tip of each rib.
    for(let i=-5;i<=5;i++){
      const a=i*.258, h=1.48+.88*Math.cos(a*1.17);
      const x=2.29*Math.sin(a),z=-2.29*Math.cos(a);
      add(egg,sea,x,.62,z,.404,h-.61,.21,0,-a);
      add(egg,i%2?0x50d9e7:0x7af1e3,x,.64,z+.081,.355,h-.69,.196,0,-a);
      add(round,cream,x,h-.13,z+.138,.068);
    }
    // Gold riser and a blue glass reservoir.
    add(hose,gold,0,0,0,1);
    add(disc,sea,-1.83,.99,-.7,.46,1.28,.46);
    add(disc,0x219edf,-1.83,2.14,-.7,.406,1.18,.406);
    for(const h of [1.606,2.617])add(ring,navy,-1.83,h,-.7,.407,.407,.85,0,0,Math.PI/2);
    for(const h of [.46,1.5,2.75]){
      add(disc,cream,-1.83,h,-.7,.49,.1,.49);
      add(ring,gold,-1.83,h-.053,-.7,.474,.474,1.14,0,0,Math.PI/2);
    }
    add(egg,sea,-1.83,2.785,-.7,.428,.16,.428);
    add(round,0xffffff,-2.05,2.23,-.351,.042,.215,.026);
    add(round,ice,-2.046,1.93,-.35,.035);
    add(round,ice,-1.924,2.432,-.303,.048);
    add(round,ice,-1.888,2.32,-.297,.026);
    for(let i=0;i<5;i++)add(round,ice,-1.68,1.79+i*.16,-.317,i%2?.048:.093,.015,.038);
    // Bezel, five enamel temperature stops and a rotary pointer.
    add(round,navy,-1.83,.94,-.27,.515,.515,.183);
    add(ring,gold,-1.83,.94,-.16,.459,.459,1.08);
    add(round,cream,-1.83,.94,-.151,.435,.435,.068);
    for(let i=-2;i<=2;i++){
      const a=i*.59;
      add(round,[0x1c61e5,0x31cfff,0x2bd275,gold,0xff285c][i+2],
        -1.83+.326*Math.sin(a),.94+.326*Math.cos(a),-.08,.078,.078,.046);
    }
    // A daisy canopy with a gently curved spray plate.
    add(egg,peach,0,3.38,0,.562,.237,.562);
    add(egg,gold,0,3.43,0,.538,.222,.538);
    add(round,cream,-.205,3.57,.341,.115,.029,.038,.35);
    add(disc,sea,0,3.18,0,.555,.119,.555);
    add(ring,gold,0,3.139,0,.522,.522,.63,0,0,Math.PI/2);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      add(egg,cream,.582*Math.sin(a),3.296,.582*Math.cos(a),.215,.142,.319,0,a,-.19);
      add(egg,0xffda59,.563*Math.sin(a),3.41,.563*Math.cos(a),.086,.064,.155,0,a,-.22);
      add(round,navy,.404*Math.sin(a),3.117,.404*Math.cos(a),.046,.031,.046);
    }
    // Scalloped plinth and a strawberry-pink pump with a smiling label.
    add(disc,sea,1.83,.65,-.6,.495,.64,.495);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      add(round,mint,1.83+.466*Math.sin(a),.65,-.6+.466*Math.cos(a),.106,.333,.106);
    }
    add(ring,gold,1.83,.87,-.6,.539,.539,1,0,0,Math.PI/2);
    add(disc,cream,1.83,.95,-.6,.591,.106,.591);
    add(bottle,pink,1.83,0,-.6,1,1,.896);
    add(round,0xffb9cb,1.583,1.541,-.36,.038,.107,.027,-.44);
    add(round,cream,1.83,1.35,-.231,.261,.259,.043);
    add(star,gold,1.83,1.348,-.187,.193);
    add(round,ink,1.83,1.307,-.134,.021,.012,.012);
    for(const s of [-1,1])add(round,ink,1.83+s*.048,1.35,-.134,.014,.023,.013);
    add(disc,gold,1.83,1.875,-.6,.238,.148,.238);
    add(ring,cream,1.83,1.935,-.6,.226,.226,.38,0,0,Math.PI/2);
  });
  assemble(pump,add=>{
    add(disc,sea,0,-.068,0,.087,.25,.087);
    add(round,pink,-.074,.058,0,.323,.101,.176);
    add(round,pink,-.326,.032,0,.241,.066,.089,.165);
    add(round,cream,-.149,.105,.112,.12,.018,.023,.103);
    add(round,pink,-.512,-.018,0,.057,.092,.085,.26);
  });
  assemble(dial,add=>{
    add(round,navy,0,.064,0,.055,.181,.048);
    add(round,navy,0,-.051,.019,.154,.154,.086);
    add(round,pink,0,-.051,.076,.115,.115,.064);
    add(round,cream,-.037,-.015,.13,.027);
  });
  assemble(brush,add=>{
    add(round,pink,.264,-.1,0,.58,.067,.105);
    add(round,pink,1.17,-.105,0,.744,.129,.119);
    add(round,cream,1.2,-.075,.081,.57,.063,.05);
    for(let i=0;i<4;i++)add(round,0xff7d9e,1.15+.112*i,-.065,.125,.022,.039,.015,-.29);
    add(star,gold,1.68,-.092,.126,.092);
    for(let i=-3;i<=3;i++){
      add(box,i%2?ice:0xffffff,i*.064,.015,0,.06,.164,.134);
      add(round,mint,i*.064,.095,0,.031,.033,.065);
    }
  });
  assemble(duck,add=>{
    add(egg,gold,0,.099,0,.246,.155,.172);
    add(egg,0xffdf35,-.207,.178,0,.122,.064,.081,-.69);
    add(egg,0xffe954,-.04,.117,.126,.16,.081,.042,-.33);
    add(egg,0xffda26,.114,.263,0,.154);
    add(egg,peach,.26,.224,.026,.112,.045,.09);
    for(const s of [-1,1]){
      add(round,ink,.175,.282,s*.132,.027);
      add(round,0xffffff,.181,.292,s*.152,.009);
      add(round,0xff8b4b,.121,.237,s*.149,.037,.018,.01);
    }
    add(round,cream,.062,.369,.092,.048,.016,.019,.286);
  });
  return {pump,dial,brush,duck};
}
