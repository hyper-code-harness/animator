import { Prop, ease, el, rnd, tween, type Stage } from "animator";
// Tumbleweed: a dry bush that rolls and bounces along the street — roll(x, ms).
export default class Tumbleweed extends Prop {
  constructor(st: Stage, x: number) {
    super(st, g => { for (let i = 0; i < 10; i++) el("circle", { cx: rnd(-7, 7), cy: rnd(-7, 7), r: rnd(9, 15), fill: "none", stroke: "#9c7b45", "stroke-width": 1.6 }, g); }, { x, y: st.floor - 14 });
  }
  bounds() { return { x: this.x - 20, y: this.y - 20, w: 40, h: 40 }; }
  async roll(x: number, ms = 4000) {
    const y0 = this.y, s = { p: 0 }, x0 = this.x, a0 = this.angle;
    const t = tween(s, { p: 1 }, ms, ease.linear);
    const upd = this.update.bind(this);
    this.update = () => { this.x = x0 + (x - x0) * s.p; this.y = y0 - Math.abs(Math.sin(s.p * Math.PI * 6)) * 14; this.angle = a0 + (x - x0) * 1.6 * s.p; upd(); };
    await t; this.update = upd;
  }
}
