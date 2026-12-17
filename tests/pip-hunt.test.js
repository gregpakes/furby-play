import test from 'node:test';
import assert from 'node:assert/strict';
import { clues, features, hint, hops, newHunt } from '../public/pip-hunt.js';

test('each clue halves the choices, including every possible backwards clue',()=>{
  for(const id of ['orchard','sneaky']){
    const hunt=newHunt(id);
    if(id==='sneaky')assert.ok([0,1,2].includes(hunt.flip));
    else assert.equal(hunt.flip,-1);
    for(const flip of id==='sneaky'?[0,1,2]:[-1]){
      hunt.flip=flip;
      for(let goal=0;goal<8;goal++){
        hunt.goal=goal;
        const bits=clues.map(({options},i)=>options[1]===hint(hunt,i));
        assert.equal(bits.filter((b,i)=>b!==features(hunt,goal)[i]).length,Number(flip>=0));
        for(const order of [[0,1,2],[2,0,1],[1,2,0]]){
          let possible=Array.from({length:8},(_,i)=>i);
          order.forEach((index,n)=>{
            possible=possible.filter(i=>features(hunt,i)[index]===(bits[index]!==(flip===index)));
            assert.equal(possible.length,4>>n);
          });
          assert.deepEqual(possible,[goal]);
        }
        assert.notEqual(newHunt(id,goal).goal,goal);
      }
    }
  }
});

test('two corner echoes pinpoint any mushroom with guesses to spare',()=>{
  assert.equal(hops(2,3),3);
  assert.equal(hops(0,4),2);
  assert.equal(hops(0,8),4);
  const echoes=Array.from({length:9},(_,i)=>[hops(0,i),hops(2,i)].join());
  assert.equal(new Set(echoes).size,9);
});
