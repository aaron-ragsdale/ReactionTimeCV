// Short synthesized cues, so there are no audio files to load.
// Each note: start frequency, end frequency, start time, length, volume, shape.
export const CUES = Object.freeze({
  tick:[[660,660,0,.09,.25,'sine']],
  go:[[990,990,0,.28,.3,'sine']],
  green:[[880,1320,0,.11,.3,'triangle']],
  red:[[190,110,0,.24,.22,'sawtooth']],
  miss:[[330,220,0,.14,.16,'sine']],
  end:[[660,660,0,.14,.25,'triangle'],[440,440,.16,.3,.25,'triangle']],
  best:[[660,660,0,.12,.25,'triangle'],[830,830,.13,.12,.25,'triangle'],[990,1320,.26,.35,.28,'triangle']]
});
export function createSound(Context=globalThis.AudioContext||globalThis.webkitAudioContext) {
  let context = null, enabled = true;
  return {
    get enabled(){return enabled},
    set enabled(value){enabled=!!value},
    // Browsers only allow audio after a click, so call this from a click handler.
    unlock() {
      if (!Context) return;
      try {
        context ??= new Context();
        if (context.state!=='running') context.resume()?.catch?.(()=>{});
      } catch {context=null}
    },
    play(name) {
      // A suspended context would queue cues and release them all at once later.
      if (!enabled || context?.state!=='running') return false;
      for (const [from,to,delay,length,volume,type] of CUES[name]) {
        const osc = context.createOscillator(), gain = context.createGain();
        const start = context.currentTime+delay, stop = start+length;
        osc.type = type;
        osc.frequency.setValueAtTime(from,start);
        osc.frequency.exponentialRampToValueAtTime(to,stop);
        gain.gain.setValueAtTime(volume,start);
        gain.gain.exponentialRampToValueAtTime(.001,stop);
        osc.connect(gain); gain.connect(context.destination);
        osc.start(start); osc.stop(stop);
      }
      return true;
    }
  };
}
