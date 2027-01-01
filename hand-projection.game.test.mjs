import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createAnchorStream,mapAnchorHands,ANCHORS} from './hand-projection.mjs';
test('all anchor options exist; collision captures score-eligible hands only',async()=>{
 const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
 const menu=html.match(/<select id="handAnchor">([\s\S]*?)<\/select>/)[1];
 for(const mode of ANCHORS)assert.ok(menu.includes('value="'+mode+'"'));
 assert.match(html,/const next=\{time:now,hands:handsFromPose\(false\)\}/);
 // Only fixed rounds on the original anchor use the original record key.
 assert.match(html,/!assisted&&roundAnchor==='fingers'\?\[\]:/);
});
test('hybrid can render hollow prediction without producing collision input; projection needs both joints',()=>{
 const p=(x,y)=>({x,y,visibility:1,presence:1}),pts=Array(33).fill(null);
 pts[11]=p(.2,.5);pts[13]=p(.3,.5);pts[15]=p(.5,.5);
 const s=createAnchorStream(640,360),a=s.step({t:0,landmarks:pts});
 assert.equal(mapAnchorHands(a,'projectedEuro',640,360,960,540).length,1);
 const missing=pts.slice();missing[15]=null;
 const b=s.step({t:33,landmarks:missing});
 assert.equal(mapAnchorHands(b,'wristHybrid',640,360,960,540,{allowPrediction:true})[0].source,'predicted');
 assert.deepEqual(mapAnchorHands(b,'wristHybrid',640,360,960,540),[]);
 assert.deepEqual(mapAnchorHands(b,'projectedEuro',640,360,960,540,{allowPrediction:true}),[]);
});
