// Pure SVG renderer shared by DataVis and OpenSportSense SDK.
export const catalog={
  'Data charts':{bar:'Bar chart',line:'Line chart',area:'Area chart',scatter:'Scatter plot',bubble:'Bubble plot',histogram:'Histogram',box:'Box plot',donut:'Donut chart',treemap:'Treemap',cloud:'Word cloud',heat:'Heat map'},
  'Numbers':{number:'Single number',cards:'Metric cards',profile:'Data profile'},
  'Multiple variables':{multiLine:'Multi-line',groupBar:'Grouped bars',groupHorizontal:'Horizontal groups',stackBar:'Stacked bars',stackArea:'Stacked area',stream:'Streamgraph',combo:'Bar + line',radar:'Radar',venn:'Venn diagram',correlation:'Correlation matrix'},
  'More charts':{pie:'Pie chart',horizontal:'Horizontal bars',diverging:'Diverging bars',trend:'Scatter + trend',pictogram:'Pictogram',bullet:'Bullet graph',gantt:'Gantt chart',waterfall:'Waterfall',pyramid:'Pyramid',candle:'Candlestick'},
  'ReactionTimeCV':{reach:'Reaction heat map'},
  'Basketball':{basketball:'Shot chart',basketHeat:'Court heat map',zones:'Shot accuracy'},
  'Football':{football:'Play locations',fieldHeat:'Field heat map',yards:'Yards per play'},
  'Tennis':{tennis:'Ball placement',tennisHeat:'Court heat map',serve:'Serve placement'},
  'Soccer':{soccer:'Pitch locations',pitchHeat:'Pitch heat map'}
};
export const kinds=Object.assign({},...Object.values(catalog));
export const palettes={
  Lagoon:['#08796b','#ef783d','#477dd8','#9d61bd','#cc4864','#93af39','#2d9fb2'],
  Sunset:['#cc4c36','#f9a13d','#8259ad','#16688c','#a06d44','#1a9883'],
  Indigo:['#5048bc','#24a9a7','#e775ae','#f09b34','#3068a9','#78a53e']
};
export const escapeXML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const E=escapeXML;
const finite=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(Number(v));
const fmt=x=>Number(x.toPrecision(4)).toLocaleString('en-US',{maximumFractionDigits:5});
const bounds=(a,zero=false)=>{
  let lo=zero?0:Infinity,hi=zero?0:-Infinity;
  for(const x of a){lo=Math.min(lo,x);hi=Math.max(hi,x)}
  return lo===hi?[lo-0.5,hi+0.5]:[lo,hi];
};
const scale=([a,b],p,q)=>x=>p+(q-p)*(x-a)/(b-a);
const groups=(rows,key)=>{
  const m=new Map();
  for(const r of rows){const k=String(r[key]??'').trim()||'(blank)';if(!m.has(k))m.set(k,[]);m.get(k).push(r)}
  return [...m];
};
export function sportOf(kind){
  return Object.keys(catalog).find(k=>Object.hasOwn(catalog[k],kind))||'Data charts';
}
export const spatial=k=>['scatter','trend','bubble','heat','basketball','basketHeat','zones','football','fieldHeat','tennis','tennisHeat','serve','soccer','pitchHeat'].includes(k);
export function infer(rows){
  const cols=Object.keys(rows[0]||{});
  const find=re=>cols.find(c=>re.test(c.replace(/[ _-]/g,'')));
  const nums=cols.filter(c=>rows.slice(0,100).filter(r=>finite(r[c])).length>Math.min(100,rows.length)*.55);
  const x=find(/^(x|locx|shotx|landingx|ballx|startx|xcoord|xcoordinate|xposition|longitude|lon|bounc(e)?x|servex)$/i)||nums[0];
  const y=find(/^(y|locy|shoty|landingy|bally|starty|ycoord|ycoordinate|bouncey|servey|yposition|latitude|lat)$/i)||nums.find(c=>c!==x);
  const category=find(/^(player|team|category|type|stroke|playtype|name|label)$/i)||cols.find(c=>!nums.includes(c))||cols[0];
  return {x,y,category,text:find(/^(text|notes|description|comment|words)$/i)||category,
    group:find(/^(result|outcome|group|team|class|label|type)$/i)||'',value:find(/^(value|speed|points|score|yards|gain|count|weight|size)$/i)||nums.find(c=>c!==x&&c!==y)||y||x,
    made:find(/^(made|shotmadeflag|result|outcome|success)$/i)};
}
function surface(sport,w,h){
  const line=(a,b,c,d)=>`<path d="M${a*w} ${b*h}L${c*w} ${d*h}"/>`;
  const box=(x,y,b,d)=>`<rect x="${x*w}" y="${y*h}" width="${b*w}" height="${d*h}"/>`;
  const circle=(x,y,r)=>`<circle cx="${x*w}" cy="${y*h}" r="${r*w}"/>`;
  let marks='',fill='#ebf3f4',stroke='white';
  if(sport==='Tennis'){
    fill='#296b86';marks=line(0,.125,1,.125)+line(0,.875,1,.875)+line(.5,0,.5,1)+box(18/78,.125,42/78,.75)+line(18/78,.5,60/78,.5);
  }else if(sport==='Basketball'){
    fill='#f1d3a4';stroke='#9b6539';
    const r=23.75/50*w,a=.105*w,b=h/2,c=a+Math.sqrt(r*r-(.44*h)**2);
    marks=box(0,.34,.38,.32)+circle(.38,.5,.12)+circle(.105,.5,.015)+line(.08,.44,.08,.56)+
      `<path d="M0 ${.06*h}H${c}A${r} ${r} 0 0 1 ${c} ${.94*h}H0"/>`;
  }else if(sport==='Soccer'){
    fill='#277559';marks=line(.5,0,.5,1)+circle(.5,.5,.087)+box(0,.203,.157,.594)+box(.843,.203,.157,.594)+box(0,.365,.052,.27)+box(.948,.365,.052,.27);
  }else if(sport==='Football'){
    fill='#226b52';
    for(let i=1;i<24;i++){
      marks+=line(i/24,0,i/24,1);
      if(i%2===0&&i>2&&i<22)marks+=`<text x="${i*w/24}" y="33" stroke="none" fill="white">${Math.min(i-2,22-i)*5}</text>`;
    }
  }
  return '<rect width="'+w+'" height="'+h+'" fill="'+fill+'"/><g stroke="'+stroke+'" stroke-width="2" opacity=".84" fill="none">'+box(0,0,1,1)+marks+'</g>';
}
export const numericColumns=rows=>Object.keys(rows[0]||{}).filter(c=>rows.slice(0,200).some(r=>finite(r[c])));
export function stats(values){
  const present=values.filter(v=>v!=null&&String(v).trim()!=='');
  const a=present.filter(finite).map(Number).sort((a,b)=>a-b);
  const n=a.length,sum=a.reduce((s,x)=>s+x,0),mean=n?sum/n:null;
  return {count:present.length,unique:new Set(present).size,missing:values.length-present.length,
    numeric:n>0&&n===present.length,valid:n,sum:n?sum:null,mean,
    median:n?(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2:null,
    sd:n>1?Math.sqrt(a.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)):null,min:a[0],max:a.at(-1)};
}
export const metrics={mean:'Mean',median:'Median',sd:'Sample SD',min:'Minimum',max:'Maximum',sum:'Sum',count:'Nonempty',missing:'Missing',unique:'Unique',rows:'Rows',columns:'Columns'};
const metricLabel=x=>x==null?'—':Number.isInteger(x)?x.toLocaleString('en-US'):Number(x.toPrecision(7)).toLocaleString('en-US',{maximumSignificantDigits:7});
function paired(rows,a,b){
  let n=0,mx=0,my=0,xx=0,yy=0,xy=0;
  for(const r of rows){
    if(!finite(r[a])||!finite(r[b]))continue;
    const x=+r[a],y=+r[b],dx=x-mx,dy=y-my;
    n++;mx+=dx/n;my+=dy/n;xx+=dx*(x-mx);yy+=dy*(y-my);xy+=dx*(y-my);
  }
  return {n,mx,my,slope:xx?xy/xx:null,r:xx&&yy?Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))):null};
}

// ReactionTimeCV stores the target center in game pixels, independent of camera resolution.
function validReach(r){
  return ['hit_green','miss_green'].includes(r.outcome)&&finite(r.target_x)&&finite(r.target_y)&&r.target_x>=0&&r.target_x<=960&&r.target_y>=0&&r.target_y<=540;
}
function symbol(x,y,miss,color,r){
  if(!miss)return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="2"/>`;
  const path=`M${x-r} ${y-r}l${2*r} ${2*r}M${x+r} ${y-r}l${-2*r} ${2*r}`;
  return [r*.97,r*.59].map((sw,i)=>`<path d="${path}" stroke="${i?color:'white'}" stroke-width="${sw}" stroke-linecap="round"/>`).join('');
}
export function reachSummary(rows,across=3){
  const cols=[3,4,6].includes(+across)?+across:3,down=cols===6?4:3;
  const cells=Array.from({length:cols*down},()=>({times:[],hits:0,misses:0}));
  const all={times:[],hits:0,misses:0};
  for(const row of rows){
    if(!validReach(row))continue;
    const x=+row.target_x,y=+row.target_y;
    const i=Math.min(cols-1,Math.floor(x*cols/960)),j=Math.min(down-1,Math.floor(y*down/540));
    for(const c of [all,cells[j*cols+i]]){
      if(row.outcome==='miss_green')c.misses++;
      else{
        c.hits++;
        if(finite(row.reaction_ms)&&+row.reaction_ms>0)c.times.push(+row.reaction_ms);
      }
    }
  }
  for(const c of [all,...cells]){
    c.attempts=c.hits+c.misses;
    c.rate=c.attempts?100*c.hits/c.attempts:null;
    const p=stats(c.times);
    c.median=p.median;c.mean=p.mean;
  }
  return {cells,cols,down,all};
}
export const reachMeasures={targets:'Target chart',relative:'Where were you faster?',median:'Median reaction time',mean:'Mean reaction time',rate:'Green hit rate',attempts:'Green targets',misses:'Missed green targets'};

export function renderSVG(rows,options={}){
  if(!Array.isArray(rows)||!rows.length)throw Error('No rows match. Change the filter or dataset.');
  const o={kind:'bar',bins:14,...infer(rows),...options},k=o.kind;
  if(!Object.hasOwn(kinds,k))throw Error('Unknown chart type');
  const sport=sportOf(k),court=['Tennis','Basketball','Football','Soccer'].includes(sport),colors=Object.hasOwn(palettes,o.palette)?palettes[o.palette]:palettes.Lagoon;
  const bins=Math.min(50,Math.max(3,Math.round(+o.bins||14)));
  const categories=[...new Set(rows.map(r=>String(r[o.group]??'')))];
  const index=new Map(categories.map((v,i)=>[v,i]));
  let s='',used=rows.length,notes=[],legend=false;
  const text=(x,y,t,size=14,anchor='middle',fill='#465d66')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${E(t)}</text>`;
  const tip=(t,shape)=>`<g tabindex="0" role="img" aria-label="${E(t)}" data-tip="${E(t)}"><title>${E(t)}</title>${shape}</g>`;
  const color=r=>o.group?colors[index.get(String(r[o.group]??''))%colors.length]:colors[0];
  const rect=(x,y,w,h,c,rx=3)=>`<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}" rx="${rx}" fill="${c}"/>`;
  const line=(x,y,a,b,c='#dae5e6',sw=1)=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="${sw}"/>`;
  const axis=(domain,horizontal)=>{
    const pos=scale(domain,horizontal?82:394,horizontal?802:45);
    if(horizontal&&o.tickLabels?.length){
      const a=o.tickLabels;
      a.forEach((v,i)=>{if(i%Math.ceil(a.length/7)===0)s+=text(pos(i+1),417,String(v).slice(0,12),12)});
      return pos;
    }
    for(let i=0;i<6;i++){
      const n=domain[0]+(domain[1]-domain[0])*i/5,p=pos(n);
      s+=horizontal?text(p,417,fmt(n)):line(82,p,802,p)+text(73,p+5,fmt(n),13,'end');
    }
    return pos;
  };
  function requireData(n){if(!n)throw Error('No usable values. Check column mappings and coordinate range.');used=n}
  const cols=Object.keys(rows[0]);
  const multi=Object.hasOwn(catalog['Multiple variables'],k);
  const fields=multi?[...new Set(o.fields??numericColumns(rows).slice(0,4))]:[];
  const col=i=>colors[i%colors.length];
  const short=(t,n=14)=>String(t).length>n?String(t).slice(0,n-1)+'…':String(t);
  const label=r=>String(r[o.category]??'(blank)');
  const aggregate=(rs,f)=>{
    const v=rs.filter(r=>finite(r[f])).map(r=>+r[f]);
    if(!v.length)return null;
    const sum=v.reduce((a,b)=>a+b,0);
    return (o.reduce==='sum'||(!o.reduce&&o.agg==='sum'))?sum:sum/v.length;
  };
  function limit(a,n){if(a.length>n)notes.push('First '+n+' of '+a.length);return a.slice(0,n)}
  function keys(names){
    const spacing=780/names.length;
    names.forEach((name,i)=>{
      const x=30+i*spacing;
      s+=tip(name,rect(x,455,13,13,col(i))+text(x+19,467,short(name,Math.floor((spacing-20)/8)),13,'start'));
    });
  }
  if(k==='reach'){
    const hit=o.selection?' correct':o.completedOnly?' reaches':' hits';
    const missed=o.selection?' wrong':' missed';
    const errorLabel=o.selection?'Wrong':'Miss';
    const {cells,cols,down,all}=reachSummary(rows,o.grid);
    requireData(all.attempts);
    const mode=Object.hasOwn(reachMeasures,o.reachMetric)?o.reachMetric:'median';
    const relative=mode==='relative',speed=relative||mode==='targets'||mode==='median'||mode==='mean',rate=mode==='rate';
    const show=n=>n==null?'—':Math.round(n)+(speed?' ms':rate?'%':'');
    const metric=relative||mode==='targets'?'median':mode;
    const peak=Math.max(...cells.map(c=>c[metric]||0),1);
    const colors=relative?['#007962','#98e3cb','#e8e7f5','#bdbbfd','#3437ad']:speed?['#087d83','#6ad5c6','#ffe5a0','#ffac7b','#bd4063']:rate?['#bd4063','#ffac7b','#ffe5a0','#6ad5c6','#087d83']:['#ede9ff','#cdc0ff','#9f84f1','#7250cc','#432488'];
    const labels=relative?['100+ faster','1–99 faster','Same','1–99 slower','100+ slower']:speed?['<500','500–649','650–799','800–949','950+ ms']:rate?['<20%','20–39%','40–59%','60–79%','80–100%']:['0','','','','Max '+(peak===1&&!all[mode]?0:peak)];
    const w=672/cols,h=378/down;
    s+=text(84,25,all.hits+hit+(o.completedOnly?'':'   ·   '+all.misses+(o.selection?' wrong':' misses'))+'   ·   '+all.times.length+(o.selection?' timed correct':' timed hits'),15,'start','#483887');
    s+=text(756,25,(relative||mode==='targets'?'Median   ':'Overall   ')+show(all[metric]),16,'end','#30215e');
    if(mode==='targets'){
      const dots=rows.filter(validReach).map((r,i)=>{
        const ms=finite(r.reaction_ms)&&+r.reaction_ms>0?+r.reaction_ms:null;
        const miss=r.outcome==='miss_green';
        const color=miss?'#d40938':ms==null?'#59637d':ms<all.median?'#007962':'#3437ad';
        return {x:84+.7*r.target_x,y:41+.7*r.target_y,miss,color,
          tag:miss?errorLabel:ms==null?'Hit':Math.round(ms)+'',
          info:['Target '+(r.event??i+1),miss?errorLabel:ms==null?'Hit without time':ms+' ms',r.hand,r.target_x+', '+r.target_y].filter(Boolean).join(' · ')};
      });
      s+=rect(83,40,674,380,'#c9cde7',9)+rect(85,42,670,376,'#f5f6ff',8);
      for(const i of [1,2])s+=line(84+224*i,41,84+224*i,419,'#d9dcf1')+line(84,41+126*i,756,41+126*i,'#d9dcf1');
      // Keep exact locations marked when neighboring targets would cover each other.
      let leaders='';
      if(dots.length<=100){
        const placed=[];
        for(const p of dots.sort((a,b)=>b.miss-a.miss)){
          const free=(x,y)=>placed.every(q=>Math.hypot(q.x-x,q.y-y)>22);
          if(!free(p.x,p.y)){
            search:for(const radius of [22,30,40,50]){
              for(let i=0;i<16;i++){
                const a=p.x+radius*Math.cos(i*Math.PI/8),b=p.y+radius*Math.sin(i*Math.PI/8);
                if(a<94||a>746||b<52||b>408||!free(a,b))continue;
                leaders+=line(p.x,p.y,a,b,p.color,2)+symbol(p.x,p.y,false,p.color,4);
                p.x=a;p.y=b;break search;
              }
            }
          }
          placed.push(p);
        }
      }
      const occupied=dots.map(p=>[p.x,p.y,11,11]);
      let tags='',marks='';
      for(const p of dots.sort((a,b)=>a.miss-b.miss)){
        const {x,y,miss,tag,color,info}=p;
        if(o.targetLabels!==false&&dots.length<=100){
          const half=tag.length*4.5+3;
          for(const [dx,dy] of [[0,-22],[0,23],[half+13,0],[-half-13,0],[half+8,-18],[-half-8,18],[-half-8,-18],[half+8,18]]){
            const a=x+dx,b=y+dy;
            if(a-half<68||a+half>772||b<44||b>419||occupied.some(([u,v,w,h])=>Math.abs(a-u)<half+w&&Math.abs(b-v)<10+h))continue;
            occupied.push([a,b,half,10]);
            tags+=line(x,y,a,b,color,1)+'<g data-tip="'+E(info)+'">'+rect(a-half,b-9,2*half,18,'white',4)+'<g font-weight="700">'+text(a,b+5,tag,14,'middle',color)+'</g></g>';
            break;
          }
        }
        marks+=tip(info,symbol(x,y,miss,color,9));
      }
      s+=leaders+tags+marks;
      for(const [x,c,t,m] of [[114,'#007962','Faster than median'],[357,'#3437ad','At median or slower'],[624,'#d40938',errorLabel,true]])
        if(!m||!o.completedOnly)s+=symbol(x,456,m,c,8)+text(x+17,461,t,15,'start','#30215e');
      notes.push('Times in ms'+(leaders?' · lines connect crowded targets to their locations':'')+(all.hits>all.times.length?' · gray = untimed hit':''));
    }else{
    s+=rect(80,37,680,386,'#e5e3f2',14);
    cells.forEach((c,i)=>{
      const a=i%cols,b=Math.floor(i/cols),x=84+a*w,y=41+b*h;
      const v=c[metric],delta=Math.round(v-all.median),empty=!c.attempts||v==null;
      const level=relative?(delta<=-100?0:delta<0?1:delta===0?2:delta<100?3:4):speed?[500,650,800,950].filter(n=>v>=n).length:rate?Math.min(4,Math.floor(v/20)):Math.round(v/peak*4);
      const color=empty?'#f6f6fc':colors[level],fg=empty?'#645e7d':(speed||rate?level===0||level===4:level>=3)?'white':'#282046';
      const label=!c.attempts?'—':v==null?'No time':relative?(delta===0?'Same':Math.abs(delta)+' ms '+(delta<0?'faster':'slower')):show(v);
      const detail=!c.attempts?(o.selection?'No selections':'No targets'):speed?c.times.length+' timed'+(o.completedOnly?'':' · '+c.misses+missed):o.completedOnly?'reaches':c.hits+' / '+c.attempts+hit;
      const zone=(down===3?['Top','Middle','Bottom'][b]:'Row '+(b+1))+' '+(cols===3?['left','center','right'][a]:'column '+(a+1));
      s+=tip(zone+' · '+(relative?show(v)+' · ':'')+label+' · '+c.hits+hit+(o.completedOnly?'':' · '+c.misses+missed)+' · '+c.times.length+' timed',
        rect(x+2,y+2,w-4,h-4,color,10)+
        '<g font-weight="700">'+text(x+w/2,y+h/2-1,label,relative?(cols===6?11:cols===4?16:21):cols===6?17:25,'middle',fg)+'</g>'+
        text(x+w/2,y+h/2+21,detail,cols===6?10:14,'middle',fg));
    });
    colors.forEach((color,i)=>{s+=rect(107+i*128,436,119,9,color,4)+text(166+i*128,464,labels[i],13)});
    notes.push('Screen view · top left = (0, 0) · '+(speed?(o.selection?'correct selections only':o.completedOnly?'completed reaches':'green hits only'):rate?(o.selection?'correct ÷ selections':'hits ÷ green targets'):'counts per zone'));
    }
  }else if(k==='number'||k==='cards'||k==='profile'){

    if(k==='profile'){
      const profiles=cols.map(c=>stats(rows.map(r=>r[c])));
      const totals=[rows.length,cols.length,profiles.filter(p=>p.numeric).length,profiles.reduce((a,p)=>a+p.missing,0)];
      ['Rows','Columns','Numerical','Missing cells'].forEach((t,i)=>{
        const x=20+i*201;
        s+=rect(x,22,191,76,'#eaf5f2',10)+text(x+14,46,t,14,'start')+text(x+14,80,metricLabel(totals[i]),24,'start',col(0));
      });
      const offset=Math.min(Math.floor((cols.length-1)/9),Math.max(0,Math.floor(+o.page||0)))*9;
      const pos=[25,200,274,340,417,498,580,657,737,815];
      const row=(v,y,head)=>v.map((t,i)=>text(pos[i],y,short(t,i===0?13:i===1?10:9),head?12:12,i===0?'start':'end',head?'#54746a':'#143631')).join('');
      s+=row(['Column','Type','Missing','Unique','Mean','Median','SD','Min','Max','Sum'],130,true);
      cols.slice(offset,offset+9).forEach((c,i)=>{
        const p=profiles[offset+i],y=161+34*i,vals=[p.mean,p.median,p.sd,p.min,p.max,p.sum].map(v=>p.numeric?metricLabel(v):'—');
        const v=[c,p.numeric?'Number':'Mixed/text',p.missing,p.unique,...vals];
        s+=tip(v.join(' · '),rect(16,y-21,810,31,i%2?'white':'#f2f6f5')+row(v,y,false));
      });
      notes.push('Columns '+(offset+1)+'–'+Math.min(offset+9,cols.length)+' of '+cols.length);
    }else{
      const p=stats(rows.map(r=>r[o.value]));
      p.rows=rows.length;p.columns=cols.length;
      const names=k==='number'?[Object.hasOwn(metrics,o.metric)?o.metric:'mean']:['mean','median','sd','min','max','sum','count','missing','unique'];
      names.forEach((key,i)=>{
        const big=k==='number',w=big?780:252,h=big?350:132,x=30+i%3*264,y=big?50:22+Math.floor(i/3)*143;
        const v=metricLabel(p[key]);
        s+=tip(metrics[key]+' · '+v,rect(x,y,w,h,'#edf6f3',14)+text(x+w/2,y+h*.31,metrics[key],big?24:16)+text(x+w/2,y+h*.74,v,Math.min(big?110:38,w/(v.length*.72)),'middle',col(0)));
      });
      notes.push(['rows','columns'].includes(o.metric)&&k==='number'?'Filtered dataset':o.value+' · '+p.valid+' numeric · SD uses n−1');
    }
  }else if(multi){
    if(fields.length<2||fields.length>6)throw Error('Select two to six columns.');
    if(k==='correlation'){
      const d=350/fields.length;
      fields.forEach((a,i)=>{
        s+=text(235,64+d*(i+.5),short(a,22),14,'end')+text(250+d*(i+.5),46,short(a,Math.floor(d/8)),13);
        fields.forEach((b,j)=>{
          const {r,n}=paired(rows,a,b),v=r==null?'—':r.toFixed(2),x=250+j*d,y=59+i*d;
          s+=tip(a+' × '+b+' · r '+v+' · n '+n,rect(x,y,d-2,d-2,'#edf2f3')+'<g opacity="'+Math.abs(r||0)+'">'+rect(x,y,d-2,d-2,r<0?'#bc4d25':'#08796b')+'</g>'+text(x+d/2,y+d/2+5,v,15,'middle',Math.abs(r)>.65?'white':'#153931'));
        });
      });
      notes.push('Pearson r · paired numeric rows · — unavailable');
    }else if(k==='venn'){
      if(fields.length>3)throw Error('Select two or three membership columns.');
      const masks=Array(8).fill(0);
      for(const r of rows){
        let mask=0;
        fields.forEach((f,i)=>{const v=String(r[f]??'').trim().toLowerCase();
          if(!/^(|0|1|true|false|yes|no)$/.test(v))throw Error('Use 1/0, true/false or yes/no membership columns.');
          if(/^(1|true|yes)$/.test(v))mask|=1<<i;
        });masks[mask]++;
      }
      const three=fields.length===3;
      [[330,three?160:220],[510,three?160:220],[420,300]].slice(0,fields.length).forEach(([x,y],i)=>{
        s+='<circle cx="'+x+'" cy="'+y+'" r="135" fill="'+col(i)+'" fill-opacity=".45" stroke="'+col(i)+'"/>';
      });
      const pos=three?[[0,0],[280,140],[560,140],[420,126],[420,365],[333,252],[507,252],[420,210]]:[[0,0],[290,220],[550,220],[420,220]];
      pos.forEach(([x,y],i)=>{if(i)s+=tip(fields.filter((_,j)=>i&(1<<j)).join(' ∩ ')+' only · '+masks[i],text(x,y,masks[i],21))});
      keys(fields);notes.push('Exclusive counts · outside '+masks[0]+' · areas illustrative');
    }else{
      let gs=groups(rows,o.category);
      if(gs.every(([v])=>finite(v)))gs.sort((a,b)=>+a[0]-b[0]);
      const series=gs.map(([name,rs])=>({name,v:fields.map(f=>aggregate(rs,f))}));
      if(series.some(g=>g.v.includes(null)))throw Error('Each category needs a numeric observation for each selected column.');
      const stacked=['stackArea','stream','stackBar'].includes(k);
      const data=limit(series,k==='groupHorizontal'?8:k==='radar'?5:['multiLine','stackArea','stream'].includes(k)?500:16);
      const n=data.length,all=data.flatMap(g=>g.v);
      if((stacked||k==='radar')&&all.some(v=>v<0))throw Error('Choose nonnegative values for this chart.');
      notes.push((o.reduce==='sum'?'Sum':'Mean')+' by '+o.category);
      if(k==='groupHorizontal'){
        const range=bounds(all,true),X=scale(range,155,794),step=350/n;
        for(let i=0;i<=5;i++){
          const v=range[0]+i*(range[1]-range[0])/5;
          s+=line(X(v),36,X(v),398)+text(X(v),419,fmt(v),13);
        }
        s+=line(X(0),36,X(0),398,'#8ca8a2',1.5);
        data.forEach(({name,v},i)=>{
          const y=40+i*step,h=.81*step/v.length;
          s+=text(144,y+step*.43+4,short(name,16),13,'end');
          v.forEach((x,j)=>{s+=tip(name+' · '+fields[j]+' · '+fmt(x),rect(Math.min(X(0),X(x)),y+j*h,Math.abs(X(x)-X(0)),h-1,col(j),1))});
        });
        keys(fields);
      }else if(k==='radar'){
        if(fields.length<3)throw Error('Choose three to six measures for the radar axes.');
        const maximum=Math.max(...all,1e-12);
        const point=(i,r)=>[420+Math.sin(i*2*Math.PI/fields.length)*r,224-Math.cos(i*2*Math.PI/fields.length)*r];
        function ring(v,fill,stroke){return '<polygon points="'+v.map((x,i)=>point(i,x).join(',')).join(' ')+'" fill="'+fill+'" fill-opacity=".18" stroke="'+stroke+'" stroke-width="2"/>'}
        for(const r of [40,80,120,160])s+=ring(fields.map(()=>r),'none','#cbdeda');
        fields.forEach((f,i)=>{s+=line(420,224,...point(i,160))+text(...point(i,190),short(f,16))});
        data.forEach(({name,v},i)=>{s+=tip(name+' · '+v.map(fmt).join(' / '),ring(v.map(a=>160*a/maximum),col(i),col(i)))});
        keys(data.map(g=>g.name));notes.push('Shared maximum '+fmt(maximum));
      }else{
        const total=data.map(g=>g.v.reduce((a,b)=>a+b,0));
        const max=Math.max(...total);
        const range=k==='stream'?[-max/2||-1,max/2||1]:stacked?[0,max||1]:bounds(all,true);
        const Y=axis(range,false),step=720/n,X=i=>82+(i+.5)*step;
        const base=total.map(t=>k==='stream'?-t/2:0);
        data.forEach((g,i)=>{if(i%Math.ceil(n/10)===0)s+=text(X(i),418,short(g.name,9),12)});
        if(['multiLine','stackArea','stream'].includes(k)&&n<2)throw Error('Select an axis with at least two distinct values.');
        fields.forEach((f,j)=>{
          const top=data.map((g,i)=>base[i]+g.v[j]),points=top.map((v,i)=>X(i)+','+Y(v));
          const path=points.join(' ');
          if(k==='multiLine'||k==='combo'&&j>0)s+='<polyline fill="none" stroke="'+col(j)+'" stroke-width="3" points="'+path+'"/>';
          if(k==='stream'||k==='stackArea'){
            const bottom=base.map((v,i)=>X(i)+','+Y(v)).reverse().join(' ');
            s+='<polygon points="'+path+' '+bottom+'" fill="'+col(j)+'" opacity=".9"/>';
          }
          data.forEach(({name,v},i)=>{
            const a=Y(top[i]),b=Y(base[i]),w=step*.8/(k==='groupBar'?fields.length:1);
            const bar=['groupBar','stackBar'].includes(k)||k==='combo'&&j===0;
            const shape=bar?rect(X(i)-step*.4+(k==='groupBar'?w*j:0),Math.min(a,b),w,Math.abs(a-b),col(j),1):
              '<circle cx="'+X(i)+'" cy="'+a+'" r="'+(n>80?2:4)+'" fill="'+col(j)+'" stroke="white" stroke-width=".6"/>';
            s+=tip(name+' · '+f+' · '+fmt(v[j]),shape);
            if(stacked)base[i]=top[i];
          });
        });
        keys(fields);
      }
    }
  }else if(['gantt','bullet','pictogram','horizontal','pyramid','waterfall','diverging','candle'].includes(k)){
    const dates=k==='gantt'&&rows.some(r=>/^\d{4}-\d\d-\d\d/.test(String(r[o.start])));
    const date=v=>finite(v)?(dates?NaN:+v):!dates?NaN:/^\d{4}-\d\d-\d\d/.test(String(v))?Date.parse(v):NaN;
    const data=k==='gantt'?rows.map(r=>[label(r),date(r[o.start]),date(r[o.end])]).filter(([,a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&a<=b):
      k==='candle'?rows.map(r=>[label(r),...[o.open,o.close,o.low,o.high].map(f=>finite(r[f])?+r[f]:NaN)]).filter(([,a,b,l,h])=>l<=Math.min(a,b)&&h>=Math.max(a,b)):
      k==='waterfall'?rows.filter(r=>finite(r[o.value])).map(r=>[label(r),+r[o.value]]):
      groups(rows,o.category).map(([name,rs])=>[name,o.agg==='count'&&k!=='bullet'?rs.length:aggregate(rs,o.value),k==='bullet'?aggregate(rs,o.target):0]).filter(([,a,b])=>a!=null&&b!=null);
    if(!data.length)throw Error('No valid rows. Check the mapped values and interval ordering.');
    const waterfall=k==='waterfall';
    const a=limit(data,waterfall?14:12),vals=a.flatMap(v=>v.slice(1));
    if(['gantt','candle','waterfall'].includes(k))used=data.length;
    if(['pictogram','pyramid','bullet'].includes(k)&&vals.some(v=>v<0))throw Error('Use nonnegative measures.');
    if(waterfall||k==='diverging'||k==='candle'){
      let running=0;
      const bars=a.map(([name,v,c,l,h])=>{
        if(k==='candle')return [name,v,c,l,h];
        const start=waterfall?running:0;running=start+v;return [name,start,running,start,running];
      });
      if(waterfall)bars.push(['Total',0,running,0,running]);
      const Y=axis(bounds(bars.flatMap(r=>r.slice(1)),k!=='candle'),false),w=720/bars.length;
      if(k!=='candle')s+=line(82,Y(0),802,Y(0),'#567773',2);
      bars.forEach(([name,u,v,l,h],i)=>{
        const x=82+(i+.5)*w;
        s+=tip(name+' · '+(k==='candle'?[u,v,l,h].map(fmt).join(' / '):fmt(v-u)),
          (k==='candle'?line(x,Y(l),x,Y(h),'#24403c',2):'')+rect(x-w*.31,Math.min(Y(u),Y(v)),w*.62,Math.max(1,Math.abs(Y(u)-Y(v))),col(waterfall&&i===a.length?2:v<u?1:0)))+text(x,418,short(name,7),12);
        if(waterfall&&i<bars.length-1)s+=line(x+w*.31,Y(v),x+w*.69,Y(v),'#557578');
      });
    }else if(k==='pyramid'){
      const sum=a.reduce((x,r)=>x+r[1],0);
      if(!sum)throw Error('Choose a positive total.');
      a.sort((x,y)=>x[1]-y[1]);let y=0;
      for(const [i,[name,v]] of a.entries()){
        const z=Math.sqrt(y*y+v/sum);
        const pts=[[340-310*y,32+y*375],[340+310*y,32+y*375],[340+310*z,32+z*375],[340-310*z,32+z*375]];
        s+=tip(name+' · '+fmt(v),'<polygon fill="'+col(i)+'" stroke="white" stroke-width="3" points="'+pts.join(' ')+'"/>')+text(659,55+i*30,short(name,11)+' · '+fmt(v),13,'start',col(i));y=z;
      }
    }else{
      const range=bounds(vals,k!=='gantt'),X=scale(range,207,780),step=350/a.length;
      const unit=Math.max(1,Math.ceil(range[1]/18));
      a.forEach(([name,v,b],i)=>{
        const y=46+(i+.5)*step,h=Math.min(34,step*.63);
        let mark='',desc=fmt(v);
        if(k==='pictogram'){
          for(let t=0;t<v/unit;t++){
            const x=220+t*31;
            mark+='<g opacity="'+Math.min(1,v/unit-t)+'"><circle cx="'+x+'" cy="'+(y-7)+'" r="4" fill="'+col(i)+'"/>'+rect(x-6,y-2,12,13,col(i))+'</g>';
          }
          mark+=text(810,y+5,fmt(v),13,'end');
        }else if(k==='bullet'){
          for(const p of [1,.8,.5])mark+=rect(207,y-h/2,573*p,h,p===1?'#edf2f0':p===.8?'#d6e4e1':'#bdd7d2');
          mark+=rect(207,y-h/4,X(v)-207,h/2,col(0))+line(X(b),y-h/2,X(b),y+h/2,'#162a32',4);desc+=' · target '+fmt(b);
        }else{
          const start=k==='gantt'?v:0,end=k==='gantt'?b:v;
          mark=rect(Math.min(X(start),X(end)),y-h/2,Math.max(1,Math.abs(X(start)-X(end))),h,col(i));
          if(k==='gantt')desc=[v,b].map(x=>dates?new Date(x).toISOString().slice(0,10):fmt(x)).join(' → ');
        }
        s+=text(190,y+5,short(name,21),14,'end')+tip(name+' · '+desc,mark);
      });
      if(k==='bullet')notes.push(o.value+' · black tick = '+o.target+' · bands at 50% and 80% of scale');
      if(k==='pictogram')notes.push('1 icon = '+unit+' · faded icon = remainder');
      else for(let i=0;i<=4;i++){
        const v=range[0]+(range[1]-range[0])*i/4;
        s+=text(X(v),420,dates?new Date(v).toISOString().slice(0,10):fmt(v),12);
      }
    }
  }else if(spatial(k)||k==='line'||k==='area'){

    let data=rows.filter(r=>finite(r[o.x])&&finite(r[o.y])&&(k!=='bubble'||finite(r[o.value])));
    requireData(data.length);
    const heat=k==='heat'||k.endsWith('Heat')||k==='zones';
    const dims={Basketball:[50,50],Tennis:[78,36],Football:[120,160/3],Soccer:[105,68]};
    const [w,h]=!court?[720,349]:sport==='Basketball'?[388,388]:sport==='Soccer'?[595,385]:[760,sport==='Tennis'?351:338];
    let X,Y;
    if(court){
      const [xmax,ymax]=o.units==='native'?dims[sport]:o.units==='percent'?[100,100]:[1,1];
      X=x=>x*w/xmax;Y=y=>(o.flip?1-y/ymax:y/ymax)*h;
      data=data.filter(r=>r[o.x]>=0&&r[o.x]<=xmax&&r[o.y]>=0&&r[o.y]<=ymax);
      requireData(data.length);
      notes.push('x 0–'+fmt(xmax)+' · y 0–'+fmt(ymax));
      s+='<g transform="translate('+(840-w)/2+' '+(222-h/2)+')">'+surface(sport,w,h);
    }else{
      const xx=axis(bounds(data.map(r=>+r[o.x])),true), yy=axis(bounds(data.map(r=>+r[o.y]),k==='area'),false);
      X=x=>xx(x)-82;Y=y=>yy(y)-45;
      s+=text(440,443,o.xlabel||o.x)+text(82,26,o.ylabel||o.y,14,'start')+'<g transform="translate(82 45)">';
    }
    let key='';
    if(k==='serve'){
      for(const x of [18/78,.5])for(const y of [.125,.5]){
        const n=data.filter(r=>X(+r[o.x])/w>=x&&X(+r[o.x])/w<x+21/78&&Y(+r[o.y])/h>=y&&Y(+r[o.y])/h<y+.375).length;
        key+=rect(x*w+6,y*h+6,44,23,'#143b50')+text(x*w+28,y*h+23,n,14,'middle','white');
      }
      notes.push('Count per service box');
    }
    if(heat){
      const cells=new Map(),ny=Math.max(2,Math.round(bins*h/w));
      let valid=0;
      for(const r of data){
        const outcome=String(r[o.made]??'').trim().toLowerCase();
        if(k==='zones'&&! /^(made|make|miss|missed|0|1|true|false|yes|no)$/.test(outcome))continue;
        const a=Math.max(0,Math.min(bins-1,Math.floor(X(+r[o.x])*bins/w))),b=Math.max(0,Math.min(ny-1,Math.floor(Y(+r[o.y])*ny/h)));
        const id=a+','+b,v=cells.get(id)||{a,b,n:0,made:0};
        v.n++;valid++;if(/^(made|make|1|true|yes)$/.test(outcome))v.made++;cells.set(id,v);
      }
      requireData(valid);
      const max=Math.max(...[...cells.values()].map(v=>v.n)),ramp=['#a1e3dd','#4bc5b4','#f1df71','#ff9952','#e64638'];
      for(const {a,b,n,made} of cells.values()){
        const z=k==='zones'?made/n:n/max;
        const label=k==='zones'?made+'/'+n+' made · '+Math.round(z*100)+'%':n+' events';
        s+=tip(label,'<g opacity=".88">'+rect(a*w/bins+.6,b*h/ny+.6,w/bins-1.2,h/ny-1.2,ramp[Math.min(4,Math.floor(z*5))],2)+'</g>');
      }
      key+=text(274,472,'0',13,'end')+ramp.map((c,i)=>rect(282+i*40,460,39,12,c,1)).join('')+text(490,472,k==='zones'?'100% made':max+' events',13,'start');
    }else{
      if(k==='trend'){
        const p=paired(data,o.x,o.y);
        if(p.slope==null)throw Error('A trend needs two different X values.');
        let [a,b]=bounds(data.map(r=>+r[o.x]));
        const [lo,hi]=bounds(data.map(r=>+r[o.y]));
        if(p.slope){
          const u=[lo,hi].map(y=>p.mx+(y-p.my)/p.slope);
          a=Math.max(a,Math.min(...u));b=Math.min(b,Math.max(...u));
        }
        const pred=x=>p.my+p.slope*(x-p.mx);
        s+=tip('Least squares · slope '+fmt(p.slope),line(X(a),Y(pred(a)),X(b),Y(pred(b)),'#162a32',3));
        notes.push('Slope '+fmt(p.slope)+' · R² '+(p.r==null?'—':fmt(p.r*p.r)));
      }
      const connected=k==='line'||k==='area';
      if(connected){
        data.sort((a,b)=>a[o.x]-b[o.x]);
        const pts=data.map(r=>X(+r[o.x])+','+Y(+r[o.y])).join(' ');
        if(k==='area')s+='<polygon points="0,'+Y(0)+' '+pts+' '+w+','+Y(0)+'" fill="'+colors[0]+'" opacity=".15"/>';
        s+='<polyline points="'+pts+'" fill="none" stroke="'+colors[0]+'" stroke-width="3"/>';
      }
      const max=data.reduce((m,r)=>Math.max(m,Math.abs(+r[o.value])||0),1);
      const shots=k==='basketball'&&o.made;
      legend=!shots&&!!o.group&&!connected;
      if(shots)key+=symbol(328,466,false,'#007962',7)+text(345,471,'Make',15,'start')+symbol(451,466,true,'#d40938',7)+text(468,471,'Miss',15,'start');
      if(data.length>3000)notes.push('First 3,000 markers');
      for(const r of data.slice(0,3000)){
        const radius=k==='bubble'?3+19*Math.sqrt(Math.abs(+r[o.value])/max):connected?3:5;
        const label=[o.group&&r[o.group],(o.xlabel||o.x)+' '+(o.tickLabels?.[r[o.x]-1]??r[o.x]),(o.ylabel||o.y)+' '+r[o.y],k==='bubble'&&o.value+' '+r[o.value]].filter(Boolean).join(' · ');
        if(shots){
          const result=String(r[o.made]).trim().toLowerCase();
          const miss=/^(miss|missed|false|0|no)$/.test(result);
          const made=/^(made|make|true|1|yes)$/.test(result);
          if(miss||made){
            s+=tip((miss?'Miss':'Make')+' · '+label,symbol(X(+r[o.x]),Y(+r[o.y]),miss,miss?'#d40938':'#007962',6));
            continue;
          }
          s+=tip('Unknown result · '+label,symbol(X(+r[o.x]),Y(+r[o.y]),false,'#717783',5));
          continue;
        }
        s+=tip(label,`<circle cx="${X(+r[o.x])}" cy="${Y(+r[o.y])}" r="${radius}" fill="${connected?colors[0]:color(r)}" stroke="white" stroke-width="1.3" opacity=".9"/>`);
      }
    }
    s+='</g>'+key;
  }else if(k==='cloud'){
    const counts=new Map();
    for(const r of rows)for(const word of String(r[o.text]??'').toLowerCase().match(/[\p{L}\p{N}']+/gu)||[])counts.set(word,(counts.get(word)||0)+1);
    const ranked=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,90),placed=[];
    if(!ranked.length)throw Error('Choose a column containing words.');
    for(const [i,[word,n]] of ranked.entries()){
      const size=Math.min(590/word.length,12+52*Math.sqrt(n/ranked[0][1])/(1+i*.04)),w=word.length*size*.69+12,h=size*1.25;
      if(size<9)continue;
      for(let j=0;j<1700;j++){
        const x=420+Math.cos(j*.35)*j*.29,y=224+Math.sin(j*.35)*j*.16;
        if(x<w/2||x>840-w/2||y<h/2||y>445-h/2||placed.some(p=>Math.abs(p.x-x)<(w+p.w)/2&&Math.abs(p.y-y)<(h+p.h)/2))continue;
        placed.push({x,y,w,h});s+=tip(word+' · '+n,text(x,y+size*.33,word,size,'middle',colors[i%colors.length]));break;
      }
    }
    notes.push(placed.length+' words shown');
  }else if(k==='box'){
    const data=rows.filter(r=>finite(r[o.value]));requireData(data.length);
    const y=axis(bounds(data.map(r=>+r[o.value])),false),gs=groups(data,o.category).slice(0,10);
    gs.forEach(([name,rs],i)=>{
      const x=82+(i+.5)*720/gs.length,v=rs.map(r=>+r[o.value]).sort((a,b)=>a-b);
      const q=[0,.25,.5,.75,1].map(a=>v[Math.round((v.length-1)*a)]);
      s+=tip(name+' · min / Q1 / median / Q3 / max · '+q.map(fmt).join(' / '),line(x,y(q[0]),x,y(q[4]),colors[0],2)+rect(x-24,y(q[3]),48,Math.max(2,y(q[1])-y(q[3])),colors[0])+line(x-25,y(q[2]),x+25,y(q[2]),'#fcb747',3))+text(x,420,name.slice(0,9));
    });
    notes.push('First 10 groups · '+o.value);
  }else{
    let values=[];
    if(k==='histogram'){
      const v=rows.filter(r=>finite(r[o.value])).map(r=>+r[o.value]);requireData(v.length);
      const [lo,hi]=bounds(v),step=(hi-lo)/bins;
      values=Array.from({length:bins},(_,i)=>[fmt(lo+i*step)+' – '+fmt(lo+(i+1)*step),0]);
      v.forEach(x=>values[Math.min(bins-1,Math.floor((x-lo)/step))][1]++);
    }else{
      const agg=k==='yards'?'mean':o.agg||'count';
      const data=rows.filter(r=>agg==='count'||finite(r[o.value]));requireData(data.length);
      values=groups(data,o.category).map(([label,rs])=>[label,agg==='count'?rs.length:rs.reduce((a,r)=>a+Number(r[o.value]),0)/(agg==='mean'?rs.length:1)]).sort((a,b)=>b[1]-a[1]);
      notes.push(agg==='count'?'Count':agg+' of '+o.value);
    }
    if(k==='pie'||k==='donut'||k==='treemap'){
      if(values.some(v=>v[1]<0))throw Error('Choose a nonnegative measure for proportions.');
      const sum=values.reduce((a,v)=>a+v[1],0);
      if(!sum)throw Error('Proportions need a positive total.');
      if(values.length>8)values=[...values.slice(0,7),['Other',values.slice(7).reduce((a,v)=>a+v[1],0)]];
      let start=0,x=25,y=30,w=790,h=400;
      values.forEach(([name,n],i)=>{
        if(!n)return;
        const p=n/sum,c=colors[i%colors.length],label=name+' · '+fmt(n)+' ('+fmt(100*p)+'%)';
        if(k==='pie'){
          const point=t=>[245+175*Math.sin(t*2*Math.PI),227-175*Math.cos(t*2*Math.PI)];
          const mid=(start+p/2)*2*Math.PI;
          const shape=p>=1?'<circle cx="245" cy="227" r="175" fill="'+c+'"/>':
            '<path transform="translate('+(i===0&&o.explode?12*Math.sin(mid):0)+' '+(i===0&&o.explode?-12*Math.cos(mid):0)+')" d="M245 227 L'+point(start)+' A175 175 0 '+(p>.5?1:0)+' 1 '+point(start+p)+'Z" stroke="white" stroke-width="2" fill="'+c+'"/>';
          s+=tip(label,shape)+rect(475,65+i*42,14,14,c)+text(502,78+i*42,short(name,20)+' · '+fmt(100*p)+'%',15,'start');
        }else if(k==='donut'){
          const length=2*Math.PI*143;
          s+=tip(label,`<circle transform="rotate(-90 245 227)" cx="245" cy="227" r="143" fill="none" stroke="${c}" stroke-width="67" stroke-dasharray="${p*length} ${length}" stroke-dashoffset="${-start*length}"/>`)+rect(475,65+i*42,14,14,c)+text(502,78+i*42,name.slice(0,21)+' · '+fmt(n),16,'start');
        }else{
          const f=p/(1-start),wide=w>=h,a=wide?w*f:w,b=wide?h:h*f;
          s+=tip(label,rect(x,y,a-3,b-3,c,6)+(a>62&&b>38?text(x+a/2,y+b/2,name.slice(0,Math.floor(a/10)),16,'middle','white'):''));
          if(wide){x+=a;w-=a}else{y+=b;h-=b}
        }
        start+=p;
      });
      if(k==='donut')s+=text(245,237,fmt(sum),34);
    }else{
      if(k!=='histogram'&&values.length>16){notes.push('Top 16');values=values.slice(0,16)}
      const Y=axis(o.percent?[0,100]:bounds(values.map(v=>v[1]),true),false),step=720/values.length;
      values.forEach(([name,n],i)=>{
        const x=82+i*step;
        s+=tip(name+' · '+fmt(n),rect(x+step*.09,Math.min(Y(0),Y(n)),step*.82,Math.max(1,Math.abs(Y(0)-Y(n))),n<0?colors[1]:colors[0]));
        if(o.showValues&&step>36)s+=text(x+step/2,Math.min(Y(0),Y(n))-7,fmt(n),12);
        if(k!=='histogram'||i%Math.ceil(bins/7)===0)s+=text(x+step/2,418,(k==='histogram'?name.split(' – ')[0]:name).slice(0,Math.max(4,Math.floor(step/8))),13);
      });
    }
  }
  if(legend){
    const list=categories.slice(0,6);
    list.forEach((v,i)=>{const x=420-list.length*61+i*122;s+=rect(x,453,12,12,colors[i%colors.length])+text(x+17,464,v.slice(0,13),13,'start')});
    if(categories.length>6)notes.push('First 6 legend entries');
  }
  if(used!==rows.length)notes.push((rows.length-used)+' excluded');
  if(!spatial(k)&&!['line','area'].includes(k)){
    if(o.xlabel)s+=text(445,443,o.xlabel);
    if(o.ylabel)s+=text(82,26,o.ylabel,14,'start');
  }
  if(o.originalCount!=null)notes.push('Averages from '+o.originalCount+' rows');
  const title=String(o.title||(k==='reach'&&Object.hasOwn(reachMeasures,o.reachMetric)?reachMeasures[o.reachMetric]:kinds[k])).slice(0,62);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 ${o.note||o.filterNote?600:552}" role="group" aria-label="${E(title)}" font-family="system-ui,sans-serif" text-anchor="middle"><style>[data-tip]{cursor:pointer}[data-tip]:hover,[data-tip]:focus{filter:brightness(.78);outline:none}</style><rect width="840" height="600" fill="white"/>${text(24,32,title,title.length>48?17:21,'start','#133836')}<g transform="translate(0 35)">${s}</g>${text(420,538,[used.toLocaleString('en-US')+' rows',...notes].join(' · '),13)}
  ${text(420,561,short(o.note||'',88),15,'middle','#33255e')}
  ${text(420,584,short(o.filterNote||'',105),13)}</svg>`;
}
