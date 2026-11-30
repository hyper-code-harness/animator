import { el, wait, type Stage } from "animator";
import type { Person } from "animator/engine/person";
// Revolver in a hero's hand: draw() raises the arm towards a target, fire() flashes the muzzle and returns after the flash.
export default class Revolver {
  g: SVGElement; flash: SVGElement; constructor(public st: Stage, public who: Person) {
    this.g = el("g", { visibility: "hidden" }, st.layer.props);
    el("rect", { x: -2, y: -4, width: 22, height: 6, rx: 1.5, fill: "#3a3a3f" }, this.g);
    el("rect", { x: -4, y: -2, width: 7, height: 12, rx: 2, transform: "rotate(-15)", fill: "#6b4226" }, this.g);
    this.flash = el("path", { d: "M22 -1L40 -10L34 -2L46 2L34 4L40 12Z", fill: "#ffd54a", stroke: "#ff8a00", "stroke-width": 1.5, visibility: "hidden" }, this.g);
    st.add({ update: () => this.place() });
  }
  place() {
    const p = this.who, h = p.handPos();
    // the barrel continues the arm: direction (-facing·sin(arm), cos(arm)); flipped when facing left so the grip hangs down
    const deg = Math.atan2(Math.cos(p.arm), -p.facing * Math.sin(p.arm)) * 180 / Math.PI;
    this.g.setAttribute("transform", `translate(${h.x} ${h.y}) rotate(${deg}) scale(${p.k} ${p.facing * p.k})`);
  }
  async draw(target: { x: number }, ms = 250) {
    this.g.setAttribute("visibility", "visible");
    await this.who.reachTo(target.x, this.st.floor - 112 * this.who.k, ms);
  }
  async fire() {
    this.flash.setAttribute("visibility", "visible");
    await wait(90);
    this.flash.setAttribute("visibility", "hidden");
  }
  holster() { this.g.setAttribute("visibility", "hidden"); return this.who.lower(); }
}
