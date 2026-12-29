// Readiness uses observations that actually reached the preview. A temporary
// loss blocks a new start without throwing away the chosen camera profile.
export function createMarkerGate() {
  let first, last, frames, profile;
  function lose() {
    first = last = -Infinity;
    frames = 0;
  }
  function reset() {
    lose();
    profile = null;
  }
  reset();
  function observe(at, visible) {
    if (!visible || !Number.isFinite(at)) return lose();
    if (at <= last) return;
    if (at - last > 300) {
      first = at;
      frames = 0;
    }
    last = at;
    frames++;
  }
  function live(now) {
    return now >= last && now - last <= 250;
  }
  function steady(now) {
    return live(now) && frames >= 5 && last - first >= 1000;
  }
  function lock(now, settings) {
    if (!profile && steady(now)) profile = Object.freeze({...settings});
    return profile;
  }
  return {observe, steady, live, lock, lose, reset, get profile(){return profile}};
}
