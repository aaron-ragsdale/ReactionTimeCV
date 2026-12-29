// A dashboard describes views, their input rows and the numbers to show beside them.
// No browser, camera, storage or chart rendering is needed to select the views.
import {stats, reachMeasures, kinds, renderSVG} from './datavis-renderer.mjs?v=dashboard1';

const modes=['classic','fullclassic','green','single','shuffle','memory','switch'];
export const dashboardPresets=modes.map(mode=>'reaction-'+mode);
const present=x=>x!=null&&String(x).trim()!=='';
const numeric=x=>present(x)&&Number.isFinite(Number(x));
const timed=r=>numeric(r.reaction_ms)&&+r.reaction_ms>0;
const mapped=r=>numeric(r.target_x)&&numeric(r.target_y)&&r.target_x>=0&&r.target_x<=960&&r.target_y>=0&&r.target_y<=540;
const percent=(n,d)=>d?Math.round(1000*n/d)/10:null;
const labelled=(rows,key)=>rows.filter(r=>present(r[key]));
const maxField=(rows,key)=>rows.reduce((m,r)=>numeric(r[key])?Math.max(m,+r[key]):m,0);
const fmtKey=s=>s.replaceAll('_',' ');
const code=r=>r.outcome==='hit_green'?1:r.outcome==='hit_red'?0:null;

export function createDashboard({data,mode,sport,preset='auto',autoSuggest=true,charts,
  allowCustomization=true,allowExport=true}={}){
  if(!Array.isArray(data)||data.some(r=>!r||typeof r!=='object'||Array.isArray(r)))
    throw TypeError('Provide an array of event rows.');
  if(!['auto','custom',...dashboardPresets].includes(preset))throw Error('Unknown dashboard preset.');
  const explicit=preset.startsWith('reaction-')?preset.slice(9):mode;
  const found=[...new Set(data.map(r=>r.game_mode).filter(present))];
  const game=explicit??(found.length===1?found[0]:undefined);
  const reaction=preset!=='custom'&&(sport==='reaction'||dashboardPresets.includes(preset)||
    (!sport&&(modes.includes(game)||found.some(m=>modes.includes(m))||data.some(r=>mapped(r)&&['hit_green','miss_green','hit_red'].includes(r.outcome)))));
  if(reaction&&found.some(m=>m!==game))throw Error('Select one matching game mode per dashboard.');
  if(preset==='custom'&&!charts?.length)throw Error('Supply chart definitions for a custom dashboard.');
  const views=[],metrics=[];
  let summary='';
  function add(id,title,rows,options,hint='Tap a mark to inspect its value.'){
    if(!rows.length)return;
    if(!id||views.some(v=>v.id===id))throw Error('Choose a unique chart id.');
    if(!Object.hasOwn(kinds,options.kind))throw Error('Unknown chart kind.');
    views.push({id,title,rows,options:{group:'',...options,title},hint,
      zones:options.kind==='reach'&&options.reachMetric!=='targets'});
  }
  function metric(label,value,unit=''){
    if(value!=null&&Number.isFinite(value))metrics.push({label,value,unit});
  }
  function bars(id,title,rows,category,value,agg='mean',hint){
    const valid=labelled(rows,category).filter(r=>agg==='count'||numeric(r[value]));
    add(id,title,valid,{kind:'bar',category,value,agg,percent:value==='Correct (%)',showValues:true},hint);
  }
  function line(id,title,rows,x,y,xlabel,ylabel){
    const valid=rows.filter(r=>numeric(r[x])&&numeric(r[y]));
    if(new Set(valid.map(r=>+r[x])).size>=2)add(id,title,valid,{kind:'line',x,y,xlabel,ylabel});
  }
  function generic(){
    const keys=[...new Set(data.slice(0,500).flatMap(Object.keys))];
    const numbers=keys.filter(k=>!/(^id$|_id$)/i.test(k)&&data.some(r=>numeric(r[k]))&&
      data.every(r=>!present(r[k])||numeric(r[k])));
    const time=numbers.find(k=>/^(time|elapsed_ms|session|event|round|trial|frame|seconds|timestamp)$/i.test(k));
    const measure=numbers.find(k=>/^(speed|duration|score|points|reaction_ms|value|distance|velocity|height)$/i.test(k))||
      numbers.find(k=>k!==time)||numbers[0];
    const group=keys.find(k=>!numbers.includes(k)&&data.some(r=>present(r[k]))&&new Set(data.map(r=>r[k])).size<=16);
    if(measure){
      const label=fmtKey(measure);
      metric('Mean '+label,stats(data.map(r=>r[measure])).mean);
      if(time&&time!==measure)line('trend',label+' over time',data,time,measure,fmtKey(time),label);
      if(group)bars('groups','Mean '+label+' by '+fmtKey(group),data,group,measure);
      add('stats',label+' summary',data,{kind:'cards',value:measure});
      add('distribution',label+' distribution',data,{kind:'histogram',value:measure});
    }
    if(group)bars('counts','Count by '+fmtKey(group),data,group,null,'count');
    if(numbers.length>=2){
      const [x,y]=['x','y'].every(k=>numbers.includes(k))?['x','y']:numbers;
      const pairs=data.filter(r=>numeric(r[x])&&numeric(r[y]));
      add('scatter',fmtKey(y)+' vs '+fmtKey(x),pairs,{kind:'scatter',x,y});
      if(x==='x'&&y==='y')add('locations','Location density',pairs,{kind:'heat',x,y});
    }
    if(!views.length&&keys.length)add('profile','Data overview',data,{kind:'profile'});
  }
  function reactionViews(){
    const choice=game==='memory'||game==='switch',shuffle=game==='shuffle';
    const selections=data.filter(r=>code(r)!=null);
    const hits=selections.filter(r=>code(r)===1);
    const errors=selections.filter(r=>code(r)===0);
    const misses=data.filter(r=>r.outcome==='miss_green');
    const times=hits.filter(timed),timing=stats(times.map(r=>+r.reaction_ms));
    const selectionsWithRate=selections.map(r=>({...r,'Correct (%)':code(r)*100}));
    const attempts=hits.length+misses.length;
    const accuracy=percent(hits.length,choice?selections.length:attempts);
    if(!shuffle)metric(choice?'Selection accuracy':'Green hit rate',accuracy,'%');
    if(timing.median!=null)metric('Median time',Math.round(timing.median),' ms');
    summary=choice?'Each selection counts, including incorrect taps. Times use correct selections.':
      shuffle?'Only completed reaches are logged. Times include travel to the target.':
      'Times use green hits. Red penalties do not count as missed green targets.';
    if(game==='memory'){
      const complete=hits.filter(r=>+r.sequence_complete===1);
      if(data.some(r=>present(r.sequence_complete))){
        metric('Longest completed',maxField(complete,'sequence_length'),' dots');
        metric('Sequences finished',complete.length);
      }
      bars('length','Selection accuracy by sequence length (%)',selectionsWithRate,'sequence_length','Correct (%)','mean',
        'Each tap counts, including retries. The numbers below the bars are sequence lengths.');
      bars('errors','Wrong taps by selected dot',errors,'selected_dot',null,'count','Dot numbers run left to right, starting at the top.');
      bars('steps','Wrong taps by step',errors,'sequence_step',null,'count');
    }
    if(game==='switch'){
      if(data.some(r=>numeric(r.switch_streak)))metric('Best streak',maxField(data,'switch_streak'));
      bars('rules','Selection accuracy by rule (%)',selectionsWithRate,'switch_rule','Correct (%)','mean','Tap a bar for the full rule and accuracy. Unselected boards are excluded.');
      bars('complexity','Mean correct time by rule complexity (ms)',times,'rule_complexity','reaction_ms');
      line('streak','Correct streak by selection',data,'event','switch_streak','Selection','Streak');
    }
    if(shuffle){
      const sides=times.filter(mapped).map(r=>({...r,side:r.target_x<480?'Left':'Right'}));
      bars('sides','Mean reach time by target side (ms)',sides,'side','reaction_ms','mean','Left and right refer to the target on the screen, regardless of which hand touched it.');
      metric('Completed reaches',hits.length);
    }
    if(game==='fullclassic'||shuffle){
      if(hits.some(r=>numeric(r.form_penalty)))metric('Form points lost',hits.reduce((n,r)=>n+(numeric(r.form_penalty)?+r.form_penalty:0),0));
      line('lean','Change in torso lean at hits (degrees)',hits,'event','torso_lean_deg','Event','Degrees from calibration');
      line('scale','Body size in the camera at hits',hits,'event','body_scale_ratio','Event','Ratio to calibration');
      line('visibility','Full body in view before each hit (%)',hits.filter(r=>numeric(r.full_pose_fraction)).map(r=>({...r,visible:100*r.full_pose_fraction})),'event','visible','Event','Visible frames (%)');
      bars('penalties','Form points lost by reason',hits.filter(r=>r.form_penalty>0),'form_reason','form_penalty','sum');
    }
    function timingViews(){
      if(timing.min!=null)metric('Fastest',timing.min,' ms');
      if(timing.sd!=null)metric('Time spread (SD)',Math.round(timing.sd),' ms');
      const elapsed=times.filter(r=>numeric(r.elapsed_ms)).map(r=>({...r,seconds:+r.elapsed_ms/1000}));
      line('pace','Response time through the round',elapsed,'seconds','reaction_ms','Seconds played','Response time (ms)');
      if(times.length>1)add('distribution','Response time distribution (ms)',times,{kind:'histogram',value:'reaction_ms',bins:10,xlabel:'Time (ms)',ylabel:'Count'});
      bars('hands','Mean response time by hand (ms)',times,'hand','reaction_ms');
      add('timing','Response time summary (ms)',times,{kind:'cards',value:'reaction_ms'});
    }
    if(['green','single','shuffle'].includes(game))timingViews();
    // Convert wrong selections only in the derived map rows. Raw exports stay unchanged.
    const points=choice?selections.filter(mapped).map(r=>code(r)?r:{...r,outcome:'miss_green',reaction_ms:''}):
      data.filter(r=>mapped(r)&&(r.outcome==='hit_green'||r.outcome==='miss_green'));
    const hasTime=points.some(r=>r.outcome==='hit_green'&&timed(r));
    const names=choice?{targets:'Selection chart',rate:'Selection accuracy',attempts:'Selections',misses:'Wrong selections'}:
      shuffle?{attempts:'Completed reaches'}:{};
    for(const [id,title] of Object.entries(reachMeasures)){
      if(!hasTime&&['median','mean','relative'].includes(id))continue;
      if(shuffle&&['rate','misses'].includes(id))continue;
      add(id,names[id]||title,points,{kind:'reach',reachMetric:id,selection:choice,completedOnly:shuffle},
        id==='targets'?'Tap a marker to see its event, hand and time.':id==='relative'?'Each zone compares its median with your overall median.':'Tap a zone for details.');
    }
    if(!['green','single','shuffle'].includes(game))timingViews();
    if(!choice&&errors.length)bars('red','Red penalties by hand',errors,'hand',null,'count');
    if(!views.length)bars('outcomes','Recorded outcomes',data,'outcome',null,'count');
    if(!views.length)generic();
  }
  if(preset!=='custom'&&(preset!=='auto'||autoSuggest))(reaction?reactionViews:generic)();
  for(const [i,chart] of (charts||[]).entries()){
    const {id='custom-'+i,title=kinds[chart.kind],hint,filter,...options}=chart;
    add(id,title,filter?data.filter(filter):data,options,hint);
  }
  const selected=id=>{
    const v=views.find(v=>v.id===id);
    if(!v)throw Error('Select an available dashboard view.');
    return v;
  };
  function settings(v,overrides){
    return allowCustomization?{...v.options,...overrides}:v.options;
  }
  return {views,metrics,summary,mode:game,allowCustomization,allowExport,
    renderSVG(id=views[0]?.id,overrides={}){
      const v=selected(id);
      return renderSVG(v.rows,settings(v,overrides));
    },
    mount(element,id=views[0]?.id,overrides={}){
      let chart;
      function select(next,changes={}){
        const v=selected(next);
        const svg=renderSVG(v.rows,settings(v,changes));
        element.innerHTML=svg;
        chart=element.firstElementChild;
      }
      select(id,overrides);
      return {select,exportSVG(){if(!allowExport)throw Error('Export disabled.');return chart.outerHTML},
        destroy(){chart?.remove()}};
    }};
}
