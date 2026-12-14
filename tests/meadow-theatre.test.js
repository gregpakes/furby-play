import test from 'node:test';
import assert from 'node:assert/strict';
import { theatreFrame, seating } from '../meadow/theatre.js';

const viewports=[[320,568],[390,844],[393,393],[540,390],[568,320],[667,320],
  [812,375],[844,390],[768,1024],[1024,768],[1194,834],[1440,900]];

test('the 3D TV and HTML movie share the same frame with room for both exits',()=>{
  for(const [w,h] of viewports){
    const {width,centre,height}=theatreFrame(w,h);
    const margin=(w-width)/2,top=centre*h-width*9/32;
    assert.ok(Math.abs(width-8*h/height)<.01);
    assert.ok(margin>=0 && top>=28);
    assert.ok(margin>=122 || top>=57);
    assert.ok(centre*h+width*9/32<h);
  }
  assert.ok(theatreFrame(844,390).width>=465);
});

test('three to six friends fit below the picture in one or two rows',()=>{
  for(const [w,h] of viewports){
    const frame=theatreFrame(w,h);
    const bottom=frame.height*(1-frame.centre);
    const eye=frame.height*(.5-frame.centre);
    const distance=frame.height/(2*Math.tan(33*Math.PI/360));
    for(let count=3;count<=6;count++){
      const rows=seating(frame,distance,count);
      assert.equal(rows.length,count);
      const feet=new Map();
      for(const seat of rows) {
        const projection=distance/(distance-seat.depth);
        const floor=eye+(3.5-eye)*projection;
        const size=seat.size*projection;
        assert.ok(floor<bottom && floor-2.18*size>2.25);
        assert.ok(Math.abs(seat.dx*projection)+size<frame.height*w/h/2);
        feet.set(floor,size);
      }
      const levels=[...feet.keys()];
      assert.equal(levels.length,count>3 && bottom>6.4?2:1);
      if(levels.length===2)assert.ok(levels[1]-levels[0]>2*feet.get(levels[1]));
    }
  }
});
