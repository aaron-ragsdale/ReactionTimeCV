import assert from 'node:assert/strict';
import fs from 'node:fs';
const elements={},noop=()=>{};
const values={setupMode:'manual',gameMode:'classic',difficulty:'normal',duration:'30',projectionExtension:'0.5',handAnchor:'fingers',cameraResolution:'auto',engineMode:'auto',lightMode:'off',delegateMode:'GPU'};
function make(id){
 return {style:{},parentElement:{},querySelector:noop,dispatchEvent:noop,setAttribute:noop,focus:noop,createTHead(){return this},createTBody(){return this},insertRow(){return this},insertCell(){return this},id,value:values[id]||'',checkValidity:()=>true,addEventListener(k,f){this[k]=f},classList:{toggle:noop,contains:()=>false},replaceChildren:noop,add:noop,getContext:()=>({}),play:noop,videoWidth:640,videoHeight:360,append:noop};
}
globalThis.document={getElementById(id){return elements[id]??=make(id)},createElement:make,addEventListener:noop,head:{append:s=>s.onload()}};
globalThis.location={search:'?test'};
globalThis.window={scrollTo:noop,addEventListener:noop};
globalThis.Option=class{};
globalThis.requestAnimationFrame=noop;
globalThis.Vision={FilesetResolver:{forVisionTasks:noop},PoseLandmarker:{createFromOptions:()=>({close:noop})}};
let selected,failed=false;
const cameraTrack={getSettings:()=>({deviceId:'external'}),stop:noop,applyConstraints:async c=>{if(failed)throw Error('bad constraints')}};
navigator.mediaDevices={getUserMedia:async c=>{selected=c;return {active:true,getVideoTracks:()=>[cameraTrack],getTracks:()=>[cameraTrack]}},enumerateDevices:async()=>[{deviceId:'external',kind:'videoinput'}]};
const html=fs.readFileSync('index.html','utf8');
const source=html.split('<script type="module">')[1].split('</script>')[0]+`
export {pumpVideo,trackingFailure,deliveryMode,directCPU,reportSample,trial,checking,modelReady,advanceCountdown,finish};
export {gate,preview,playing,startRequested,countdownUntil,canStart,route};
export function stable(){
  trackingReady=true;
  const now=performance.now();
  cameraReadyAt=now-5000;
  for(let i=5;i>=0;i--)gate.observe(now-i*220,true);
  perfSamples.push({tracking_ready:true,accepted_frames:25});
  buttons();
}
`;
const absolute=source.replaceAll("from './","from '"+new URL('.',import.meta.url).href);
const app=await import('data:text/javascript;base64,'+Buffer.from(absolute).toString('base64'));
const el=elements;
const sample=(coverage,age=25)=>{app.stable();for(let i=0;i<4;i++)app.reportSample({model:el.trackingMode.value,observed_frames:30,accepted_frames:30,hand_step_p95_px:6,inference_median_ms:18,render_gaps_over_50ms:0,pose_fps:30,frame_age_p95_ms:age,both_hands_fraction:coverage,tracking_ready:true})};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
await el.cameraBtn.click();assert(app.modelReady);assert(app.checking);
for(let i=0;i<6;i++)app.reportSample({observed_frames:12,tracking_ready:false});
assert.equal(app.trial.profiles.length,0);
assert(el.startBtn.disabled);
sample(.75);await tick();assert.equal(el.trackingMode.value,'standard');assert(el.startBtn.disabled);
sample(.98);assert(!app.checking);app.preview(performance.now());assert(!el.startBtn.disabled);assert.equal(el.lightMode.value,'auto');
const locked=app.gate.profile;
assert(locked);
// Stepping forward to press Start must not disable the button.
app.gate.lose();
app.preview(performance.now());
assert(!el.startBtn.disabled&&!el.fsStartBtn.disabled);
el.startBtn.click();
assert(app.startRequested);
app.advanceCountdown(performance.now()+4000);
assert(!app.playing&&!app.countdownUntil);
el.stopBtn.click();
assert(!app.startRequested);
app.gate.observe(performance.now(),true);
app.advanceCountdown(performance.now());
assert(!app.countdownUntil);

// One click while out of frame arms the start, with no time spent waiting
// deducted from the countdown. A dropout cannot restart the countdown.
app.gate.lose();
el.startBtn.click();
assert(app.startRequested);
const seen=performance.now()+1500;
app.gate.observe(seen,true);app.advanceCountdown(seen);
assert(!app.startRequested);
assert.equal(app.countdownUntil,seen+3000);
assert.equal(el.messageTitle.textContent,'3');
app.gate.lose();
app.advanceCountdown(seen+1500);
assert.equal(app.countdownUntil,seen+3000);
assert.equal(el.messageTitle.textContent,'2');
app.advanceCountdown(seen+3000);
assert(app.playing);
app.finish(seen+33000);
assert.equal(app.gate.profile,locked);

// Pressing Start with a visible marker starts the next countdown immediately.
app.gate.observe(performance.now(),true);app.preview(performance.now());
el.startBtn.click();
assert(app.countdownUntil&&!app.startRequested);
const end=app.countdownUntil;
app.advanceCountdown(end);
assert(app.playing);
app.finish(end+30000);
assert.equal(app.gate.profile,locked);
assert.equal(app.trial.rounds.length,2);
assert.equal(app.trial.profiles.length,2);
location.hash='#results';app.route();
assert.equal(cameraTrack.enabled,false);
location.hash='#play';app.route();
assert.equal(cameraTrack.enabled,true);
assert(!app.canStart(performance.now()));
assert.equal(app.gate.profile,locked);
location.hash='';
el.inputCamera.value='external';
el.cameraStop.click();assert.equal(app.gate.profile,null);el.setupMode.value='auto';await el.cameraBtn.click();assert.equal(selected.video.deviceId.ideal,'external');sample(.8);await tick();sample(.8);await tick();
assert.equal(el.trackingMode.value,'smooth');assert(!app.checking);assert(app.modelReady);
el.cameraStop.click();el.setupMode.value='fixed';el.setupMode.onchange();await el.cameraBtn.click();assert(!app.checking);assert.equal(el.lightMode.value,'off');
el.cameraStop.click();el.setupMode.value='auto';el.setupMode.onchange();await el.cameraBtn.click();failed=true;sample(.9,100);await tick();assert(app.modelReady);assert(!app.checking);
el.cameraStop.click();failed=false;await el.cameraBtn.click();sample(.99);assert(!app.checking);assert.equal(app.trial.profiles.length,1);
el.cameraStop.click();await el.cameraBtn.click();sample(.94,100);await tick();sample(.94,45);assert.equal(el.cameraResolution.value,'240');
el.cameraStop.click();await el.cameraBtn.click();sample(.8);el.cameraStop.click();await tick();assert(!app.modelReady);
el.setupMode.value='manual';el.setupMode.onchange();assert.equal(el.cameraResolution.value,'auto');assert.equal(el.lightMode.value,'off');
console.log('Passed camera selection, model trial, gameplay, rollback, fixed mode, constraint rejection, fast path, downshift, cancellation, manual restore');

el.setupMode.value='auto';el.setupMode.onchange();
el.video.requestVideoFrameCallback=()=>1;
el.video.currentTime=0;el.video.readyState=2;
await el.cameraBtn.click();
const now=performance.now();
app.pumpVideo(now+1400);
assert.equal(app.deliveryMode,'poll');
el.video.currentTime=.033;
// The simulated GPU tracker has no detectForVideo. A failed inference should
// restart on the CPU once, without waiting for a second camera permission.
app.pumpVideo(now+1500);await tick();
assert(app.directCPU);assert(app.modelReady);
assert.equal(el.delegateMode.value,'CPU');assert.equal(el.engineMode.value,'main');
sample(.75);assert(!app.checking);assert.equal(el.trackingMode.value,'smooth');
el.cameraStop.click();
await el.cameraBtn.click();
assert(!app.directCPU);
app.pumpVideo(now+1600);app.pumpVideo(now+8200);
assert(!app.modelReady);assert(!el.saveTrial.disabled);
assert.match(el.messageTitle.textContent,/No camera frames/);
location.search='?test=1&cpu=1';
const cpu=await import('data:text/javascript;base64,'+Buffer.from(absolute+'\n// direct CPU link').toString('base64'));
await el.cameraBtn.click();
assert(cpu.directCPU);assert(cpu.modelReady);assert.equal(el.delegateMode.value,'CPU');
console.log('Passed missing callbacks, automatic CPU retry, camera timeout, and CPU-only link');
