import test from 'node:test';
import assert from 'node:assert/strict';
import {HAND_IDS,candidates,selectHands,nearEdge} from './hand-anchor.mjs';
const p=(x,y=.5,visibility=1)=>({x,y,visibility});
test('wrist anchor stays fixed when fingertips rotate or visibility changes',()=>{
 const pts=Array(33).fill(null);pts[15]=p(.5);pts[17]=p(.4);pts[19]=p(.3);pts[21]=p(.55);
 const a=candidates(pts,HAND_IDS.left);pts[19]=p(.3,.5,0);const b=candidates(pts,HAND_IDS.left);
 assert.deepEqual(a.wrist,b.wrist);assert.notDeepEqual(a.raw,b.raw);assert.equal(b.fingerMask,'101');
 assert.deepEqual(selectHands(pts,'wrist')[0].points,[{x:480,y:270,id:'center'}]);
});
test('missing wrist is not silently replaced in wrist mode, original fallback preserved',()=>{
 const pts=Array(33).fill(null);pts[17]=p(.4);
 assert.equal(selectHands(pts,'wrist').length,0);assert.equal(selectHands(pts,'fingers').length,1);
 pts[15]=p(.5);pts[17]=null;assert.deepEqual(candidates(pts,HAND_IDS.left).raw,{x:480,y:270});
 assert.equal(nearEdge({x:40,y:270}),true);assert.equal(nearEdge({x:480,y:270}),false);
});
