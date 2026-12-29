// The game supplies events. The SDK owns chart selection and calculations.
import {createDataVis} from './sdk/datavis.mjs?v=dashboard1';

const ready=createDataVis({enabled:true});
export async function showResults(dialog,events,config={}){
  const vis=await ready;
  if(dialog.hidden||dialog.session!==events)return;
  const dashboard=vis.createDashboard({...config,data:events,sport:'reaction'});
  const get=id=>dialog.querySelector('#'+id);
  const plot=get('roundPlot'),info=get('roundDetail'),view=get('roundView');
  const grid=get('roundGrid'),save=get('roundSave'),title=get('chartTitle');
  const metrics=get('insights');
  metrics.replaceChildren();
  for(const {label,value,unit} of dashboard.metrics){
    const block=document.createElement('div'),name=document.createElement('small'),number=document.createElement('strong');
    name.textContent=label;
    number.textContent=value.toLocaleString(undefined,{maximumFractionDigits:2})+unit;
    block.append(name,number);
    metrics.append(block);
  }
  get('roundSummary').textContent=dashboard.summary;
  if(!dashboard.views.length){info.textContent='No chartable events for this round.';return}
  const {views,allowExport,allowCustomization}=dashboard;
  const names=new Map();
  view.replaceChildren(...views.map(v=>new Option(v.title,v.id)));
  view.value=views[0].id;
  grid.value='3';
  save.hidden=!allowExport;
  title.parentElement.hidden=!allowCustomization;
  let chart;
  function draw(){
    const current=views.find(v=>v.id===view.value);
    grid.parentElement.hidden=!allowCustomization||!current.zones;
    title.placeholder=current.title;
    title.value=names.get(current.id)||'';
    const options={grid:Number(grid.value),title:title.value.trim()||current.title};
    if(chart)chart.select(current.id,options);
    else chart=dashboard.mount(plot,current.id,options);
    info.textContent=current.hint;
  }
  function inspect(e){
    const mark=e.target.closest('[data-tip]');
    if(mark)info.textContent=mark.dataset.tip;
  }
  view.onchange=grid.onchange=draw;
  title.oninput=()=>{names.set(view.value,title.value);draw()};
  plot.onclick=plot.onfocusin=inspect;
  save.onclick=allowExport?()=>{
    const blob=new Blob([chart.exportSVG()],{type:'image/svg+xml;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='reach-'+(dashboard.mode||'round')+'-'+view.value+'.svg';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  }:null;
  draw();
  get('roundTools').hidden=false;
  dialog.addEventListener('close',()=>{
    chart.destroy();
    metrics.replaceChildren();
    title.oninput=view.onchange=grid.onchange=plot.onclick=plot.onfocusin=save.onclick=null;
  },{once:true});
}
