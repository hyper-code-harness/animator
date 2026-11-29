import { Prop, ease, tween, type Stage } from "animator";
// Football: rolls along the ground or flies in an arc; spins as it moves.
export default class Ball extends Prop {
  st: Stage; r = 9;
  constructor(st: Stage, x: number, y = st.floor - 9) {
    super(st, g => {
      const NS = "http://www.w3.org/2000/svg";
      const c = document.createElementNS(NS, "circle"); c.setAttribute("r", "9"); c.setAttribute("fill", "#fff"); c.setAttribute("stroke", "#222"); c.setAttribute("stroke-width", "1.2"); g.appendChild(c);
      const p = document.createElementNS(NS, "path"); p.setAttribute("d", "M0 -4L4 -1L2.5 3.5H-2.5L-4 -1Z"); p.setAttribute("fill", "#222"); g.appendChild(p);
      const q = document.createElementNS(NS, "path"); q.setAttribute("d", "M0 -4V-9M4 -1L8.5 -3M2.5 3.5L5 8M-2.5 3.5L-5 8M-4 -1L-8.5 -3"); q.setAttribute("stroke", "#222"); q.setAttribute("stroke-width", "1"); g.appendChild(q);
    }, { x, y });
    this.st = st;
  }
  bounds() { return { x: this.x - 12, y: this.y - 12, w: 24, h: 24 }; }
  // roll along the ground to x
  async roll(x: number, ms = 900) {
    const turns = (x - this.x) / (2 * Math.PI * this.r) * 360;
    await tween(this, { x, angle: this.angle + turns }, ms, ease.out);
  }
  // fly to (x, y) in an arc of the given height
  async kick(x: number, y: number, height = 80, ms = 800) {
    const x0 = this.x, y0 = this.y, a0 = this.angle, s = { p: 0 };
    const fly = tween(s, { p: 1 }, ms, ease.linear);
    const follow = () => {
      this.x = x0 + (x - x0) * s.p;
      this.y = y0 + (y - y0) * s.p - height * 4 * s.p * (1 - s.p);
      this.angle = a0 + s.p * 720 * Math.sign(x - x0 || 1);
    };
    const t = setFollow(this, follow);
    await fly; t(); follow();
  }
  // drop to the ground with a small bounce
  async drop(ms = 400) { await tween(this, { y: this.st.floor - 9 }, ms, ease.backOut); }
}
// run `fn` every frame until the returned stop function is called
function setFollow(p: Prop, fn: () => void) {
  const orig = p.update.bind(p);
  p.update = () => { fn(); orig(); };
  return () => { p.update = orig; };
}
