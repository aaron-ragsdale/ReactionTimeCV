import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldTracker,createHoldButton} from '../sdk/hold.mjs';

test('held contact scores from first contact, after the dwell',()=>{
  const h=createHoldTracker();
  assert.equal(h.observe('left',1,1000,true),null);
  assert.equal(h.observe('left',1,1040,true),null);
  assert.equal(h.observe('left',1,1080,true),1000);
});
test('leaving, long gaps and other hands or targets restart the dwell',()=>{
  const h=createHoldTracker();
  h.observe('left',1,1000,true);h.observe('left',1,1040,false);
  assert.equal(h.observe('left',1,1090,true),null);
  assert.equal(h.observe('left',1,1400,true),null);
  assert.equal(h.observe('right',1,1480,true),null);
  assert.equal(h.observe('left',2,1480,true),null);
  h.reset();
  assert.equal(h.observe('left',1,1490,true),null);
});
const button=()=>createHoldButton({x:100,y:100,radius:50});
const inside=[{hand:'left',x:100,y:100}],outside=[{hand:'left',x:300,y:100}];
test('a hand already resting on the button cannot press it',()=>{
  const b=button();
  for(let t=0;t<5000;t+=33)assert.equal(b.step(inside,t).pressed,false);
});
test('a deliberate hold presses once and survives a brief dropout',()=>{
  const b=button();
  b.step(outside,0);b.step(inside,100);b.step(inside,600);
  b.step([],700);
  let presses=0;
  for(let t=800;t<4000;t+=33)presses+=b.step(inside,t).pressed;
  assert.equal(presses,1);
});
