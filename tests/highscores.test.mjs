import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {ANCHORS} from '../hand-projection.mjs';

const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('default and assessment rounds keep separate records and survive export',()=>{
  const previous={'classic|normal|30':{highestScore:50,sessions:1},
    'classic|normal|30|adaptive|guardedTips':{highestScore:900,sessions:4}};
  const context={ANCHORS,activeMode:'classic',activeDifficulty:'normal',sessionDuration:30000,
    roundAnchor:'guardedTips',assisted:true,hits:1,events:[{outcome:'hit_green',reaction_ms:500}],score:100,
    $:()=>({}),renderRecords(){},localStorage:{getItem:()=>JSON.stringify(previous),setItem:(k,v)=>context.saved=v}};
  runInNewContext(source.slice(source.indexOf('const RECORD_KEY'),source.indexOf('function renderRecords'))+';saveRecord();',context);
  context.score=40;
  runInNewContext('saveRecord()',context);
  const records=runInNewContext('cleanRecords(JSON.parse(saved))',context);
  assert.equal(records['classic|normal|30'].highestScore,50);
  assert.equal(records['classic|normal|30|adaptive|guardedTips|hold'].highestScore,100);
  assert.equal(records['classic|normal|30|adaptive|guardedTips|hold'].sessions,2);
  // Scores from before held contact counted are kept, not overwritten.
  assert.equal(records['classic|normal|30|adaptive|guardedTips'].highestScore,900);
  assert.match(source,/newRecord=!aborted&&saveRecord\(\)/);
});
test('recent rounds retain their own event rows and are bounded',()=>{
  const context={activeMode:'classic',activeDifficulty:'easy',MODE_NAMES:{classic:'Classic'},sessionDuration:30000,events:[],roundAnchor:'guardedTips',roundExtension:0,assisted:true,score:0,hits:1,misses:0,redHits:0};
  runInNewContext(source.slice(source.indexOf('const recent=[]'),source.indexOf("const report=$('report')")),context);
  for(let i=1;i<=12;i++){
    context.roundNumber=i;context.events=[{event:i}];
    runInNewContext('rememberRound(false)',context);
  }
  assert.equal(runInNewContext('recent.length',context),10);
  assert.equal(runInNewContext('recent[9].events[0].event',context),3);
});
