// Person: a flat cartoon figure that walks, talks, waves, types, reaches, carries props.
import { clock, deg, ease, el, rnd, sound, text, tween, wait } from "./core";
import type { Actor, Layer, Prop, Stage } from "./stage";

export type Look = {
    skin?: string; hair?: string;
    hairStyle?: "short" | "bun" | "long" | "cowlick" | "updo" | "braids" | "none";
    /** Multi-tone yarn hair: extra strand colours woven into `hair` (braids, cap stripes). */
    hairMix?: string[];
    /** Colour of the ribbons tying the braids. */
    ribbon?: string;
    /** Rag-doll button eyes in this colour (sewn-on buttons with four holes) instead of drawn eyes. */
    buttonEyes?: string;
    /** Arm colour when it differs from the top (bare arms of a short top, a doll's fabric arms). */
    arms?: string;
    /** Short skirt colour over the top; `plaid` draws a tartan check in that colour on it. */
    skirt?: string; plaid?: string;
    /** Big bow at the neck with long tails. */
    bow?: string;
    /** Pearl joints (rag doll): round beads of this colour at shoulders, elbows, hips and knees; limbs get a seam outline. */
    joints?: string;
    /** Thin wire bracelet on the front wrist. */
    bracelet?: string;
    shirt?: string; pants?: string; stockings?: string;
    coat?: boolean; dress?: boolean; glasses?: boolean;
    tie?: string; blush?: boolean; bandage?: boolean;
    print?: string; scale?: number;
    /** Cowboy hat colour. */
    hat?: string;
    /** Moustache colour. */
    moustache?: string;
    /** 19th-century wear: a floor-length gown in `shirt` colour (legs hidden), with `trim` at the neck and waist. */
    gown?: boolean; trim?: string;
    /** Shoe colour; with `gown` the hem is raised so the shoes peek out from under it. @default "#2a2a33" */
    shoes?: string;
    /** Knee-length frock coat in `shirt` colour over a white shirt front and dark cravat. */
    frock?: boolean;
    /** Officer's tunic in `shirt` colour: gold epaulettes, buttons and belt. */
    uniform?: boolean;
    /** Beard / side whiskers colour. */
    beard?: string; whiskers?: string;
    /** Big protruding ears (Karenin). */
    ears?: boolean;
    /** Small fur hat colour; `veil` colour hangs from it (or from the hair) over the face, half transparent. */
    furHat?: string; veil?: string;
    /** Peaked cap colour (officer, jockey). */
    cap?: string;
    /** Gemini TTS voice (Puck, Kore, Charon, Fenrir, Algenib, …): with one, `say` is spoken aloud. */
    voice?: string;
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
        const armC = look.arms ?? top;
        const pearl = (g: SVGElement, cx: number, cy: number, r = 5.5) => {
            if (!look.joints) return;
            el("circle", { cx, cy, r, fill: look.joints, stroke: "#000", "stroke-opacity": 0.18, "stroke-width": 0.8 }, g);
            el("circle", { cx: cx - r * 0.35, cy: cy - r * 0.35, r: r * 0.32, fill: "#fff", opacity: 0.9 }, g);
        };
        const seam = look.joints ? "#c9bfae" : undefined;
        // back arm
        this.armBack = part(-16, -112);
        el("rect", { x: -6, y: 0, width: 12, height: 40, rx: 6, fill: armC, stroke: seam ?? edge }, this.armBack);
        el("rect", { x: -6, y: 0, width: 12, height: 40, rx: 6, fill: "#000", opacity: 0.13 }, this.armBack);
        el("circle", { cx: 0, cy: 42, r: 7, fill: look.skin! }, this.armBack);
        pearl(this.armBack, 0, 1); pearl(this.armBack, 0, 21);
        // legs
        const legColor = look.dress ? (look.stockings ?? "#8a7f86") : look.pants!;
        this.legL = part(-9, -52); el("rect", { x: -7, y: 0, width: 14, height: 52, rx: 5, fill: legColor, stroke: seam ?? "none" }, this.legL);
        this.legR = part(9, -52); el("rect", { x: -7, y: 0, width: 14, height: 52, rx: 5, fill: legColor, stroke: seam ?? "none" }, this.legR);
        for (const leg of [this.legL, this.legR]) {
            pearl(leg, 0, 22, 6); pearl(leg, 0, 41, 4.5);
            el("rect", { x: -7, y: 46, width: 19, height: 7, rx: 3.5, fill: look.shoes ?? "#2a2a33" }, leg);
            if (look.shoes) el("path", { d: "M-1 48.5Q5 47 10 48.5", fill: "none", stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 1.4, "stroke-linecap": "round" }, leg);
        }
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
        } else if (look.gown) {
            const hem = look.shoes ? -5 : 2; // raised hem shows the shoes
            el("path", { d: `M-19 -114Q-20 -119 -12 -119H12Q20 -119 19 -114L17 -84Q30 -50 46 ${hem}H-46Q-30 -50 -17 -84Z`, fill: look.shirt! }, this.torso);
            el("path", { d: `M-46 ${hem}Q-30 -50 -17 -84H-4Q-14 -40 -20 ${hem}Z`, fill: "#000", opacity: 0.12 }, this.torso);
            el("path", { d: "M-17 -84H17", stroke: look.trim ?? "#000", "stroke-opacity": look.trim ? 1 : 0.25, "stroke-width": 3 }, this.torso);
            if (look.trim) el("path", { d: "M-12 -119Q0 -104 12 -119", fill: "none", stroke: look.trim, "stroke-width": 3 }, this.torso);
        } else if (look.frock) {
            el("path", { d: "M-22 -113Q-23 -119 -14 -119H14Q23 -119 22 -113L25 -26H-25Z", fill: look.shirt! }, this.torso);
            el("path", { d: "M-9 -119H9L0 -86Z", fill: "#fafafa" }, this.torso);
            el("path", { d: "M-6 -117H6L0 -110Z", fill: look.tie ?? "#222" }, this.torso);
            el("path", { d: "M0 -86V-28", stroke: "#000", "stroke-opacity": 0.25, "stroke-width": 1.5 }, this.torso);
            for (const y of [-80, -66]) el("circle", { cx: 4, cy: y, r: 2, fill: "#000", opacity: 0.35 }, this.torso);
        } else if (look.uniform) {
            el("rect", { x: -22, y: -118, width: 44, height: 74, rx: 10, fill: look.shirt! }, this.torso);
            el("rect", { x: -22, y: -62, width: 44, height: 6, fill: "#d9b84a" }, this.torso);
            for (const y of [-108, -96, -84, -72]) el("circle", { cx: 0, cy: y, r: 2.2, fill: "#e8c95a" }, this.torso);
            el("rect", { x: -9, y: -120, width: 18, height: 7, rx: 2, fill: "#e8c95a", opacity: 0.9 }, this.torso);
        } else if (look.dress) {
            el("path", { d: "M-21 -112Q-22 -119 -13 -119H13Q22 -119 21 -112Q24 -70 32 -36H-32Q-24 -70 -21 -112Z", fill: look.shirt! }, this.torso);
            el("path", { d: "M-9 -119Q0 -108 9 -119", fill: "none", stroke: "#fff", "stroke-width": 3 }, this.torso);
            for (const [cx, cy] of [[-12, -60], [10, -75], [0, -48], [16, -50], [-6, -95]]) el("circle", { cx, cy, r: 2.5, fill: "#fff", opacity: 0.55 }, this.torso);
        } else {
            el("rect", { x: -22, y: -118, width: 44, height: 70, rx: 12, fill: look.shirt! }, this.torso);
            el("path", { d: "M-9 -118H9L0 -106Z", fill: look.tie ? "#fff" : "#000", opacity: look.tie ? 1 : 0.12 }, this.torso);
            if (look.tie) el("path", { d: "M-4 -107H4L0 -78Z", fill: look.tie }, this.torso);
            // ★ is drawn as a shape: the video rasterizer's fonts have no star glyph
            if (look.print === "★") el("path", { d: "M0 -96L2.9 -89.9L9.5 -89.1L4.6 -84.6L5.9 -78.1L0 -81.4L-5.9 -78.1L-4.6 -84.6L-9.5 -89.1L-2.9 -89.9Z", fill: "#f2c230", stroke: "#b8860b", "stroke-width": 0.8 }, this.torso);
            else if (look.print) text(this.torso, look.print, { x: 0, y: -84, size: 13, fill: "#fff" });
        }
        if (look.skirt) {
            el("path", { d: "M-23 -64H23L30 -44Q0 -40 -30 -44Z", fill: look.skirt }, this.torso);
            if (look.plaid) {
                for (const x of [-18, -8, 2, 12, 22]) el("path", { d: `M${x * 0.78} -64L${x * 1.04} -43`, stroke: look.plaid, "stroke-width": 1.6, opacity: 0.75 }, this.torso);
                for (const y of [-58, -51]) el("path", { d: `M${-24 - (y + 64) * 0.24} ${y}H${24 + (y + 64) * 0.24}`, stroke: look.plaid, "stroke-width": 1.6, opacity: 0.75 }, this.torso);
                el("path", { d: "M-30 -44Q0 -40 30 -44", fill: "none", stroke: look.plaid, "stroke-width": 1, "stroke-dasharray": "2 2", opacity: 0.8 }, this.torso);
            }
        }
        if (look.bow) {
            el("path", { d: "M2 -113L-5 -76L0 -77L5 -112ZM5 -113L15 -80L19 -82L7 -112Z", fill: look.bow }, this.torso);
            el("path", { d: "M3 -114L-14 -123L-13 -105ZM3 -114L20 -123L19 -105Z", fill: look.bow }, this.torso);
            el("circle", { cx: 3, cy: -114, r: 3.5, fill: look.bow, stroke: "#000", "stroke-opacity": 0.2 }, this.torso);
        }
        // head
        this.head = part(0, -140);
        this.drawHair(this.head, "back");
        el("circle", { r: 20, fill: look.skin! }, this.head);
        el("circle", { cx: -14, cy: 2, r: 4, fill: look.skin!, stroke: "#000", "stroke-opacity": 0.1 }, this.head);
        this.drawHair(this.head, "front");
        if (look.ears) el("ellipse", { cx: -15, cy: 1, rx: 6, ry: 9, fill: look.skin!, stroke: "#000", "stroke-opacity": 0.18 }, this.head);
        if (look.whiskers) for (const x of [-18]) el("path", { d: `M${x} -4Q${x - 3} 12 ${x + 6} 18L${x + 7} 4Z`, fill: look.whiskers }, this.head);
        if (look.beard) el("path", { d: "M-12 4Q-12 28 4 30Q20 28 20 4Q14 15 4 15Q-6 15 -12 4Z", fill: look.beard }, this.head);
        if (look.cap) {
            el("path", { d: "M-19 -11Q-19 -27 0 -27Q19 -27 19 -11Z", fill: look.cap }, this.head);
            el("path", { d: "M8 -12Q22 -13 27 -8L8 -9Z", fill: "#222" }, this.head);
            el("rect", { x: -19, y: -15, width: 38, height: 4, fill: "#000", opacity: 0.25 }, this.head);
        }
        if (look.furHat) el("ellipse", { cx: -1, cy: -18, rx: 18, ry: 9, fill: look.furHat }, this.head);
        if (look.hat) {
            el("path", { d: "M-14 -14Q-15 -36 -2 -34Q2 -30 6 -34Q17 -36 16 -14Z", fill: look.hat }, this.head);
            el("rect", { x: -14, y: -19, width: 30, height: 4, fill: "#000", opacity: 0.25 }, this.head);
            el("path", { d: "M-30 -14Q-26 -20 -14 -16H16Q28 -20 32 -14Q28 -8 1 -11Q-26 -8 -30 -14Z", fill: look.hat }, this.head);
        }
        if (look.moustache) el("path", { d: "M-1 6Q4 2 9 4Q14 2 18 6Q14 9 9 6Q4 9 -1 6Z", fill: look.moustache }, this.head);
        if (look.blush) for (const cx of [14, -3]) el("circle", { cx, cy: 7, r: 3.5, fill: "#ff7f8f", opacity: 0.35 }, this.head);
        this.eyes = el("g", {}, this.head);
        if (look.buttonEyes) for (const cx of [11, -3]) {
            el("circle", { cx, cy: 0, r: 6.8, fill: look.buttonEyes, stroke: "#000", "stroke-opacity": 0.22, "stroke-width": 1 }, this.eyes);
            el("circle", { cx, cy: 0, r: 4.6, fill: "none", stroke: "#000", "stroke-opacity": 0.12, "stroke-width": 1 }, this.eyes);
            for (const [dx, dy] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) el("circle", { cx: cx + dx, cy: dy, r: 0.9, fill: "#000", opacity: 0.4 }, this.eyes);
        } else {
            el("circle", { cx: 9, cy: 0, r: 2.5, fill: "#222" }, this.eyes);
            el("circle", { cx: -1, cy: 0, r: 2.5, fill: "#222" }, this.eyes);
        }
        this.brows = el("path", { d: look.buttonEyes ? "" : "M5 -7H13M-5 -7H3", stroke: look.hairStyle === "none" ? "#666" : look.hair!, "stroke-width": 1.8, "stroke-linecap": "round" }, this.head);
        if (look.glasses) el("path", { d: "M13.2 0A4.2 4.2 0 1 1 4.8 0A4.2 4.2 0 1 1 13.2 0ZM3.2 0A4.2 4.2 0 1 1 -5.2 0A4.2 4.2 0 1 1 3.2 0ZM3.2 0H4.8M-5.2 0L-13 -2", fill: "none", stroke: "#333", "stroke-width": 1.3 }, this.head);
        this.mouth = el("path", { d: MOUTH.smile, fill: "none", stroke: "#9a5b3a", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, this.head);
        if (look.veil) el("path", { d: "M-20 -16Q0 -24 22 -16L24 14Q2 20 -18 14Z", fill: look.veil, opacity: 0.45 }, this.head);
        // front arm
        this.armFront = part(14, -112);
        el("rect", { x: -6, y: 0, width: 12, height: 40, rx: 6, fill: armC, stroke: seam ?? edge }, this.armFront);
        if (look.arms && look.arms !== top) el("rect", { x: -7, y: -1, width: 14, height: 13, rx: 6, fill: top }, this.armFront);
        pearl(this.armFront, 0, 1); pearl(this.armFront, 0, 21);
        if (look.bracelet) el("path", { d: "M-6.5 33L6.5 31M-6.5 36L6.5 34", stroke: look.bracelet, "stroke-width": 1.3, "stroke-linecap": "round" }, this.armFront);
        if (look.bandage) el("rect", { x: -7.5, y: 17, width: 15, height: 14, rx: 2, fill: "#fff", stroke: "#c8ccd8" }, this.armFront);
        el("circle", { cx: 0, cy: 42, r: 7, fill: look.skin! }, this.armFront);
        // speech bubble, screen-scaled: readable at any zoom
        this.bubble = el("g", { visibility: "hidden" }, stage.layer.over);
        stage.add(this);
    }

    drawHair(h: SVGElement, side: "back" | "front") {
        const c = this.look.hair, s = this.look.hairStyle;
        if (s === "none") return;
        if (s === "braids") return this.drawBraid(h, side === "back" ? -19 : 19, side === "back" ? -6 : -4, side === "back" ? 108 : 104);
        if (side === "back") {
            if (s === "bun") el("circle", { cx: -17, cy: -17, r: 8.5, fill: c }, h);
            if (s === "long") el("path", { d: "M-21 -8Q-27 16 -17 30H-5Q-10 10 -8 -4Z", fill: c }, h);
            if (s === "updo") { el("circle", { cx: -8, cy: -25, r: 10, fill: c }, h); el("path", { d: "M-20 -6Q-24 6 -18 12L-14 -2Z", fill: c }, h); }
            return;
        }
        el("ellipse", { cx: -2, cy: -12, rx: 21, ry: s === "bun" || s === "updo" ? 10 : 9, fill: c }, h);
        el("rect", { x: -20, y: -12, width: 6, height: 13, fill: c }, h);
        if (s === "cowlick") el("path", { d: "M-4 -19Q-2 -30 6 -27Q0 -26 1 -19Z", fill: c }, h);
        if (s === "long") el("path", { d: "M18 -10Q8 -6 2 -14", fill: c }, h);
    }

    // a yarn braid hanging from the head: woven lobes in the hair colours, a ribbon, a loose tassel;
    // the front side also lays the cap with yarn stripes
    drawBraid(h: SVGElement, x: number, y0: number, y1: number) {
        const L = this.look, cols = [L.hair!, ...(L.hairMix ?? [])];
        if (x > 0) {
            el("path", { d: "M-22 2Q-25 -23 -2 -23Q18 -23 21 -12Q10 -16 2 -15Q-12 -13 -22 2Z", fill: L.hair! }, h);
            cols.slice(1).forEach((c, i) => el("path", { d: `M${-6 - i * 4} -21Q${-14 - i * 3} -16 ${-20 - i * 0.5} ${-8 + i * 3}`, fill: "none", stroke: c, "stroke-width": 2.2, "stroke-linecap": "round" }, h));
            el("path", { d: "M-2 -22Q-2 -18 1 -15", fill: "none", stroke: "#000", "stroke-opacity": 0.15, "stroke-width": 1.2 }, h);
        }
        const g = el("g", {}, h), tie = y1 - 26, dir = x > 0 ? 1 : -1;
        for (let y = y0, i = 0; y < tie; y += 7, i++) {
            const side = i % 2 ? 1 : -1, cx = x + dir * (y - y0) * 0.3;
            el("ellipse", { cx: cx + side * 2.6, cy: y + 4, rx: 6.5, ry: 5, fill: cols[i % cols.length], stroke: "#000", "stroke-opacity": 0.13, "stroke-width": 0.8, transform: `rotate(${side * 28} ${cx + side * 2.6} ${y + 4})` }, g);
        }
        const tx = x + dir * (tie - y0) * 0.3;
        for (let k = -4; k <= 4; k++) el("path", { d: `M${tx + k * 0.8} ${tie}Q${tx + k * 1.6 + dir * 3} ${tie + 14} ${tx + k * 2.6 + dir * 6} ${y1 + (k % 2 ? 3 : 0)}`, fill: "none", stroke: cols[(k + 8) % cols.length], "stroke-width": 1.8, "stroke-linecap": "round" }, g);
        if (L.ribbon) {
            el("rect", { x: tx - 6, y: tie - 3, width: 12, height: 6, rx: 1.5, fill: L.ribbon }, g);
            el("path", { d: `M${tx + 4} ${tie}L${tx + 13} ${tie + 14}L${tx + 9} ${tie + 15}ZM${tx - 3} ${tie}L${tx - 9} ${tie + 12}L${tx - 5} ${tie + 13}Z`, fill: L.ribbon }, g);
        }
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
    // speech bubble; with a voice (look.voice or o.voice) the line is also spoken, and the bubble stays as long as the clip
    async say(str: string, o?: number | { ms?: number; style?: string; voice?: string; text?: string; volume?: number }) {
        const opt = typeof o === "number" ? { ms: o } : (o ?? {});
        const voice = opt.voice ?? this.look.voice;
        let ms = opt.ms ?? 900 + str.length * 55;
        if (voice) {
            const c = sound.cue({ kind: "voice", text: opt.text ?? str, voice, style: opt.style, volume: opt.volume });
            const len = sound.length(c.id);
            if (len != null && opt.ms == null) ms = Math.max(700, len * 1000 + 250);
        }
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
        if (!this.look.buttonEyes) this.eyes.setAttribute("transform", `scale(1 ${t % 3.4 < 0.12 ? 0.15 : 1})`);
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
