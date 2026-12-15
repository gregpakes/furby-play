import { clamp } from './trail.js';

const tau=2*Math.PI;
const ease=x=>{const k=clamp(x,0,1);return k*k*(3-2*k);};
const arc=t=>4*t*(1-t);
const blink=t=>ease(8*t)*ease(8*(1-t));
const gold=0xffcb25,orange=0xff722a,pink=0xff3779,blue=0x2942ad,mint=0x20efce;
const white=0xffffff,paper=0xfff6d9,ink=0x34214d;

// Walking accents use the distance already travelled. Keep the same foot
// contacts as the trail simulation, even on a slow frame or a slope.
export function gait(name,step) {
  switch(name) {
    case 'Mochi':case 'Cloud':case 'Moon':case 'Dusk':
      return {lean:.16*step,pitch:.08,ears:.2};
    case 'Saffron':case 'Marigold':case 'Snow':case 'Fin':
      return {pitch:-.18,foot:.15,ears:-.13,lean:-.09*step};
    case 'Frost':case 'Lagoon':case 'Ripple':case 'Skye':case 'Splash':
      return {lean:.24*step,pitch:.12,ears:.27,side:-.06*step};
    case 'Plum':case 'Pepper':case 'Sunny':case 'Maple':case 'Poppy':
      return {bounce:.115*step*step,ears:.22*step,lean:.11*step};
    default:
      return {turn:.18*step,ears:-.13*Math.abs(step),foot:.06};
  }
}

// Props live in the actor's local space. Build them only on the first
// performance and reuse them. Every track samples absolute time, including
// after a camera cut, so pausing or skipping frames cannot drift the pose.
export function routine(root,kit,name) {
  const stage=kit.group(root);
  stage.name='routine';
  stage.visible=false;
  let play;
  return phase=>{
    stage.visible=phase>0 && phase<1;
    if(!stage.visible)return;
    play??=rehearse(stage,kit,name);
    const weight=blink(phase);
    const t=clamp((phase-.12)/.76,0,1);
    const motion=play(t,weight);
    for(const key in motion)if(key!=='spin')motion[key]*=weight;
    motion.weight=weight;
    return motion;
  };
}

function rehearse(stage,{part,group,assemble,round,egg,box,cone,ring,star,leaf,stem},name) {
  const prop=()=>group(stage);
  function place(obj,x,y,z,size) {
    obj.position.set(x,y,z);
    obj.scale.setScalar(Math.max(.0001,size));
  }
  function flecks(shape,colours,n) {
    return Array.from({length:n},(_,i)=>part(stage,shape,colours[i%colours.length],0,0,0,1));
  }
  function bubble() {
    const soap=prop();
    part(soap,ring,0x91faff,0,0,0,1);
    part(soap,round,0xffffff,-.47,.56,0,.18);
    part(soap,round,0xffffff,-.72,.21,0,.085);
    return soap;
  }
  switch(name) {
    case 'Pip': {
      const book=prop(),page=group(book);
      for(const s of [-1,1]) {
        const half=group(book);
        half.rotation.y=s*.36;
        part(half,box,0xcd294b,s*.207,0,0,.416,.446,.065);
        part(half,box,paper,s*.203,.014,-.039,.387,.402,.057);
        for(const y of [-.1,.1])part(half,box,gold,s*.211,y,.035,.294,.022,.009);
        part(half,box,gold,s*.211,0,.038,.092,.092,.013).rotation.z=.785;
      }
      part(page,box,paper,.19,.011,0,.38,.396,.012);
      for(const y of [.075,.14])part(page,box,0x986042,.19,y,0,.254,.018,.018);
      part(book,stem,gold,0,0,.02,.032,.46,.032);
      return (t,k)=>{
        // Dip the covers while the page lifts so it clears the spine in the trail camera.
        const turn=ease((t-.24)/.52),lift=Math.sin(Math.PI*turn);
        place(book,0,-.343+.04*Math.sin(t*tau)-.103*lift,.985,k);
        book.rotation.x=-.21+.68*lift;
        page.position.y=.112*lift;
        page.rotation.y=.56+(Math.PI-1.12)*turn;
        return {pitch:.24,turn:.19*Math.sin(2*tau*t),gaze:.16*Math.sin(2*tau*t),eyes:-.14,
          ears:.22-.42*Math.sin(Math.PI*t)**8};
      };
    }
    case 'Mochi': {
      const snooze=bubble();
      return (t,k)=>{
        const wake=ease((t-.74)*8);
        place(snooze,.19+.16*t,.026+.14*t,.864,k*(.046+.21*t)*(1-wake));
        return {blink:1-wake,lean:.35-.38*wake,pitch:.31*t-.49*wake,ears:.48-.66*wake,
          mouth:.65*Math.sin(Math.PI*t),bounce:.134*arc(clamp((t-.74)/.26,0,1))};
      };
    }
    case 'Fin': {
      const scope=prop();
      for(let i=0;i<3;i++){
        const r=.079+i*.024,z=.155+i*.215;
        part(scope,stem,i===1?ink:gold,0,0,z,r,.31,r).rotation.x=Math.PI/2;
      }
      part(scope,round,0x1a6ac7,0,0,.735,.11,.11,.024,true);
      part(scope,round,0xf0ffff,-.043,.04,.756,.026);
      return (t,k)=>{
        const sweep=-.83*Math.cos(Math.PI*t);
        place(scope,.254+.09*sweep,.15,.704,k);
        scope.rotation.set(-.23,sweep,.04);
        return {turn:.18*sweep,wink:1,eyes:.09,gaze:.16*sweep,ears:-.19};
      };
    }
    case 'Sunny':case 'Pepper': {
      const beach=name==='Sunny',ball=prop();
      part(ball,egg,paper,0,0,0,1);
      for(let i=0;i<3;i++){
        const panel=part(ball,egg,beach?[gold,pink,mint][i]:pink,0,0,0,beach?.43:.043,1.012,1.012);
        panel.rotation.y=i*Math.PI/3;
      }
      return (t,k)=>{
        const a=t*(beach?3:1),x=Math.cos(Math.PI*a);
        const height=arc(a%1);
        place(ball,.55*x,-.505+height*(beach?.434:1.56),1,k*(beach?.229:.153));
        ball.rotation.set(4*t,7*t,2*t);
        return {lean:-.18*x,gaze:.17*x,eyes:-.14+.32*height,kick:x**5,
          mouth:.48*height,ears:.27-.53*height};
      };
    }
    case 'Pebble': {
      const glass=prop();
      part(glass,ring,gold,0,0,0,.267);
      part(glass,stem,ink,0,-.393,0,.048,.299,.048);
      part(glass,round,white,-.143,.154,.01,.032);
      return (t,k)=>{
        const scan=Math.sin(tau*t);
        place(glass,.31*scan,-.11+.217*Math.cos(tau*t),.887,k);
        glass.rotation.z=.5*scan;
        return {pitch:.235,turn:.34*scan,gaze:.177*scan,eyes:.12*Math.cos(tau*t),ears:-.17};
      };
    }
    case 'Honey': {
      const pan=prop(),cake=prop();
      part(pan,egg,ink,0,0,0,.34,.064,.34);
      part(pan,box,0xa13b21,-.4,0,0,.374,.064,.092);
      part(cake,egg,0xff9730,0,0,0,.265,.062,.265);
      part(cake,box,0xffe64a,0,.073,0,.104,.033,.11);
      return (t,k)=>{
        const flip=clamp((t-.18)/.62,0,1),height=arc(flip);
        const toss=.12*Math.sin(tau*flip);
        place(pan,.235,-.436+toss,.925,k);
        pan.rotation.z=toss*2;
        place(cake,.235+.39*height,-.338+toss+1.061*height,.925,k);
        cake.rotation.z=tau*ease(flip);
        return {pitch:.176-.47*height,eyes:.16*height,gaze:.146,lean:.13*height,ears:.3-.51*height};
      };
    }
    case 'Frost':case 'Skye': {
      const ski=name==='Frost',spray=flecks(round,[paper,0x9ae9ff],8);
      const skis=ski?[-1,1].map(s=>part(stage,egg,pink,.26*s,-.785,0,.123,.036,.58)):[];
      return (t,k)=>{
        const flight=clamp((t-.16)/.59,0,1),lift=arc(flight);
        const carve=Math.sin(t*tau*1.5);
        const sprayTime=clamp((t-.735)/.265,0,1);
        skis.forEach((o,i)=>{
          o.position.set(i?.26:-.26,-.78,.095);
          o.scale.set(.128*k,.035*k,.596*k);
          o.rotation.y=.53*carve;
        });
        spray.forEach((o,i)=>place(o,(i%2?-1:1)*(.35+(.45+.029*i)*sprayTime),
          -.747+arc(sprayTime)*(.19+.055*i),.2+.08*i,.068*blink(sprayTime)*k));
        return {bounce:lift*(ski?.22:.44),pitch:ski?.36:-.34*lift,lean:carve*(ski?.34:.16),
          side:carve*.16,turn:ski?.53*carve:.52*lift,ears:.61*lift,squish:.18*Math.sin(Math.PI*sprayTime)};
      };
    }
    case 'Cloud': {
      const flake=prop();
      for(let i=0;i<3;i++)part(flake,box,0xacfaff,0,0,0,.047,.374,.039).rotation.z=i*Math.PI/3;
      return (t,k)=>{
        const fall=ease(t/.69),sneeze=Math.sin(Math.PI*clamp((t-.69)/.31,0,1));
        const x=.57*Math.sin(2*Math.PI*fall)*(1-fall);
        place(flake,x,.97-.88*fall+.73*sneeze,.89,k*(1-.5*fall));
        flake.rotation.z=5*t;
        return {pitch:-.32+.32*fall+.37*sneeze,turn:.5*x,gaze:.4*x,eyes:.177*(1-fall),
          blink:sneeze,mouth:.7*sneeze,ears:.55*sneeze};
      };
    }
    case 'Buttercup': {
      const blossom=prop();
      part(blossom,stem,0x258c39,0,-.242,0,.025,.5,.025);
      part(blossom,leaf,0x5acb3a,.088,-.277,0,.068,.132,.034).rotation.z=-.92;
      const petals=Array.from({length:7},(_,i)=>{
        const a=tau*i/7;
        const petal=part(blossom,round,pink,.122*Math.sin(a),.122*Math.cos(a),0,.083,.137,.057);
        petal.rotation.z=-a;
        return petal;
      });
      part(blossom,round,gold,0,0,.046,.107);
      return (t,k)=>{
        const grow=ease(t/.41),sniff=blink((t-.42)*2);
        place(blossom,.41,-.54+.378*grow,.751,k*(.55+.45*grow));
        for(const petal of petals)petal.rotation.x=1.43*(1-grow);
        return {pitch:.16+.21*sniff,turn:.41,lean:-.23*sniff,blink:sniff,ears:.32*sniff,eyes:-.14};
      };
    }
    case 'Lagoon':case 'Ripple': {
      const bubbles=[bubble(),bubble(),bubble()];
      return (t,k)=>{
        bubbles.forEach((o,i)=>{
          const u=clamp((t-.174*i)/.65,0,1);
          place(o,(i%2?-1:1)*Math.sin(u*2)*.61,.013+u*.94,.821,k*blink(u)*(.095+.12*u));
        });
        return {pitch:-.245,eyes:.137,mouth:.63*Math.abs(Math.sin(t*3*Math.PI)),turn:.21*Math.sin(tau*t)};
      };
    }
    case 'Dusk': {
      const cards=[-1,0,1].map((s,i)=>{
        const card=prop();
        part(card,box,paper,0,0,0,.249,.361,.023);
        part(card,box,s?ink:pink,0,0,.022,.11,.11,.016).rotation.z=.785;
        for(const j of [-1,1])part(card,round,s?ink:pink,j*.081,j*.129,.021,.02);
        return card;
      });
      return (t,k)=>{
        const spread=Math.sin(t*Math.PI),flip=ease((t-.26)/.43);
        cards.forEach((o,i)=>{
          place(o,(i-1)*.284*spread,-.41+(i===1?.304:.055)*spread,.89+(i===1?.066:0),k);
          o.rotation.set(0,tau*flip,(1-i)*.47*spread);
        });
        return {lean:.197*Math.sin(tau*t),mouth:.59*spread,ears:-.38*spread,eyes:-.129};
      };
    }
    case 'Maple':case 'Marigold':case 'Saffron':case 'Poppy': {
      const royal=name==='Marigold',ranch=name==='Maple';
      const lights=flecks(star,[gold,paper],4);
      return (t,k)=>{
        const bow=Math.sin(Math.PI*clamp((t-.56)/.44,0,1));
        const step=Math.sin(tau*2*t),turn=ease(t/.7);
        lights.forEach((o,i)=>{
          const a=i*tau/4+tau*(ranch?t:turn);
          place(o,.74*Math.sin(a),royal?.61+.21*Math.cos(a):-.47+.17*Math.cos(a),
            .78*Math.cos(a),k*(.072+.048*Math.sin(a+t*11)));
          o.rotation.z=a;
        });
        if(ranch)return {kick:step,lean:.22*step,turn:.19*step,pitch:.36*bow,wink:bow,ears:.2*step};
        if(royal)return {turn:.24*step,lean:-.16*bow,blink:bow,squish:.17*bow,pitch:.41*bow,ears:-.26*step};
        return {spin:tau*turn,lean:.21*(1-bow),pitch:.4*bow,bounce:.14*Math.sin(Math.PI*turn),
          kick:.92*(1-bow),ears:.42*(1-bow),blink:bow};
      };
    }
    case 'Mint': {
      const heart=prop();
      for(const s of [-1,1])part(heart,round,pink,s*.072,0,0,.106,.171,.082).rotation.z=-s*.61;
      return (t,k)=>{
        const kiss=ease((t-.14)/.7);
        place(heart,-.63*Math.sin(kiss*Math.PI),-.105+.94*kiss,.905,k*(.42+kiss));
        return {mouth:.46*(1-kiss),wink:Math.sin(t*Math.PI),lean:.19,ears:-.26+.36*kiss,eyes:.12*kiss};
      };
    }
    case 'Misty':case 'Moon': {
      const orbit=name==='Misty',stars=flecks(star,[gold,paper,0x60fffc],6);
      return (t,k)=>{
        stars.forEach((o,i)=>{
          const u=clamp(t*1.3-.052*i,0,1);
          const a=tau*(t*1.5-i/6);
          place(o,orbit?.78*Math.cos(a):1.95*u-.975,orbit?.09+.423*Math.sin(a):.506+.524*arc(u),
            orbit?.85*Math.sin(a):.64,k*(orbit?.1:blink(u)*(.184-i*.029)));
          o.rotation.z=7*t+i;
        });
        return orbit?{turn:.33*Math.cos(t*tau),ears:.31*Math.sin(t*tau*2),mouth:.53,glow:2}:
          {turn:.94*(t-.5),gaze:.32*(t-.5),pitch:-.36,eyes:.177,mouth:.43,glow:1.4};
      };
    }
    case 'Plum':case 'Snow': {
      const dj=name==='Plum',baton=dj?null:prop();
      if(baton)part(baton,stem,paper,0,.251,0,.026,.548,.026);
      const notes=[0,1,2].map(i=>{
        const note=prop(),c=[gold,mint,pink][i];
        part(note,round,c,-.05,0,0,.098,.076,.04);
        part(note,box,c,.024,.127,0,.041,.264,.047);
        part(note,leaf,c,.083,.21,0,.052,.089,.03).rotation.z=.91;
        return note;
      });
      return (t,k)=>{
        const beat=Math.sin(t*tau*3);
        notes.forEach((o,i)=>{
          const u=clamp((t-i*.244)/.49,0,1);
          place(o,(i===1?-1:1)*(.47+.39*u),-.15+.93*u,.73,k*blink(u));
          o.rotation.z=.23*beat;
        });
        if(baton){
          place(baton,.21,-.38,.851,k);
          baton.rotation.z=-.86+.72*beat;
        }
        return {pitch:.23*beat,lean:(dj?.255:.105)*Math.cos(3*Math.PI*t),bounce:dj?.163*beat**2:0,
          ears:.3*beat,mouth:.32*(1+beat),glow:dj?2*beat**2:0};
      };
    }
    case 'Ash': {
      const gear=prop(),smoke=flecks(round,[0xd4d2df,paper],5);
      assemble(gear,add=>{
        add(ring,gold,0,0,0,.152);
        for(let i=0;i<8;i++){
          const a=tau*i/8;
          add(box,orange,.186*Math.sin(a),.186*Math.cos(a),0,.066,.112,.054,-a);
        }
      });
      return (t,k)=>{
        const puff=clamp((t-.52)/.48,0,1),shock=arc(puff);
        place(gear,.365,-.313,.871,k);
        gear.rotation.z=14*Math.min(t,.56);
        smoke.forEach((o,i)=>place(o,.356+.31*Math.sin(i*4)*puff,-.308+puff*(.55+.154*i),.842,
          .137*shock*k));
        return {pitch:.25-.56*shock,turn:.36,blink:shock**4,ears:.58*shock,mouth:.76*shock,bounce:.17*shock};
      };
    }
    case 'Peach': {
      const brush=prop(),paint=flecks(round,[pink,orange,gold,mint,blue],20);
      part(brush,stem,ink,0,-.211,0,.036,.416,.035);
      part(brush,leaf,pink,0,.022,0,.078,.139,.075);
      return (t,k)=>{
        const stroke=ease(t/.75);
        paint.forEach((o,i)=>{
          const u=i/19;
          place(o,1.35*u-.675,-.495+.287*arc(u),.872,k*.072*ease(17*(stroke-u)+1));
        });
        place(brush,1.35*stroke-.675,-.495+.287*arc(stroke),.942,k);
        brush.rotation.z=.86*(stroke-.5);
        return {turn:stroke-.5,lean:.31*(.5-stroke),pitch:.198,eyes:-.163,gaze:.31*(stroke-.5)};
      };
    }
    case 'Splash': {
      const ripples=flecks(ring,[gold,white],4);
      return (t,k)=>{
        const scan=-Math.cos(tau*t);
        ripples.forEach((o,i)=>{
          const u=clamp((t-i*.185)/.43,0,1);
          place(o,.65*scan,.01,.81+.29*u,k*blink(u)*(.112+.23*u));
          o.rotation.y=.8*scan;
        });
        return {turn:.88*scan,eyes:.07,mouth:.75*Math.abs(scan),ears:-.31*Math.abs(scan),glow:1.6};
      };
    }
  }
}
