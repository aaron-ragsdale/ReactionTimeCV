// Heuristic, prospective policy. No accuracy claims; coverage and throughput are proxies.
export const DEFAULT_LIGHT_POLICY={probeInterval:500,dimProbes:3,clearProbes:3,baselineMs:2500,trialMs:2500,reviewMs:3500,cooldownMs:10000,minSamples:12,minSpanMs:1200,minImprovement:.08,minRateRatio:.8,targetCoverage:.92,maxAgeP95Ms:100};
const luma=(r,g,b)=>.2126*r+.7152*g+.0722*b;
export function probeLighting(data,w,h){
 if(!data||!Number.isInteger(w)||!Number.isInteger(h)||w<=0||h<=0||data.length!==w*h*4)return null;
 let sum=0,dark=0,bright=0,csum=0,cdark=0,cn=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,v=luma(data[i],data[i+1],data[i+2]);sum+=v;if(v<64)dark++;if(v>=235)bright++;
  if(x>=w*.25&&x<w*.75&&y>=h*.15&&y<h*.85){csum+=v;cn++;if(v<64)cdark++;}
 }
 const n=w*h;return {mean:sum/n,dark:dark/n,bright:bright/n,centerMean:cn?csum/cn:sum/n,centerDark:cn?cdark/cn:dark/n};
}
export function lightingClass(p){
 if(!p||!Number.isFinite(p.mean)||!Number.isFinite(p.dark)||!Number.isFinite(p.centerMean)||!Number.isFinite(p.centerDark))return 'unknown';
 if((p.mean<65&&p.dark>.45)||(p.mean<125&&p.centerMean<60&&p.centerDark>.5))return 'very dim';
 if((p.mean<90&&p.dark>.25)||(p.mean<130&&p.centerMean<80&&p.centerDark>.35))return 'dim';
 if(p.mean>=100&&p.centerMean>=90)return 'clear';
 return 'borderline';
}
function metrics(a,now){
 if(!a.length)return null;const span=now-a[0].t,ages=a.map(x=>x.age).filter(Number.isFinite).sort((a,b)=>a-b);
 return {n:a.length,span,coverage:a.reduce((n,x)=>n+x.coverage,0)/a.length,poseFraction:a.reduce((n,x)=>n+Number(x.pose),0)/a.length,fps:span>0?1000*(a.length-1)/span:0,ageP95:ages.length?ages[Math.ceil(.95*ages.length)-1]:null};
}
export function createAdaptiveLightPolicy(options={}){
 const c={...DEFAULT_LIGHT_POLICY,...options};let gamma=1,state='raw',reason='Waiting for lighting and tracking',lighting='unknown',darkRun=0,clearRun=0,lastProbe=-Infinity,mode='off',history=[],base=null,trialAt=0,cooldownUntil=0,lastDecision=null,phase=null;
 function raw(now,why,cooldown=0){gamma=1;state='raw';reason=why;history=[];base=null;cooldownUntil=now+cooldown;}
 function reset(now=0){gamma=1;state='raw';reason='Waiting for lighting and tracking';lighting='unknown';darkRun=clearRun=0;lastProbe=-Infinity;mode='off';history=[];base=null;trialAt=0;cooldownUntil=now;lastDecision=null;phase=null;}
 function setMode(next,now,playing){
  if(next!==mode){mode=next;raw(now,'Raw control');lastDecision=null;}
  if(phase===null)phase=playing;
  if(playing!==phase){phase=playing;if(mode==='auto')raw(now,'New gameplay phase: measuring raw baseline');}
  if(mode==='on'){gamma=.65;state='forced';reason='Manual gamma 0.65';}
  if(mode==='off'){gamma=1;state='raw';reason='Enhancement off';}
 }
 function probe(p,now){
  lastProbe=now;lighting=lightingClass(p);
  if(lighting==='dim'||lighting==='very dim'){darkRun++;clearRun=0;}
  else if(lighting==='clear'){clearRun++;darkRun=0;}
  else {darkRun=clearRun=0;}
 }
 function observe(v){
  if(mode!=='auto'||!Number.isFinite(v.t)||!Number.isFinite(v.coverage)||Math.abs(v.gamma-gamma)>.001)return;
  history.push({...v,coverage:Math.max(0,Math.min(1,v.coverage))});
  if(state==='raw')history=history.filter(x=>x.t>=v.t-c.baselineMs);
  else if(state==='active')history=history.filter(x=>x.t>=v.t-c.reviewMs);
 }
 function choose(next,now,playing=false){
  setMode(next,now,playing);if(mode!=='auto')return gamma;
  if(now-lastProbe>2000||lighting==='unknown'){if(state!=='raw')raw(now,'Lighting probe unavailable',c.cooldownMs);else reason='Waiting for lighting probe';return gamma;}
  if(clearRun>=c.clearProbes&&state!=='raw'){raw(now,'Scene brightened: return to raw',3000);return gamma;}
  if(state==='raw'){
   if(now<cooldownUntil){reason='Raw cooldown after trial';return gamma;}
   if(darkRun<c.dimProbes){reason='Lighting sufficient or uncertain';return gamma;}
   const m=metrics(history,now);
   if(!m||m.n<c.minSamples||m.span<c.minSpanMs||m.poseFraction<.25){reason='Dim scene: waiting for tracking baseline';return gamma;}
   if(m.coverage>=c.targetCoverage){reason='Dim scene but tracking coverage sufficient';return gamma;}
   base=m;gamma=lighting==='very dim'?.65:.85;state='trial';trialAt=now;history=[];reason='Dim scene + low coverage: testing gamma';return gamma;
  }
  if(state==='trial'&&now-trialAt>=c.trialMs){
   const m=metrics(history,now);
   const benefit=m&&m.n>=c.minSamples&&m.span>=c.minSpanMs&&m.coverage>=Math.min(1,base.coverage+c.minImprovement)&&m.fps>=base.fps*c.minRateRatio&&(m.ageP95===null||m.ageP95<=c.maxAgeP95Ms);
   lastDecision={baseline:base,candidate:m,accepted:!!benefit,gamma};
   if(!benefit){raw(now,'Gamma trial did not improve coverage within latency budget',c.cooldownMs);return gamma;}
   state='active';trialAt=now;history=[];reason='Gamma retained: coverage gain within budget';return gamma;
  }
  if(state==='active'&&now-trialAt>=c.reviewMs){
   const m=metrics(history,now);
   if(!m||m.n<c.minSamples||m.coverage<Math.min(1,base.coverage+c.minImprovement*.5)||m.fps<base.fps*c.minRateRatio||(m.ageP95!==null&&m.ageP95>c.maxAgeP95Ms)){
    lastDecision={baseline:base,candidate:m,accepted:false,gamma};raw(now,'Tracking gain or latency budget lost',c.cooldownMs);return gamma;
   }
   trialAt=now;history=[];reason='Gamma retained after review';
  }
  return gamma;
 }
 return {probe,observe,choose,reset,get state(){return state;},snapshot(now){return {state,gamma,reason,lighting,darkRun,clearRun,baseline:base,window:metrics(history,now),decision:lastDecision};}};
}
