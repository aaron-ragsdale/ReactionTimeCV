export const HAND_IDS={left:[15,17,19,21],right:[16,18,20,22]};
export function usable(p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??0)>=.55&&(p.presence??1)>=.5&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;}
export function candidates(pts,ids,W=960,H=540){
 const [w,...f]=ids.map(i=>pts?.[i]);const wrist=usable(w)?{x:(1-w.x)*W,y:w.y*H}:null;
 const points=f.filter(usable),fingerMask=f.map(p=>usable(p)?'1':'0').join('');
 const raw=points.length?{x:points.reduce((n,p)=>n+(1-p.x)*W,0)/points.length,y:points.reduce((n,p)=>n+p.y*H,0)/points.length}:wrist;
 return {wrist,raw,fingerMask,source:points.length?'fingers':wrist?'wrist':'none'};
}
export function selectHands(pts,mode,W=960,H=540){
 if(!pts||pts.length<33)return [];
 return Object.entries(HAND_IDS).flatMap(([hand,ids])=>{
  const c=candidates(pts,ids,W,H),point=mode==='wrist'?c.wrist:c.raw;
  return point?[{hand,points:[{...point,id:'center'}],...point}]:[];
 });
}
export function nearEdge(p,W=960,H=540){return !!p&&(p.x<W*.1||p.x>W*.9||p.y<H*.1||p.y>H*.9);}
