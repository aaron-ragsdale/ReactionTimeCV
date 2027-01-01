// Short synthesized cues, so there are no audio files to load.
// Each note: f start Hz, to end Hz, at start s, len decay s, v volume, type wave,
// and mallet, which adds the brief bright knock of a struck wooden bar.
const C5=523.25, E5=659.26, G5=783.99, C6=1046.5, E6=1318.51;
// Consecutive green hits climb this scale. Every step sounds good after any other.
export const SCALE = Object.freeze([C5,587.33,E5,G5,880,C6,1174.66,E6]);
const mallet = (f,at,v,len=.32) => ({f,at,v,len,mallet:true});
export const CUES = Object.freeze({
  tick:() => [mallet(G5/2,0,.34,.14)],
  go:() => [mallet(C5,0,.24,.5),mallet(G5,.02,.24,.5),mallet(C6,.04,.24,.6)],
  green:step => [mallet(SCALE[step],0,.42),{f:SCALE[step]*2,at:.045,v:.1,len:.22}],
  // Mostly mid-range, because laptop speakers barely reproduce deep bass.
  red:() => [{f:233,to:131,at:0,v:.3,len:.28,type:'triangle'},{f:247,to:139,at:0,v:.24,len:.28,type:'triangle'},
    {f:120,to:60,at:0,v:.4,len:.2}],
  miss:() => [{f:330,to:262,at:0,v:.26,len:.2}],
  complete:() => [mallet(G5,0,.3),mallet(C6,.08,.3),mallet(E6,.16,.32,.45)],
  end:() => [mallet(G5,0,.32,.4),mallet(E5,.15,.32,.4),mallet(C5,.3,.36,.7)],
  best:() => [mallet(C5,0,.32),mallet(E5,.11,.32),mallet(G5,.22,.32),mallet(C6,.33,.38,.8),
    {f:E6,at:.44,v:.12,len:.7},{f:G5*2,at:.52,v:.09,len:.7}]
});
function tone(context,output,{f,to=f,at,v,len,type='sine'}) {
  const osc = context.createOscillator(), gain = context.createGain();
  const start = context.currentTime+at, stop = start+len;
  osc.type = type;
  osc.frequency.setValueAtTime(f,start);
  if (to!==f) osc.frequency.exponentialRampToValueAtTime(to,stop);
  // A few milliseconds of fade-in avoids a click without feeling late.
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.exponentialRampToValueAtTime(v,start+.004);
  gain.gain.exponentialRampToValueAtTime(.0001,stop);
  osc.connect(gain); gain.connect(output);
  osc.start(start); osc.stop(stop);
}
// Leaves headroom for two hands scoring together. A compressor here would
// mute the start of short cues, so the level is simply kept low enough.
export function createOutput(context) {
  const master = context.createGain();
  master.gain.value = .8;
  master.connect(context.destination);
  return master;
}
export function schedule(context,output,name,step=0) {
  for (const note of CUES[name](step)) {
    tone(context,output,note);
    if (note.mallet) tone(context,output,{f:note.f*4,at:note.at,v:note.v*.3,len:.06});
  }
}
export function createSound(Context=globalThis.AudioContext||globalThis.webkitAudioContext) {
  let context = null, output = null, enabled = true, streak = 0;
  return {
    get enabled(){return enabled},
    set enabled(value){enabled=!!value},
    // Browsers only allow audio after a click, so call this from a click handler.
    unlock() {
      if (!Context) return;
      try {
        if (!context) {
          const created = new Context();
          output = createOutput(created);
          context = created;
        }
        if (context.state!=='running') context.resume()?.catch?.(()=>{});
      } catch {context=null}
    },
    play(name) {
      // Count even while muted, so turning sound on mid-round stays in step.
      const step = Math.min(streak,SCALE.length-1);
      if (name==='green') streak++;
      else if (['red','miss','tick'].includes(name)) streak = 0;
      // A suspended context would queue cues and release them all at once later.
      if (!enabled || context?.state!=='running') return false;
      schedule(context,output,name,step);
      return true;
    }
  };
}
