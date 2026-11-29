import { Prop, ease, el, tween, type Stage } from "animator";
import type { Person } from "animator/engine/person";
// Red convertible, facing right: drives with spinning wheels; a seated driver moves with it (seat/unseat).
export default class Convertible extends Prop {
  st: Stage; wheels: SVGElement[] = []; driver: Person | null = null; speed = 0; private last: number;
  constructor(st: Stage, x: number, { color = "#d32f2f" } = {}) {
    super(st, g => {
      const F = 0;
      el("path", { d: `M-105 ${F - 22}Q-108 ${F - 50} -85 ${F - 55}L-30 ${F - 58}L40 ${F - 58}Q85 ${F - 56} 102 ${F - 40}Q110 ${F - 30} 104 ${F - 20}Z`, fill: color }, g);
      el("path", { d: `M-100 ${F - 40}H100`, stroke: "#000", "stroke-opacity": 0.15, "stroke-width": 2 }, g);
      el("rect", { x: -60, y: F - 52, width: 50, height: 4, rx: 2, fill: "#000", opacity: 0.18 }, g);   // door line
      el("path", { d: `M18 ${F - 58}L32 ${F - 88}`, stroke: "#9fc6e0", "stroke-width": 4, "stroke-linecap": "round" }, g); // windshield
      el("path", { d: `M14 ${F - 58}L28 ${F - 86}`, stroke: "#555", "stroke-width": 2, "stroke-linecap": "round" }, g);
      el("circle", { cx: 98, cy: F - 42, r: 5, fill: "#fff6c4", stroke: "#bba", "stroke-width": 1 }, g);    // headlight
      el("rect", { x: -108, y: F - 44, width: 6, height: 8, rx: 2, fill: "#ff8a80" }, g);                     // tail light
      el("rect", { x: -110, y: F - 24, width: 220, height: 6, rx: 3, fill: "#9e9e9e" }, g);                   // bumpers line
    }, { x, y: st.floor, layer: "furniture" });
    this.st = st; this.last = x;
    for (const wx of [-62, 64]) {
      const w = el("g", {}, this.g);
      el("circle", { r: 19, fill: "#222" }, w);
      el("circle", { r: 9, fill: "#cfd3da" }, w);
      el("path", { d: "M-9 0H9M0 -9V9", stroke: "#888", "stroke-width": 2 }, w);
      w.setAttribute("data-x", String(wx));
      this.wheels.push(w);
    }
  }
  bounds() { return { x: this.x - 110, y: this.st.floor - 130, w: 220, h: 130 }; }
  // put a person in the driver's seat: legs hidden, sunk into the seat, hands on the wheel
  async seat(p: Person, ms = 500) {
    p.layer("behind"); p.turn(1);
    p.legL.setAttribute("visibility", "hidden"); p.legR.setAttribute("visibility", "hidden");
    this.driver = p;
    await tween(p, { x: this.x - 20, lift: -26 }, ms, ease.inOut);
    await p.reachTo(this.x + 12, this.st.floor - 68, 300);
  }
  // let the driver out at the left side of the car
  async unseat(ms = 500) {
    const p = this.driver!; this.driver = null;
    await p.lower(200);
    await tween(p, { x: this.x - 140, lift: 0 }, ms, ease.inOut);
    p.legL.setAttribute("visibility", "visible"); p.legR.setAttribute("visibility", "visible");
    p.layer("front");
  }
  // drive to x; the car speeds up and slows down smoothly
  drive(x: number, ms?: number) { return tween(this, { x }, ms ?? Math.abs(x - this.x) * 3.2, ease.inOut); }
  update() {
    super.update();
    const d = this.x - this.last; this.last = this.x; this.speed = d;
    for (const w of this.wheels) w.setAttribute("transform", `translate(${w.getAttribute("data-x")} -19) rotate(${(this.x / 19) * 57.3})`);
    if (this.driver) { this.driver.x = this.x - 20; }
  }
}
