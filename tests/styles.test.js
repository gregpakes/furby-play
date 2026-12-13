import test from 'node:test';
import assert from 'node:assert/strict';
import { styles, hint, matchSecret } from '../public/styles.js';
import { restore } from '../public/progress.js';

test('personalities give old saves the default and retain only recognised discoveries',()=>{
  assert.deepEqual(restore({stars:3,pets:[{}]}).style,{id:'default',found:[]});
  assert.deepEqual(restore({style:{id:'constructor',found:['cat-1','dj-0','cat-1','default-0','unknown']}}).style,
    {id:'default',found:['dj-0','cat-1']});
  assert.deepEqual(restore({style:{id:'cat',found:'cat-1'}}).style,{id:'cat',found:[]});
});

test('each personality has its own greeting, head reaction and two discoverable dreams',()=>{
  const choices=styles.slice(1);
  assert.equal(new Set(choices.map(s=>s.group)).size,6);
  assert.equal(new Set(choices.map(s=>s.head[1].join())).size,6);
  for (const style of choices) {
    const {id,secrets,greeting}=style;
    assert.deepEqual([greeting[1],...secrets.map(s=>s[1])].sort(),[0,1,2]);
    for (const [i,[,,first,last]] of secrets.entries()) {
      const press = {part:first,time:100,id};
      assert.equal(matchSecret(style,press,last,800),i);
      assert.equal(matchSecret(style,press,last,7200),-1);
      assert.equal(matchSecret(style,{...press,id:'default'},last,800),-1);
    }
    assert.notEqual(hint(style,[]),hint(style,[id+'-0']));
    assert.equal(hint(style,[id+'-0',id+'-1']),'Both surprises found!');
  }
});
