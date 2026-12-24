import test from 'node:test';
import assert from 'node:assert/strict';
import {probeLighting,lightingClass,createAdaptiveLightPolicy} from './adaptive-light.mjs';
const bright={mean:115,dark:.1,bright:.01,centerMean:110,centerDark:.1};
const dim={mean:83,dark:.4,bright:.02,centerMean:75,centerDark:.45};
const dark={mean:45,dark:.8,bright:0,centerMean:40,centerDark:.9};
function samples(policy,start,end,scene,quality,interval=50,playing=true,age=30){
 let gamma;
 for(let t=start;t<=end;t+=interval){
  if(t%500<interval)policy.probe(scene,t);
  gamma=policy.choose('auto',t,playing);
  policy.observe({t,gamma,coverage:typeof quality==='function'?quality(gamma):quality,pose:true,age});
 }
 return gamma;
}
test('probe measures brightness and dark fractions without modification',()=>{
 const data=new Uint8ClampedArray(4*4*4);for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=40;data[i+3]=255;}
 const p=probeLighting(data,4,4);assert.ok(Math.abs(p.mean-40)<1e-9);assert.equal(p.dark,1);assert.ok(Math.abs(p.centerMean-40)<1e-9);assert.equal(lightingClass(p),'very dim');
});
test('bright scene does not enhance despite weak coverage',()=>{
 const p=createAdaptiveLightPolicy();assert.equal(samples(p,0,6000,bright,.3),1);
});
test('dim scene with adequate tracking stays raw',()=>{
 const p=createAdaptiveLightPolicy();assert.equal(samples(p,0,6000,dim,.99),1);
});
test('moderately dim scene tries mild gamma and retains only on measured benefit',()=>{
 const p=createAdaptiveLightPolicy();const g=samples(p,0,5000,dim,v=>v===1?.5:.95);assert.equal(g,.85);assert.equal(p.snapshot(5000).state,'active');assert.equal(p.snapshot(5000).decision.accepted,true);
});
test('very dim scene tries strong gamma but rejects unchanged coverage',()=>{
 const p=createAdaptiveLightPolicy();assert.equal(samples(p,0,1500,dark,.5),.65);assert.equal(samples(p,1550,5500,dark,.5),1);assert.equal(p.snapshot(5500).decision.accepted,false);
});
test('improvement with substantial FPS loss is rejected',()=>{
 const p=createAdaptiveLightPolicy();samples(p,0,1500,dim,.5);assert.equal(p.snapshot(1500).state,'trial');
 samples(p,1600,4500,dim,.95,150);assert.equal(p.snapshot(4500).gamma,1);assert.equal(p.snapshot(4500).decision.accepted,false);
});
test('brightening reverts active enhancement after consecutive probes',()=>{
 const p=createAdaptiveLightPolicy();samples(p,0,5000,dim,v=>v===1?.5:.95);assert.equal(samples(p,5500,7000,bright,.95),1);
});
test('stale or failed lighting probe forces raw; manual override unchanged',()=>{
 const p=createAdaptiveLightPolicy();samples(p,0,5000,dim,v=>v===1?.5:.95);p.probe(null,5500);assert.equal(p.choose('auto',5500,true),1);assert.equal(p.choose('on',5600,true),.65);assert.equal(p.choose('off',5700,true),1);
});
test('new gameplay phase starts fresh raw baseline',()=>{
 const p=createAdaptiveLightPolicy();samples(p,0,5000,dim,v=>v===1?.5:.95,50,false);assert.equal(p.choose('auto',5050,true),1);
});
test('no pose evidence prevents unnecessary trial in empty room',()=>{
 const p=createAdaptiveLightPolicy();for(let t=0;t<6000;t+=50){if(t%500===0)p.probe(dark,t);const gamma=p.choose('auto',t,true);p.observe({t,gamma,coverage:0,pose:false,age:20});}assert.equal(p.snapshot(6000).gamma,1);
});
