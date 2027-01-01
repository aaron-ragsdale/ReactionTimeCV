import test from 'node:test';
import assert from 'node:assert/strict';
import {createSound,CUES} from '../sound.mjs';

const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
class FakeContext{
  state='suspended';currentTime=0;notes=0;
  constructor(){FakeContext.last=this}
  resume(){this.state='running';return Promise.resolve()}
  createOscillator(){return {frequency:param(),connect(){},start:()=>this.notes++,stop(){}}}
  createGain(){return {gain:param(),connect(){}}}
}
test('cues play only once unlocked and enabled',()=>{
  const s=createSound(FakeContext);
  assert.equal(s.play('green'),false);
  s.unlock();
  for(const name of Object.keys(CUES))assert.equal(s.play(name),true);
  const before=FakeContext.last.notes;
  s.enabled=false;
  assert.equal(s.play('green'),false);
  assert.equal(FakeContext.last.notes,before);
});
test('a browser without audio stays silent instead of failing',()=>{
  const s=createSound(undefined);
  s.unlock();
  assert.equal(s.play('red'),false);
});
