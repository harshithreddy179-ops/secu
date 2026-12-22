// Two tiny clicks made with WebAudio. Off until the visitor turns them on.
let on = false, ctx;
export const enabled = () => on;
export function toggle() { on = !on; if (on) { ctx ||= new AudioContext(); ctx.resume(); click(1); } return on; }
export function click(pitch = 1) {
  if (!on || !ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(2100 * pitch, t); o.frequency.exponentialRampToValueAtTime(340 * pitch, t + 0.03);
  g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.07);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.08);
}
export function thunk() { click(0.35); setTimeout(() => click(0.22), 70); }
