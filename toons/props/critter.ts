import { Prop, ease, el, sound, text, tween, wait, type Stage } from "animator";
// Fairy-tale animals (hare, wolf, bear, fox) and the Kolobok bun: flat side-view figures that talk (bubble + voice) — say(text, { style, text }).
export type Kind = "hare" | "wolf" | "bear" | "fox" | "kolobok";
const HEAD: Record<Kind, number> = { hare: 128, wolf: 112, bear: 150, fox: 100, kolobok: 50 };

export default class Critter extends Prop {
  st: Stage; kind: Kind; facing: number; t = 0; talking = false; bubble: SVGElement; mouth: SVGElement; body: SVGElement; voice?: string;
  constructor(st: Stage, kind: Kind, x: number, o: { facing?: number; scale?: number; voice?: string; y?: number; layer?: "front" | "props" } = {}) {
    let mouth!: SVGElement, body!: SVGElement;
    super(st, g => { body = el("g", {}, g); mouth = draw(kind, body); }, { x, y: o.y ?? st.floor, scale: o.scale ?? 1, layer: o.layer ?? "front" });
    this.st = st; this.kind = kind; this.facing = o.facing ?? 1; this.voice = o.voice; this.mouth = mouth; this.body = body;
    this.bubble = el("g", { visibility: "hidden" }, st.layer.over);
  }
  bounds() { const h = HEAD[this.kind] * this.scale, w = (this.kind === "kolobok" ? 50 : 150) * this.scale; return { x: this.x - w / 2, y: this.y - h - 10, w, h: h + 10 }; }
  update(dt = 0) {
    this.t += dt;
    const k = this.kind === "kolobok" ? 0 : Math.sin(this.t * 2.5) * 1.2;
    this.g.setAttribute("transform", `translate(${this.x} ${this.y + k}) scale(${this.facing * this.scale} ${this.scale})`);
    // the bun rolls: rotate its body around its centre
    this.body.setAttribute("transform", this.kind === "kolobok" ? `rotate(${this.angle} 0 -24)` : "");
    this.mouth.setAttribute("transform", this.talking && Math.sin(this.t * 22) > 0 ? "scale(1 2.2)" : "");
    const z = this.st.cam.w / this.st.W;
    this.bubble.setAttribute("transform", `translate(${this.x} ${this.y - HEAD[this.kind] * this.scale - 6}) scale(${z})`);
  }
  turn(f: number) { this.facing = f; }
  // speech bubble; with a voice the line is spoken and the bubble lasts as long as the clip
  async say(str: string, o: { style?: string; text?: string; ms?: number } = {}) {
    let ms = o.ms ?? 900 + str.length * 55;
    if (this.voice) {
      const c = sound.cue({ kind: "voice", text: o.text ?? str, voice: this.voice, style: o.style });
      const len = sound.length(c.id);
      if (len != null && o.ms == null) ms = Math.max(700, len * 1000 + 250);
    }
    const b = this.bubble; b.replaceChildren();
    const t = text(b, str, { x: 0, y: 0, size: 16, weight: "500", fill: "#222", maxChars: 28 });
    const bb = (t as SVGGraphicsElement).getBBox(), w = bb.width + 26, h = bb.height + 16;
    t.setAttribute("transform", `translate(0 ${-h / 2 - 9 - (bb.y + bb.height / 2)})`);
    b.insertBefore(el("path", { d: bubble(w, h, this.facing * 10), fill: "#fff", stroke: "#b9bfd6", "stroke-width": 1.5, "stroke-linejoin": "round" }), t);
    b.setAttribute("visibility", "visible"); this.talking = true;
    await wait(ms);
    this.talking = false; b.setAttribute("visibility", "hidden");
  }
  // roll along the ground to x (the bun turns as it rolls, then sits upright)
  async roll(x: number, speed = 0.25) {
    const turns = ((x - this.x) / (2 * Math.PI * 24)) * 360;
    await tween(this, { x, angle: this.angle + turns }, Math.abs(x - this.x) / speed, ease.inOut);
    await tween(this, { angle: Math.round(this.angle / 360) * 360 }, 250, ease.out);
  }
  // hop to (x, y) along an arc
  async hop(x: number, y: number, height = 60, ms = 700) {
    const x0 = this.x, y0 = this.y, s = { p: 0 };
    const upd = this.update.bind(this);
    this.update = (dt?: number) => { this.x = x0 + (x - x0) * s.p; this.y = y0 + (y - y0) * s.p - height * 4 * s.p * (1 - s.p); upd(dt); };
    await tween(s, { p: 1 }, ms, ease.linear);
    this.update = upd;
  }
  hide() { this.g.setAttribute("visibility", "hidden"); }
}

// draws the figure facing right (+x); returns the mouth element
function draw(kind: Kind, g: SVGElement): SVGElement {
  const eye = (cx: number, cy: number, r = 3) => { el("circle", { cx, cy, r, fill: "#222" }, g); el("circle", { cx: cx + 1, cy: cy - 1, r: r / 3, fill: "#fff" }, g); };
  const legs = (xs: number[], top: number, len: number, w: number, c: string) => xs.forEach(x => el("rect", { x: x - w / 2, y: top, width: w, height: len, rx: w / 2, fill: c }, g));
  if (kind === "kolobok") {
    el("ellipse", { cx: 0, cy: 0, rx: 22, ry: 4, fill: "#000", opacity: 0.15 }, g);
    el("circle", { cx: 0, cy: -24, r: 24, fill: "#f2b33d", stroke: "#c9821e", "stroke-width": 2 }, g);
    el("circle", { cx: -8, cy: -32, r: 7, fill: "#fff", opacity: 0.25 }, g);
    eye(-6, -29, 3.2); eye(8, -29, 3.2);
    el("circle", { cx: -12, cy: -20, r: 4, fill: "#ec7b5a", opacity: 0.5 }, g); el("circle", { cx: 14, cy: -20, r: 4, fill: "#ec7b5a", opacity: 0.5 }, g);
    const m = el("g", {}, g); el("path", { d: "M-5 -18Q1 -11 7 -18Z", fill: "#7a2e1a", transform: "translate(0 0)" }, m);
    m.setAttribute("style", "transform-box: fill-box; transform-origin: center top");
    return m;
  }
  if (kind === "hare") {
    const c = "#b8b2aa", d = "#9c958c";
    el("circle", { cx: -24, cy: -38, r: 10, fill: "#fff" }, g);
    legs([-10, 12], -26, 26, 11, d);
    el("ellipse", { cx: 0, cy: -48, rx: 26, ry: 32, fill: c }, g);
    el("ellipse", { cx: 6, cy: -40, rx: 13, ry: 20, fill: "#e9e4dc" }, g);
    el("ellipse", { cx: 8, cy: -118, rx: 6, ry: 24, fill: d, transform: "rotate(-12 8 -100)" }, g);
    el("ellipse", { cx: 20, cy: -118, rx: 6, ry: 24, fill: c, transform: "rotate(8 20 -100)" }, g);
    el("ellipse", { cx: 20, cy: -118, rx: 2.5, ry: 17, fill: "#f2b6bf", transform: "rotate(8 20 -100)" }, g);
    el("circle", { cx: 16, cy: -84, r: 18, fill: c }, g);
    eye(22, -88); el("circle", { cx: 34, cy: -80, r: 3.5, fill: "#e07b8e" }, g);
    el("path", { d: "M34 -80l14 -3M34 -79l14 3", stroke: "#777", "stroke-width": 0.8 }, g);
    return mouthAt(g, 28, -73);
  }
  if (kind === "wolf") {
    const c = "#6f7682", d = "#5a606b";
    el("path", { d: "M-44 -60Q-80 -66 -84 -34Q-66 -50 -44 -48Z", fill: d }, g);
    legs([-34, -20, 22, 36], -50, 50, 11, d);
    el("ellipse", { cx: 0, cy: -60, rx: 50, ry: 22, fill: c }, g);
    el("ellipse", { cx: 32, cy: -52, rx: 18, ry: 13, fill: "#c9ccd2" }, g);
    el("path", { d: "M38 -100L44 -122L54 -100ZM54 -100L64 -120L68 -98Z", fill: d }, g);
    el("circle", { cx: 52, cy: -86, r: 19, fill: c }, g);
    el("path", { d: "M60 -92Q86 -88 92 -78Q80 -70 60 -72Z", fill: c }, g);
    el("circle", { cx: 91, cy: -80, r: 3.5, fill: "#222" }, g);
    el("path", { d: "M50 -96l10 4", stroke: "#2a2a33", "stroke-width": 2.5, "stroke-linecap": "round" }, g);
    eye(56, -89, 2.8);
    return mouthAt(g, 78, -72);
  }
  if (kind === "bear") {
    const c = "#7a4e2c", d = "#633e22";
    legs([-40, -20, 24, 44], -58, 58, 20, d);
    el("ellipse", { cx: 0, cy: -74, rx: 62, ry: 40, fill: c }, g);
    el("circle", { cx: 56, cy: -138, r: 11, fill: c }, g); el("circle", { cx: 56, cy: -138, r: 5, fill: "#b78358" }, g);
    el("circle", { cx: 84, cy: -134, r: 11, fill: c }, g); el("circle", { cx: 84, cy: -134, r: 5, fill: "#b78358" }, g);
    el("circle", { cx: 70, cy: -110, r: 30, fill: c }, g);
    el("ellipse", { cx: 88, cy: -100, rx: 16, ry: 12, fill: "#c79a6c" }, g);
    el("ellipse", { cx: 98, cy: -104, rx: 6, ry: 4.5, fill: "#222" }, g);
    eye(76, -118, 3.4);
    return mouthAt(g, 92, -92);
  }
  // fox
  const c = "#e0782c", d = "#c7621c";
  el("path", { d: "M-36 -54Q-90 -80 -96 -40Q-90 -20 -60 -30Q-46 -36 -36 -44Z", fill: c }, g);
  el("path", { d: "M-96 -40Q-94 -24 -76 -27Q-88 -34 -86 -46Z", fill: "#fff" }, g);
  legs([-26, -14, 18, 30], -44, 44, 8, d);
  legs([-26, -14, 18, 30], -10, 10, 8.5, "#3a2a22");
  el("ellipse", { cx: 0, cy: -52, rx: 40, ry: 18, fill: c }, g);
  el("ellipse", { cx: 26, cy: -46, rx: 14, ry: 11, fill: "#fff" }, g);
  el("path", { d: "M32 -82L36 -104L48 -86ZM46 -84L56 -104L60 -82Z", fill: d }, g);
  el("circle", { cx: 44, cy: -72, r: 16, fill: c }, g);
  el("path", { d: "M52 -78Q76 -70 84 -66Q70 -58 50 -62Z", fill: "#fff" }, g);
  el("path", { d: "M52 -78Q76 -72 84 -67Q70 -70 54 -70Z", fill: c }, g);
  el("circle", { cx: 84, cy: -67, r: 3, fill: "#222" }, g);
  el("path", { d: "M44 -80l10 2", stroke: "#2a2a33", "stroke-width": 1.5 }, g);
  eye(50, -75, 2.6);
  return mouthAt(g, 72, -62);
}
function mouthAt(g: SVGElement, x: number, y: number) {
  const m = el("g", {}, g); el("path", { d: `M${x - 6} ${y}Q${x} ${y + 4} ${x + 6} ${y}Z`, fill: "#5a1e1e" }, m);
  m.setAttribute("style", "transform-box: fill-box; transform-origin: center top");
  return m;
}
function bubble(w: number, h: number, tail: number) {
  const r = 12, x0 = -w / 2, x1 = w / 2, y1 = -9, y0 = -9 - h;
  return `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}` +
    `H${tail + 8}L${tail} ${y1 + 11}L${tail - 6} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`;
}
