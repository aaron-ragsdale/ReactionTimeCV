// Contact that persists, for hands whose arrival was never observed.
// A fast reach can blur out and reappear already on the target, so waiting for
// an edge crossing would ignore it. Times are frame timestamps in milliseconds.
export const HOLD = Object.freeze({dwellMs:80, maxGapMs:180});

// Returns the time of first contact once it has lasted long enough, else null.
export function createHoldTracker({dwellMs,maxGapMs}=HOLD) {
  const contacts = new Map();
  return {
    reset(){contacts.clear()},
    observe(hand, target, at, inside) {
      const key = hand+'|'+target;
      if (!inside) {contacts.delete(key); return null}
      let c = contacts.get(key);
      if (!c || at-c.last > maxGapMs) contacts.set(key, c={since:at, last:at});
      c.last = at;
      return at-c.since >= dwellMs ? c.since : null;
    }
  };
}

// An on-screen button pressed by holding a hand over it. Each hand must first be
// seen outside, so a hand already resting there cannot press it by accident.
export function createHoldButton({x,y,radius,dwellMs=1200,maxGapMs=300}) {
  let armed = {}, since = {}, last = {};
  function reset(){armed={};since={};last={}}
  function step(hands, at) {
    let progress = 0;
    for (const h of hands) {
      if (Math.hypot(h.x-x,h.y-y) > radius) {
        armed[h.hand] = true;
        delete since[h.hand];
        continue;
      }
      if (!armed[h.hand]) continue;
      if (since[h.hand]===undefined || at-last[h.hand]>maxGapMs) since[h.hand] = at;
      last[h.hand] = at;
      progress = Math.max(progress, Math.min(1,(at-since[h.hand])/dwellMs));
    }
    if (progress < 1) return {progress, pressed:false};
    reset();
    return {progress:1, pressed:true};
  }
  return {x,y,radius,step,reset};
}
