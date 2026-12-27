// Normalized unmirrored coordinates, per hand. Never feed a prediction back
// into the reference. A missing wrist breaks continuity immediately.
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&(p.visibility??1)>=.55&&(p.presence??1)>=.5;
export function fingertip(){
 let ref;
 return (pose,id,t)=>{
  const wrist=pose?.[id],tips=[2,4,6].map(i=>pose?.[id+i]);
  const mask=tips.map(p=>valid(p)?1:0).join('');
  const index=valid(tips[1])?{x:tips[1].x,y:tips[1].y}:null;
  if(mask==='111'){
   const point={x:tips.reduce((n,p)=>n+p.x,0)/3,y:tips.reduce((n,p)=>n+p.y,0)/3};
   ref=valid(wrist)?{t,point,x:wrist.x,y:wrist.y}:null;
   return {point,source:'observed',mask,index};
  }
  if(ref&&valid(wrist)&&t>ref.t&&t-ref.t<=120){
   const dx=wrist.x-ref.x,dy=wrist.y-ref.y;
   const point={x:ref.point.x+dx,y:ref.point.y+dy};
   if(Math.hypot(dx,dy)<=.16&&valid(point))return {point,source:'predicted',mask,index,age:t-ref.t};
  }
  ref=null;
  return {point:null,source:'missing',mask,index};
 };
}
