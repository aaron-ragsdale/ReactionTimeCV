import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMarkerGate} from '../calibration.mjs';

test('only current observed markers can establish a profile',()=>{
  const gate=createMarkerGate();
  for(let at=0;at<=1000;at+=50) gate.observe(at,false);
  assert.equal(gate.lock(1000,{scale:1}),null);
  for(let at=1100;at<=1900;at+=200) gate.observe(at,true);
  assert(!gate.steady(1900));
  gate.observe(2100,true);
  assert(gate.steady(2100));
  const profile=gate.lock(2100,{scale:1.5,gamma:1});
  assert.equal(profile.scale,1.5);
  assert(!gate.live(2400));
  gate.lose();
  assert(!gate.live(2401));
  gate.observe(2500,true);
  assert(gate.live(2510));
  assert.equal(gate.lock(2510,{scale:1}),profile);
  gate.reset();
  assert.equal(gate.profile,null);
  assert(!gate.live(2520));
});

test('duplicate observations and long gaps cannot complete calibration',()=>{
  const gate=createMarkerGate();
  for(const at of [0,0,0,300,750,940,1100,1200])gate.observe(at,true);
  assert(!gate.steady(1200));
  gate.observe(1350,false);
  assert(!gate.steady(1350));
});
