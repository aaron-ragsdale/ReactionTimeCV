// Pilot thresholds. Each row is about one second. Age begins at browser delivery.
export const baseline = {model:'smooth',height:360};
export function summarize(rows) {
  const sum = key => rows.reduce((s,r)=>s+(r[key]??0),0);
  const frames = sum('accepted_frames');
  return {
    frames, fps:sum('pose_fps')/rows.length,
    coverage:frames ? rows.reduce((s,r)=>s+r.accepted_frames*r.both_hands_fraction,0)/frames : 0,
    age:Math.max(...rows.map(r=>r.frame_age_p95_ms??Infinity)),
    gaps:sum('render_gaps_over_50ms')/rows.length,
    stable:rows.every(r=>r.tracking_ready)
  };
}
function slow(m){return m.age>85 || m.fps<16 || m.gaps>4}
export function alternative(m){
  if(slow(m))return {model:'smooth',height:240};
  if(m.coverage>=.95)return null;
  return {model:m.age<=45 && m.fps>=23?'standard':'smooth',height:720};
}
export function decide(a,b){
  if(!b.stable || b.frames<18 || !Number.isFinite(b.age))return [false,'Alternative lacked stable tracking'];
  if(slow(a)){
    const faster=b.age<=a.age*.85 || b.fps>=a.fps*1.15 || b.gaps+2<=a.gaps;
    const safe=b.coverage>=a.coverage-.04 && b.age<=a.age+8 && b.fps>=a.fps*.9 && b.gaps<=a.gaps+1;
    return faster&&safe?[true,'Lower resolution improved responsiveness']:[false,'No reliable speed gain without tracking loss'];
  }
  return !slow(b)&&b.coverage>=a.coverage+.05&&b.age<=a.age+25
    ?[true,'Better hand visibility within timing limits']:[false,'Extra detail did not improve tracking enough within timing limits'];
}
