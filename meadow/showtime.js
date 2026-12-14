import * as T from 'three';

// Give each audience member a trail of notes. The front layers of the
// native video and controls always stay above these transparent sprites.
function noteTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle='#fff';
  c.shadowColor='#fff';
  c.shadowBlur=13;
  c.beginPath();
  c.ellipse(44,91,24,16,-.38,0,Math.PI*2);
  c.moveTo(52,90);
  c.lineTo(52,21);
  c.quadraticCurveTo(53,11,62,17);
  c.bezierCurveTo(84,34,112,29,99,65);
  c.quadraticCurveTo(89,48,67,47);
  c.lineTo(67,90);
  c.fill();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function music(hall,count) {
  const notes=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:noteTexture(),transparent:true,depthWrite:false,fog:false
  }),count*3);
  const hues=[0x97fff0,0xffed5a,0xff9bd3,0x91caff];
  for(let i=0;i<notes.count;i++)notes.setColorAt(i,new T.Color(hues[i%4]));
  notes.frustumCulled=false;
  notes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  hall.add(notes);
  const note=new T.Object3D();
  return (rows,t,playing)=>{
    notes.visible=playing;
    if(!playing)return;
    notes.count=rows.length*3;
    for(let i=0;i<notes.count;i++){
      const seat=rows[i%rows.length],side=i%2?1:-1;
      const phase=t*.72+i*.387;
      const life=phase%1;
      const wave=phase*4.2;
      const rise=seat.size*(.62+life*1.68);
      const width=seat.size*(.88+.24*Math.cos(wave));
      note.position.set(seat.dx+side*width,-3.5+rise,seat.depth+.24);
      note.rotation.z=.42*Math.sin(wave);
      note.scale.setScalar(.657*seat.size*Math.sin(life*Math.PI));
      note.updateMatrix();
      notes.setMatrixAt(i,note.matrix);
    }
    notes.instanceMatrix.needsUpdate=true;
  };
}
