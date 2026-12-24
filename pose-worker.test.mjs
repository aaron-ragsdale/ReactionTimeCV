import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./pose-worker.js',import.meta.url),'utf8');
test('classic worker passes delegate and dedicated canvas, returns full landmarks and closes transferred bitmap',async()=>{
 let options,closed=false;const messages=[];
 class Canvas{constructor(w,h){this.width=w;this.height=h}}
 const pose=Array.from({length:33},(_,i)=>({x:i/33,y:.3,z:.1,visibility:.9,presence:.8}));
 const self={postMessage:m=>messages.push(m)};
 const Vision={FilesetResolver:{forVisionTasks:async()=>({})},PoseLandmarker:{POSE_CONNECTIONS:[{start:1,end:2}],createFromOptions:async(_,o)=>{options=o;return {detectForVideo:()=>({landmarks:[pose]})}}}};
 vm.runInNewContext(src,{self,Vision,importScripts:()=>{},OffscreenCanvas:Canvas,performance});
 await self.onmessage({data:{type:'init',delegate:'GPU',model:'local-model'}});
 assert.equal(options.baseOptions.delegate,'GPU');assert.ok(options.canvas instanceof Canvas);assert.equal(messages[0].type,'ready');assert.equal(messages[0].connections[0].end,2);
 await self.onmessage({data:{type:'frame',bitmap:{close:()=>closed=true},at:55,sentAt:54,gamma:1}});
 assert.equal(messages[1].type,'result');assert.equal(messages[1].landmarks[0].length,33);assert.equal(messages[1].landmarks[0][15].visibility,.9);assert.equal(messages[1].sentAt,54);assert.ok(closed);
});
test('worker reports explicit initialization failure',async()=>{
 const messages=[],self={postMessage:m=>messages.push(m)};
 vm.runInNewContext(src,{self,performance});
 await self.onmessage({data:{type:'init',delegate:'GPU'}});
 assert.equal(messages[0].type,'init-error');
});


test('enhancement is conditional and returned gamma identifies the actual input',async()=>{
 const messages=[],self={postMessage:m=>messages.push(m)};let input,puts=0,closed=0;
 class Canvas{constructor(w,h){this.width=w;this.height=h;}getContext(){return {drawImage:()=>{},getImageData:()=>({data:new Uint8ClampedArray([64,64,64,255])}),putImageData:a=>{puts++;assert.ok(a.data[0]>64);}};}}
 const Vision={FilesetResolver:{forVisionTasks:async()=>({})},PoseLandmarker:{POSE_CONNECTIONS:[],createFromOptions:async()=>({detectForVideo:v=>{input=v;return {landmarks:[]};}})}};
 vm.runInNewContext(src,{self,Vision,importScripts:()=>{},OffscreenCanvas:Canvas,performance});
 await self.onmessage({data:{type:'init',delegate:'GPU',model:'local'}});
 const bitmap={width:640,height:360,close:()=>closed++};
 await self.onmessage({data:{type:'frame',bitmap,at:1,sentAt:0,gamma:1}});assert.equal(input,bitmap);assert.equal(puts,0);assert.equal(messages[1].gamma,1);
 await self.onmessage({data:{type:'frame',bitmap,at:2,sentAt:1,gamma:.85}});assert.ok(input instanceof Canvas);assert.equal(puts,1);assert.equal(messages[2].gamma,.85);
 assert.equal(closed,2);
});
