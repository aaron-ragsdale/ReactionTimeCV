import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Exercise the same click handler used by Download CSV without starting the camera.
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf("$('csvBtn').addEventListener");
const handler=html.slice(start,html.indexOf("\n}",html.indexOf("function downloadRound",start))+2);
async function download(events){
  let click,blob,downloaded;
  const link={click(){downloaded=this.download}};
  runInNewContext(handler,{
    events,roundNumber:2,assisted:true,roundAnchor:'fingers',roundExtension:.35,W:960,H:540,
    Blob,URL:{createObjectURL:b=>{blob=b}},setTimeout(){},
    document:{createElement:()=>link},$:()=>({addEventListener:(type,fn)=>{click=fn}})
  });
  click();
  assert.match(downloaded,/^reach-session-.*\.csv$/);
  return blob.text();
}
test('preserves screen positions and separates hits, misses and penalties',async()=>{
  const events=[
    {event:1,target_x:0,target_y:540,outcome:'hit_green',hand:'left',reaction_ms:475},
    {event:2,target_x:960,target_y:0,outcome:'miss_green'},
    {event:3,target_x:85,target_y:45,outcome:'hit_red',reaction_ms:200}
  ];
  const [head,...lines]=(await download(events)).split('\r\n');
  const keys=head.split(',');
  assert.equal(new Set(keys).size,keys.length);
  assert.equal(lines.length,events.length);
  lines.forEach((line,i)=>{
    const fields=line.split(',');
    assert.equal(fields.length,keys.length);
    for(const [k,v] of Object.entries({hand:'',reaction_ms:'',...events[i],round:2,screen_width:960,screen_height:540}))
      assert.equal(fields[keys.indexOf(k)],String(v),k);
  });
});
test('quotes commas, newlines and double quotes in optional fields',async()=>{
  const text=await download([{form_reason:'Lean, "left"\ncheck'}]);
  assert.ok(text.includes(',"Lean, ""left""\ncheck",'));
});
