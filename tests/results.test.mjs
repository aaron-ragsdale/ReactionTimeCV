import test from 'node:test';
import assert from 'node:assert/strict';
import {showResults} from '../results.mjs';
import {readFileSync} from 'node:fs';

test('results controls render in memory, update, export and release the chart',async t=>{
  const rows=[{outcome:'hit_green',target_x:50,target_y:20,reaction_ms:460,hand:'left'},
    {outcome:'miss_green',target_x:850,target_y:300},
    {outcome:'hit_red',target_x:300,target_y:80}];
  const controls={},listeners={};
  const dialog={open:true,session:rows,querySelector(selector){
    return controls[selector]??={parentElement:{},replaceChildren(...items){this.items=items},
      set innerHTML(svg){this.firstElementChild={outerHTML:svg,remove:()=>{this.firstElementChild=null}}}};
  },addEventListener(key,fn){listeners[key]=fn}};
  const link={click(){this.clicked=true}};
  globalThis.Option=class {constructor(name,value){this.value=value}};
  globalThis.document={createElement:()=>link};
  t.after(()=>{delete globalThis.document;delete globalThis.Option});
  t.mock.method(globalThis,'setTimeout',fn=>fn());
  await showResults(dialog,rows);
  const plot=controls['#roundPlot'],view=controls['#roundView'],grid=controls['#roundGrid'];
  assert.match(plot.firstElementChild.outerHTML,/Target chart/);
  assert.match(controls['#roundSummary'].textContent,/460 ms/);
  assert.equal(view.items.length,7);
  for(const option of view.items){
    view.value=option.value;
    view.onchange();
    grid.value='6';grid.onchange();
    assert.match(plot.firstElementChild.outerHTML,/1 hits\s+·\s+1 misses/);
    assert.equal(grid.parentElement.hidden,option.value==='targets');
  }
  controls['#roundSave'].onclick();
  assert.ok(link.clicked);
  assert.match(link.download,/^reach-.*\.svg$/);
  listeners.close();
  assert.equal(plot.firstElementChild,null);
  assert.equal(view.onchange,null);
});

test('results load on demand on a separate route',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.equal(html.match(/results\.mjs/g)?.length,1);
  assert.match(html,/async function viewRound\(\)[^]*?await import\('\.\/results\.mjs'\)/);
  assert.match(html,/location.hash='results'/);
  assert.match(html,/id="settings" hidden/);
});
