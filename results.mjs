// Only requested after the player chooses See results.
import {createDataVis} from './sdk/datavis.mjs';

const ready=createDataVis({enabled:true});
export async function showResults(dialog, events){
  const vis=await ready;
  if(dialog.hidden||dialog.session!==events)return;
  const get=id=>dialog.querySelector('#'+id);
  const plot=get('roundPlot'),info=get('roundDetail'),view=get('roundView');
  const grid=get('roundGrid'),save=get('roundSave');
  const {all}=vis.reachSummary(events);
  const penalties=events.filter(e=>e.outcome==='hit_red').length;
  const mode=events[0]?.game_mode;
  const choices=mode==='memory'||mode==='switch';
  get('roundSummary').textContent=(choices?'Correct selections only. ':'')+
    (penalties?penalties+(choices?' incorrect selections':' red hits')+' excluded. ':'')+
    (all.times.length?'Median '+Math.round(all.median)+' ms across '+all.times.length+' timed hits.':'No timed hits.');
  view.replaceChildren(...Object.entries(vis.reachMeasures).map(([key,name])=>new Option(name,key)));
  view.value='targets';grid.value='3';
  let chart;
  function draw(){
    grid.parentElement.hidden=view.value==='targets';
    const options={kind:'reach',reachMetric:view.value,grid:Number(grid.value)};
    if(chart)chart.update(events,options);
    else chart=vis.mount(plot,events,options);
    info.textContent=view.value==='targets'?'Tap a target for its time and hand.':view.value==='relative'?'Each zone is compared with your median for this round.':'Tap a zone to see its counts.';
  }
  function inspect(e){
    const mark=e.target.closest('[data-tip]');
    if(mark)info.textContent=mark.dataset.tip;
  }
  view.onchange=grid.onchange=draw;
  plot.onclick=plot.onfocusin=inspect;
  save.onclick=()=>{
    const blob=new Blob([plot.firstElementChild.outerHTML],{type:'image/svg+xml;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='reach-'+view.value+'.svg';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  };
  draw();
  get('roundTools').hidden=false;
  dialog.addEventListener('close',()=>{
    chart.destroy();
    view.onchange=grid.onchange=plot.onclick=plot.onfocusin=save.onclick=null;
  },{once:true});
}
