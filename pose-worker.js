// Classic worker matches CVModelLab's pinned execution benchmark.
const VERSION='0.10.36-rc.20260613', CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@'+VERSION;
let model=null,canvas=null,ctx=null;const gammaLuts=new Map();
function gammaCorrect(ctx,source,w,h,gamma){
 ctx.drawImage(source,0,0,w,h);
 const image=ctx.getImageData(0,0,w,h),d=image.data;
 let lut=gammaLuts.get(gamma);if(!lut){lut=Uint8ClampedArray.from({length:256},(_,i)=>255*Math.pow(i/255,gamma));gammaLuts.set(gamma,lut);}
 for(let i=0;i<d.length;i+=4){d[i]=lut[d[i]];d[i+1]=lut[d[i+1]];d[i+2]=lut[d[i+2]];}
 ctx.putImageData(image,0,0);
}
self.onmessage=async({data:m})=>{
 if(m.type==='init'){
  try{
   if(typeof OffscreenCanvas==='undefined')throw Error('OffscreenCanvas unavailable');
   importScripts(CDN+'/vision_bundle.js');
   const api=typeof Vision!=='undefined'?Vision:self.Vision;
   if(!api)throw Error('MediaPipe classic bundle did not expose Vision');
   const wasm=await api.FilesetResolver.forVisionTasks(CDN+'/wasm');
   model=await api.PoseLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:m.model,delegate:m.delegate},canvas:new OffscreenCanvas(1,1),runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
   self.postMessage({type:'ready',connections:api.PoseLandmarker.POSE_CONNECTIONS.map(c=>({start:c.start,end:c.end}))});
  }catch(e){self.postMessage({type:'init-error',message:e.message||String(e)});}return;
 }
 if(m.type!=='frame')return;
 const bitmap=m.bitmap;
 try{
  if(!model)throw Error('Worker model not initialized');
  let input=bitmap;const prepStart=performance.now();
  if(m.gamma!==1){if(!canvas||canvas.width!==bitmap.width||canvas.height!==bitmap.height){canvas=new OffscreenCanvas(bitmap.width,bitmap.height);ctx=canvas.getContext('2d',{willReadFrequently:true});}
   gammaCorrect(ctx,bitmap,bitmap.width,bitmap.height,m.gamma);input=canvas;}
  const t0=performance.now(),result=model.detectForVideo(input,m.at),elapsed=performance.now()-t0;
  const landmarks=result.landmarks.map(pose=>pose.map(p=>({x:p.x,y:p.y,z:p.z,visibility:p.visibility,presence:p.presence})));
  self.postMessage({type:'result',at:m.at,sentAt:m.sentAt,gamma:m.gamma,landmarks,inference:elapsed,prep:t0-prepStart});
 }catch(e){self.postMessage({type:'frame-error',message:e.message||String(e)});}finally{bitmap.close();}
};

