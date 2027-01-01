import test from 'node:test';
import assert from 'node:assert/strict';
import {createSound,CUES,SCALE} from '../sound.mjs';

class FakeContext{
  state='suspended';currentTime=0;destination={};pitches=[];
  constructor(){FakeContext.last=this}
  resume(){this.state='running';return Promise.resolve()}
  createOscillator(){return {frequency:{setValueAtTime:f=>this.pitches.push(f),exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}}}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
}
const first=(s,name)=>{FakeContext.last.pitches=[];s.play(name);return FakeContext.last.pitches[0]};
test('cues play only once unlocked and enabled',()=>{
  const s=createSound(FakeContext);
  assert.equal(s.play('green'),false);
  s.unlock();
  for(const name of Object.keys(CUES))assert.equal(s.play(name),true);
  s.enabled=false;
  FakeContext.last.pitches=[];
  assert.equal(s.play('green'),false);
  assert.equal(FakeContext.last.pitches.length,0);
});
test('green hits climb the scale, stay at the top, and restart after a mistake',()=>{
  const s=createSound(FakeContext);
  s.unlock();
  for(const f of SCALE)assert.equal(first(s,'green'),f);
  assert.equal(first(s,'green'),SCALE.at(-1));
  for(const reset of ['red','miss','tick']){
    s.play('green');s.play(reset);
    assert.equal(first(s,'green'),SCALE[0]);
  }
});
test('a browser without audio stays silent instead of failing',()=>{
  const s=createSound(undefined);
  s.unlock();
  assert.equal(s.play('red'),false);
});
