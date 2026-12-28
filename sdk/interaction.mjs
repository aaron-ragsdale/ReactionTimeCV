// Pilot budgets in game coordinates. Re-evaluate with labeled contact trials.
export const reachProfile = Object.freeze({
  minFps:14, maxAge:95, minCoverage:.90, maxStep:18, maxGaps:4,
  maxMultiplier:1.7, maxContactAge:160
});

// Estimate timing pressure from recent complete windows, never from camera FPS.
export function tolerance(samples, profile=reachProfile) {
  const rows=samples.slice(-3);
  if(!rows.length || !rows.at(-1).tracking_ready) return 1;
  const valid=rows.filter(r=>r.tracking_ready && r.pose_fps>0 && Number.isFinite(r.frame_age_p95_ms));
  if(!valid.length)return 1;
  const avg=k=>valid.reduce((s,r)=>s+r[k],0)/valid.length;
  // Quantize cadence so 14.8 and 15.1 fps do not toggle the radius.
  const fps=Math.round(avg('pose_fps')),age=avg('frame_age_p95_ms');
  const cadence=fps>=25?1:fps>=20?1.15:fps>=15?1.3:fps>=10?1.5:1.7;
  const delay=age<=50?1:age<=75?1.15:age<=100?1.3:age<=140?1.5:1.7;
  return Math.min(profile.maxMultiplier,Math.max(cadence,delay));
}
export function contactGeometry(adaptive,scale=1){
  const green=adaptive?Math.round(22*Math.min(1.7,Math.max(1,scale))):22;
  return {contact_mode:adaptive?'adaptive':'fixed',green_radius_px:green,
    red_radius_px:adaptive?8:18,cursor_radius_px:adaptive?green:18};
}
export function eligible(hand,target,age,geometry,objectRadius,profile=reachProfile){
  if(hand.source==='predicted')return false;
  if(geometry.contact_mode==='fixed')return true;
  if(!(age>=0 && age<=profile.maxContactAge))return false;
  // Swept-only crossings should not incur adaptive penalties.
  return target.kind!=='red'||Math.hypot(hand.x-target.x,hand.y-target.y)<=objectRadius+geometry.red_radius_px;
}

// During calibration the player is explicitly asked to hold both hands still.
// Observed motion includes real movement. It is not ground-truth localization error.
export function evaluate(rows,metrics,profile=reachProfile){
  const steps=rows.map(r=>r.hand_step_p95_px);
  const cost=rows.map(r=>r.inference_median_ms);
  const step=steps.every(Number.isFinite)?Math.max(...steps):null;
  const ms=cost.every(Number.isFinite)?cost.reduce((a,b)=>a+b,0)/cost.length:null;
  return {...metrics,step,ms,viable:!!(metrics.stable&&metrics.frames>=18&&
    metrics.fps>=profile.minFps&&metrics.coverage>=profile.minCoverage&&
    metrics.age<=profile.maxAge&&metrics.gaps<=profile.maxGaps&&
    step!==null&&step<=profile.maxStep&&ms!==null)};
}
export function preferCandidate(a,b){
  if(!b.viable)return [false,a.viable?'Keep the viable baseline':'Neither setup passed. Check lighting and hold both hands steady before retesting.'];
  if(!a.viable)return [true,'Alternative met timing, visibility and steady-hand limits'];
  return b.ms<a.ms?[true,'Lower measured inference time within limits']:[false,'Baseline met limits at lower or equal cost'];
}
