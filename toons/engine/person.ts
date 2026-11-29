// Person: a flat cartoon figure that walks, talks, waves, types, reaches, carries props.
import { clock, deg, ease, el, rnd, text, tween, wait } from "./core";
import type { Actor, Layer, Prop, Stage } from "./stage";

export type Look = {
    skin?: string; hair?: string;
    hairStyle?: "short" | "bun" | "long" | "cowlick" | "none";
    shirt?: string; pants?: string; stockings?: string;
    coat?: boolean; dress?: boolean; glasses?: boolean;
    tie?: string; blush?: boolean; bandage?: boolean;
    print?: string; scale?: number;
};
export type Mood = "smile" | "sad" | "flat" | "open";
type Part = SVGElement & { px: number; py: number };

const MOUTH: Record<Mood, string> = {
    smile: "M0 8Q5 14 10 8",
    sad: "M0 12Q5 7 10 12",
    flat: "M1 10H9",
    open: "M2 8Q5 16 9 8Z",
};

export class Person implements Actor {
    st: Stage; look: Required<Pick<Look, "skin" | "hair" | "hairStyle" | "shirt" | "pants" | "scale">> & Look;
    x: number; k: number; facing = 1; mode: "idle" | "walk" | "wave" | "type" | "reach" | "kick" = "idle";
    kickLeg = 0; lift = 0; tilt = 0;
    t: number; arm = 0.1; typeArm = 0; held: Prop | null = null; mood: Mood = "smile"; talking = false;
    g: SVGElement; armBack: Part; armFront: Part; legL: Part; legR: Part; torso: Part; head: Part;
    eyes: SVGElement; brows: SVGElement; mouth: SVGElement; bubble: SVGElement;

    constructor(stage: Stage, x: number, look: Look = {}, layer: Layer = "front") {
        this.st = stage;
        this.look = { skin: "#f3c9a4", hair: "#3b2a22", hairStyle: "short", shirt: "#4b8fe0", pants: "#3a3f58", scale: 1, ...look };
        look = this.look;
        this.x = x; this.k = this.look.scale; this.t = rnd(0, 6);
        this.g = el("g", {}, stage.layer[layer]);
        const part = (px: number, py: number) => { const p = el("g", {}, this.g) as Part; p.px = px; p.py = py; return p; };
        const top = look.coat ? "#f7f9fc" : look.shirt!, edge = look.coat ? "#cfd6e3" : "none";
        // back arm
        this.armBack = part(-16, -112);
        el("rect", { x: -6, y: 0, width: 12, height: 40, rx: 6, fill: top, stroke: edge }, this.armBack);
        el("rect", { x: -6, y: 0, width: 12, height: 40, rx: 6, fill: "#000", opacity: 0.13 }, this.armBack);
        el("circle", { cx: 0, cy: 42, r: 7, fill: look.skin! }, this.armBack);
        // legs
        const legColor = look.dress ? (look.stockings ?? "#8a7f86") : look.pants!;
        this.legL = part(-9, -52); el("rect", { x: -7, y: 0, width: 14, height: 52, rx: 5, fill: legColor }, this.legL);
        this.legR = part(9, -52); el("rect", { x: -7, y: 0, width: 14, height: 52, rx: 5, fill: legColor }, this.legR);
        for (const leg of [this.legL, this.legR]) el("rect", { x: -7, y: 46, width: 19, height: 7, rx: 3.5, fill: "#2a2a33" }, leg);
        // torso
        this.torso = part(0, 0);
        if (look.coat) {
            el("path", { d: "M-23 -114Q-24 -70 -27 -34H27Q24 -70 23 -114Q22 -119 15 -119H-15Q-22 -119 -23 -114Z", fill: "#f7f9fc", stroke: "#cfd6e3", "stroke-width": 1.5 }, this.torso);
            el("path", { d: "M-8 -119H8L0 -98Z", fill: look.shirt! }, this.torso);
            el("path", { d: "M-8 -119L0 -98L8 -119M0 -98V-36", fill: "none", stroke: "#cfd6e3", "stroke-width": 1.5 }, this.torso);
            el("path", { d: "M-11 -117Q-16 -96 -3 -90M11 -117Q16 -96 3 -90M-3 -90Q0 -88 3 -90M0 -89V-80", fill: "none", stroke: "#4a4f66", "stroke-width": 2.5, "stroke-linecap": "round" }, this.torso);
            el("circle", { cx: 0, cy: -77, r: 4.5, fill: "#9aa0b5", stroke: "#4a4f66", "stroke-width": 1.5 }, this.torso);
            el("rect", { x: 8, y: -78, width: 11, height: 10, rx: 1, fill: "none", stroke: "#cfd6e3", "stroke-width": 1.5 }, this.torso);
            el("path", { d: "M11 -80V-72", stroke: "#3d7be0", "stroke-width": 2, "stroke-linecap": "round" }, this.torso);
        } else if (look.dress) {
            el("path", { d: "M-21 -112Q-22 -119 -13 -119H13Q22 -119 21 -112Q24 -70 32 -36H-32Q-24 -70 -21 -112Z", fill: look.shirt! }, this.torso);
            el("path", { d: "M-9 -119Q0 -108 9 -119", fill: "none", stroke: "#fff", "stroke-width": 3 }, this.torso);
            for (const [cx, cy] of [[-12, -60], [10, -75], [0, -48], [16, -50], [-6, -95]]) el("circle", { cx, cy, r: 2.5, fill: "#fff", opacity: 0.55 }, this.torso);
        } else {
            el("rect", { x: -22, y: -118, width: 44, height: 70, rx: 12, fill: look.shirt! }, this.torso);
            el("path", { d: "M-9 -118H9L0 -106Z", fill: look.tie ? "#fff" : "#000", opacity: look.tie ? 1 : 0.12 }, this.torso);
            if (look.tie) el("path", { d: "M-4 -107H4L0 -78Z", fill: look.tie }, this.torso);
            if (look.print) text(this.torso, look.print, { x: 0, y: -84, size: 13, fill: "#fff" });
        }
        // head
        this.head = part(0, -140);
        this.drawHair(this.head, "back");
        el("circle", { r: 20, fill: look.skin! }, this.head);
        el("circle", { cx: -14, cy: 2, r: 4, fill: look.skin!, stroke: "#000", "stroke-opacity": 0.1 }, this.head);
        this.drawHair(this.head, "front");
        if (look.blush) for (const cx of [14, -3]) el("circle", { cx, cy: 7, r: 3.5, fill: "#ff7f8f", opacity: 0.35 }, this.head);
        this.eyes = el("g", {}, this.head);
        el("circle", { cx: 9, cy: 0, r: 2.5, fill: "#222" }, this.eyes);
        el("circle", { cx: -1, cy: 0, r: 2.5, fill: "#222" }, this.eyes);
        this.brows = el("path", { d: "M5 -7H13M-5 -7H3", stroke: look.hairStyle === "none" ? "#666" : look.hair!, "stroke-width": 1.8, "stroke-linecap": "round" }, this.head);
        if (look.glasses) el("path", { d: "M13.2 0A4.2 4.2 0 1 1 4.8 0A4.2 4.2 0 1 1 13.2 0ZM3.2 0A4.2 4.2 0 1 1 -5.2 0A4.2 4.2 0 1 1 3.2 0ZM3.2 0H4.8M-5.2 0L-13 -2", fill: "none", stroke: "#333", "stroke-width": 1.3 }, this.head);
        this.mouth = el("path", { d: MOUTH.smile, fill: "none", stroke: "#9a5b3a", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, this.head);
        // front arm
        this.armFront = part(14, -112);
        el("rect", { x: -6, y: 0, width: 12, height: 40, rx: 6, fill: top, stroke: edge }, this.armFront);
        if (look.bandage) el("rect", { x: -7.5, y: 17, width: 15, height: 14, rx: 2, fill: "#fff", stroke: "#c8ccd8" }, this.armFront);
        el("circle", { cx: 0, cy: 42, r: 7, fill: look.skin! }, this.armFront);
        // speech bubble, screen-scaled: readable at any zoom
        this.bubble = el("g", { visibility: "hidden" }, stage.layer.over);
        stage.add(this);
    }

    drawHair(h: SVGElement, side: "back" | "front") {
        const c = this.look.hair, s = this.look.hairStyle;
        if (s === "none") return;
        if (side === "back") {
            if (s === "bun") el("circle", { cx: -17, cy: -17, r: 8.5, fill: c }, h);
            if (s === "long") el("path", { d: "M-21 -8Q-27 16 -17 30H-5Q-10 10 -8 -4Z", fill: c }, h);
            return;
        }
        el("ellipse", { cx: -2, cy: -12, rx: 21, ry: s === "bun" ? 10 : 9, fill: c }, h);
        el("rect", { x: -20, y: -12, width: 6, height: 13, fill: c }, h);
        if (s === "cowlick") el("path", { d: "M-4 -19Q-2 -30 6 -27Q0 -26 1 -19Z", fill: c }, h);
        if (s === "long") el("path", { d: "M18 -10Q8 -6 2 -14", fill: c }, h);
    }

    // move the figure to another stage layer (e.g. "behind" to sit in a car)
    layer(name: Layer) { this.st.layer[name].appendChild(this.g); }
    bounds() { const k = this.k; return { x: this.x - 34 * k, y: this.st.floor - 200 * k, w: 68 * k, h: 200 * k }; }
    face() { const k = this.k; return { x: this.x - 26 * k, y: this.st.floor - 168 * k, w: 52 * k, h: 50 * k }; }

    // ── commands ──
    setMood(m: Mood) { this.mood = m; this.mouth.setAttribute("d", MOUTH[m]); }
    turn(dir: 1 | -1) { this.facing = dir; }
    lookAt(other: { x: number }) { this.facing = other.x >= this.x ? 1 : -1; }
    async walkTo(x: number, speed = 0.17) {
        if (Math.abs(x - this.x) < 1) return;
        this.facing = x >= this.x ? 1 : -1; this.mode = "walk";
        await tween(this, { x }, Math.abs(x - this.x) / (speed * Math.sqrt(this.k)), ease.linear);
        this.mode = "idle";
    }
    async say(str: string, ms?: number) {
        ms ??= 900 + str.length * 55;
        const b = this.bubble; b.replaceChildren();
        const t = text(b, str, { x: 0, y: 0, size: 16, weight: "500", fill: "#222", maxChars: 26 });
        const bb = (t as SVGGraphicsElement).getBBox(), w = bb.width + 26, h = bb.height + 16;
        t.setAttribute("transform", `translate(0 ${-h / 2 - 9 - (bb.y + bb.height / 2)})`);
        b.insertBefore(el("path", { d: roundBubble(w, h, this.facing * 10), fill: "#fff", stroke: "#b9bfd6", "stroke-width": 1.5, "stroke-linejoin": "round" }), t);
        b.setAttribute("visibility", "visible"); this.talking = true;
        await wait(ms);
        this.talking = false; b.setAttribute("visibility", "hidden"); this.mouth.setAttribute("d", MOUTH[this.mood]);
    }
    // swing the front leg forward and back (a kick); resolves at the moment of contact
    async kick(ms = 420) {
        this.mode = "kick";
        await tween(this, { kickLeg: -0.5 }, ms * 0.45, ease.inOut);
        await tween(this, { kickLeg: 1.1 }, ms * 0.25, ease.out);
        tween(this, { kickLeg: 0 }, ms * 0.6, ease.inOut).then(() => { if (this.mode === "kick") this.mode = "idle"; });
    }
    // jump up and land
    async jump(height = 40, ms = 600) {
        await tween(this, { lift: height }, ms / 2, ease.out);
        await tween(this, { lift: 0 }, ms / 2, (t: number) => t * t);
    }
    // goalkeeper dive towards x: the body tilts and flies sideways, then lies on the ground
    async dive(x: number, ms = 500) {
        const dir = x >= this.x ? 1 : -1;
        this.mode = "reach"; this.arm = Math.PI - 0.4;
        await Promise.all([tween(this, { x, tilt: 75 * dir, lift: 30 }, ms * 0.6, ease.out)]);
        await tween(this, { lift: 0 }, ms * 0.4, (t: number) => t * t);
    }
    // stand up after a dive
    async getUp(ms = 500) { await tween(this, { tilt: 0, arm: 0.1 }, ms); this.mode = "idle"; }
    async wave(ms = 1300) { const m = this.mode; this.mode = "wave"; await wait(ms); this.mode = m === "wave" ? "idle" : m; this.arm = 0.1; }
    startTyping(x: number, y: number) { this.mode = "type"; this.typeArm = this.angleTo(x, y); }
    stopTyping() { this.mode = "idle"; this.arm = 0.1; }
    angleTo(x: number, y: number) {
        const k = this.k, sx = this.x + this.facing * 14 * k, sy = this.st.floor - 112 * k;
        return Math.atan2(-(x - sx) * this.facing, y - sy);
    }
    async reachTo(x: number, y: number, ms = 450) { this.mode = "reach"; await tween(this, { arm: this.angleTo(x, y) }, ms); }
    async lower(ms = 300) { await tween(this, { arm: this.held ? -0.5 : 0.1 }, ms); this.mode = "idle"; }
    async raiseArm(ms = 400) { this.mode = "reach"; await tween(this, { arm: Math.PI - 0.3 }, ms); }
    handPos() {
        const k = this.k, L = 44 * k;
        return { x: this.x + this.facing * (14 * k - Math.sin(this.arm) * L), y: this.st.floor - 112 * k + Math.cos(this.arm) * L };
    }
    async put(x: number, y: number) {
        await this.reachTo(x, y);
        const p = this.held!; this.held = null;
        await tween(p, { x, y, angle: rnd(-6, 6) }, 250, ease.out);
        await this.lower();
    }
    async take(p: Prop) {
        await this.reachTo(p.x, p.y);
        this.held = p;
        await this.lower();
    }

    update(dt: number) {
        this.t += dt; const t = this.t, s = Math.sin, k = this.k;
        let leg = 0, armB = 0.1, bob = 0;
        if (this.mode === "walk") { leg = s(t * 11) * 0.45; armB = -leg * 0.7; bob = -Math.abs(s(t * 11)) * 3; this.arm = this.held ? -0.6 : leg * 0.7; }
        if (this.mode === "idle") { bob = s(t * 2.5) * 1.2; armB = 0.1 + s(t * 2.5) * 0.03; }
        if (this.mode === "wave") this.arm = Math.PI - 0.5 + s(t * 14) * 0.45;
        if (this.mode === "type") { this.arm = this.typeArm + s(t * 27) * 0.06; armB = this.typeArm - 0.2 + s(t * 23 + 1) * 0.06; bob = s(t * 2.5) * 0.8; }
        if (this.mode === "reach") bob = s(t * 2.5) * 0.8;
        if (this.mode === "kick") { leg = this.kickLeg; armB = -this.kickLeg * 0.5; }
        const rot = (p: Part, a: number, dy = 0) => p.setAttribute("transform", `translate(${p.px} ${p.py + dy}) rotate(${deg(a)})`);
        rot(this.legL, this.mode === "kick" ? 0 : leg); rot(this.legR, this.mode === "kick" ? -leg : -leg); rot(this.armBack, armB, bob); rot(this.armFront, this.arm, bob);
        rot(this.torso, 0, bob); rot(this.head, this.talking ? s(t * 9) * 0.03 : 0, bob);
        this.eyes.setAttribute("transform", `scale(1 ${t % 3.4 < 0.12 ? 0.15 : 1})`);
        if (this.talking) this.mouth.setAttribute("d", s(t * 22) > 0 ? MOUTH.open : MOUTH[this.mood]);
        this.brows.setAttribute("transform", this.mood === "sad" ? "translate(0 -1) rotate(-12 4 -7)" : "");
        this.g.setAttribute("transform", `translate(${this.x} ${this.st.floor - this.lift}) rotate(${this.tilt}) scale(${this.facing * k} ${k})`);
        if (this.held) { const h = this.handPos(); this.held.x = h.x + this.facing * 4 * k; this.held.y = h.y - 6 * k; this.held.angle = 0; }
        const z = this.st.cam.w / this.st.W;
        this.bubble.setAttribute("transform", `translate(${this.x} ${this.st.floor - 172 * k + bob - this.lift}) scale(${z})`);
    }
}

// rounded speech bubble with a tail towards the speaker
function roundBubble(w: number, h: number, tail: number) {
    const r = 12, x0 = -w / 2, x1 = w / 2, y1 = -9, y0 = -9 - h;
    return `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}` +
        `H${tail + 8}L${tail} ${y1 + 11}L${tail - 6} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`;
}

// A hero file: a named look. `hero(...)` returns a factory that places it on a stage.
export type Hero = { name: string; look: Look; layer?: Layer; (st: Stage, x: number, over?: Partial<Look> & { layer?: Layer }): Person };
export function hero(name: string, look: Look, layer: Layer = "front"): Hero {
    const make = ((st: Stage, x: number, over: Partial<Look> & { layer?: Layer } = {}) => {
        const { layer: l, ...rest } = over;
        return new Person(st, x, { ...look, ...rest }, l ?? layer);
    }) as Hero;
    Object.defineProperty(make, "name", { value: name });
    make.look = look; make.layer = layer;
    return make;
}
