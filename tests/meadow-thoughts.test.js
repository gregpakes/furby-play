import test from 'node:test';
import assert from 'node:assert/strict';
import { spreadThoughts } from '../public/meadow-thoughts.js';

test('only nearby thought bubbles move and the pair shares the offset',()=>{
  const above={x:140,y:50},left={x:130,y:110},right={x:150,y:120};
  spreadThoughts([right,above,left],320,18);
  assert.equal(above.centre,above.x);
  assert.ok(right.centre-left.centre>=1.85*18);
  assert.ok(Math.abs((left.x-left.centre)-(right.centre-right.x))<=1);
});

test('all six requests fit even when friends gather at either edge of a phone',()=>{
  for (const x of [0,160,320]) {
    const row=Array.from({length:6},()=>({x,y:180}));
    spreadThoughts(row,320,18);
    const radius=1.85*18/2;
    assert.ok(row[0].centre>=radius);
    assert.ok(row.at(-1).centre<=320-radius);
    for(let i=1;i<row.length;i++)assert.ok(row[i].centre-row[i-1].centre>2*radius);
  }
});
