// Stage: layers, actors, camera, narrator caption.
import { clock, el, sound, text, tween, union, type Rect } from "./core";

export type Layer = "back" | "behind" | "furniture" | "front" | "props" | "over" | "hud";
export interface Actor { update?(dt: number): void; bounds?(): Rect }
export type ShotSize = "wide" | "full" | "medium" | "close" | "detail";
export type Target = Rect | Actor | (Rect | Actor)[];

export class Stage {
    W: number; H: number; floor: number;
    layer!: Record<Layer, SVGElement>;
    actors = new Set<Actor>();
    cam: Rect;
    cap!: SVGElement;
    hooks: ((dt: number) => void)[] = [];
    followed: Actor | null = null;
    constructor(public svg: SVGSVGElement, { W = 960, H = 540, floor = 470 } = {}) {
        this.W = W; this.H = H; this.floor = floor;
        this.cam = { x: 0, y: 0, w: W, h: H };
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        this.reset();
    }
    reset() {
        this.svg.replaceChildren();
        this.layer = {} as any;
        for (const n of ["back", "behind", "furniture", "front", "props", "over", "hud"] as Layer[]) this.layer[n] = el("g", { "data-layer": n }, this.svg);
        this.actors = new Set();
        this.hooks = [];
        this.followed = null;
        this.cam = { x: 0, y: 0, w: this.W, h: this.H };
        this.cap = el("g", { visibility: "hidden" }, this.layer.hud);
    }
    add<T extends Actor>(a: T): T { this.actors.add(a); return a; }
    // run fn every frame after the camera moved (parallax, colour changes)
    onFrame(fn: (dt: number) => void) { this.hooks.push(fn); }
    // camera keeps the actor centred horizontally (smoothly) until follow(null)
    follow(a: Actor | null) { this.followed = a; }
    // one frame: actors move, the camera is applied
    frame(dt: number) {
        for (const a of this.actors) a.update?.(dt);
        const c = this.cam;
        const f = this.followed?.bounds?.();
        if (f) c.x += (f.x + f.w / 2 - c.w / 2 - c.x) * Math.min(1, dt * 5);
        for (const h of this.hooks) h(dt);
        this.svg.setAttribute("viewBox", `${c.x} ${c.y} ${c.w} ${c.h}`);
        this.layer.hud.setAttribute("transform", `translate(${c.x} ${c.y}) scale(${c.w / this.W})`);
    }
    // camera shows the rectangle, the actor or the group whole, with padding
    zoomTo(target: Target, ms = 1400, pad = 30) {
        const box = (t: Rect | Actor): Rect => ("bounds" in t && typeof t.bounds === "function" ? t.bounds() : (t as Rect));
        const r = Array.isArray(target) ? union(target.map(box)) : box(target);
        let w = r.w + pad * 2, h = r.h + pad * 2;
        if (w / h > this.W / this.H) h = (w * this.H) / this.W; else w = (h * this.W) / this.H;
        return tween(this.cam, { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }, ms);
    }
    // a film shot: how much of the target is seen and where it stands in the frame; ms = 0 is a cut, more is a camera move
    shot(target: Actor | Rect, size: ShotSize = "medium", { at = "center", ms = 0 }: { at?: "left" | "center" | "right"; ms?: number } = {}) {
        const t = target as any;
        const body: Rect = typeof t.bounds === "function" ? t.bounds() : t;
        const face: Rect = typeof t.face === "function" ? t.face() : body;
        const box = { wide: { x: 0, y: 0, w: this.W, h: this.H },
            full: { ...body, y: body.y - body.h * 0.3, h: body.h * 1.4 },
            medium: { ...body, y: body.y - body.h * 0.3, h: body.h * 0.95 },
            close: { ...face, y: face.y - face.h * 0.5, h: face.h * 2.1 },
            detail: { ...body, y: body.y - body.h * 0.15, h: body.h * 1.3 } }[size];
        const h = Math.min(this.H, Math.max(box.h, size === "detail" ? (box.w * 1.3 * this.H) / this.W : 0)), w = (h * this.W) / this.H;
        const third = at === "left" ? w / 6 : at === "right" ? -w / 6 : 0;
        const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), Math.max(0, max));
        const to = { x: clamp(box.x + box.w / 2 - w / 2 + third, this.W - w), y: clamp(box.y, this.H - h), w, h };
        if (ms > 0) return tween(this.cam, to, ms);
        Object.assign(this.cam, to);
        return Promise.resolve();
    }
    wide(ms = 1400) { return this.zoomTo({ x: 0, y: 0, w: this.W, h: this.H }, ms, 0); }
    // narrator caption at the bottom of the frame, in screen coordinates
    caption(str?: string) {
        this.cap.replaceChildren();
        if (!str) { this.cap.setAttribute("visibility", "hidden"); return; }
        const t = text(this.cap, str, { x: this.W / 2, y: this.H - 34, size: 19, weight: "600", fill: "#fff", maxChars: 70 });
        const b = (t as SVGGraphicsElement).getBBox();
        this.cap.insertBefore(el("rect", { x: b.x - 18, y: b.y - 9, width: b.width + 36, height: b.height + 18, rx: 12, fill: "#1f2340", opacity: 0.82 }), t);
        this.cap.setAttribute("visibility", "visible");
    }
}

// Anything that can be put down, picked up or carried.
export class Prop implements Actor {
    g: SVGElement; x: number; y: number; angle: number; scale: number;
    constructor(stage: Stage, draw: (g: SVGElement) => void, { x = 0, y = 0, angle = 0, scale = 1, layer = "props" as Layer } = {}) {
        this.x = x; this.y = y; this.angle = angle; this.scale = scale;
        this.g = el("g", {}, stage.layer[layer]); draw(this.g);
        stage.add(this);
    }
    update() { this.g.setAttribute("transform", `translate(${this.x} ${this.y}) rotate(${this.angle}) scale(${this.scale})`); }
}

// What a scene file exports.
export type Scene = {
    title: string;
    W?: number; H?: number; floor?: number;
    background?: string;
    play(st: Stage): Promise<void>;
};
export const scene = (s: Scene) => s;

// A sound effect from a text prompt (generated once, cached): starts now, does not block the script.
// `seconds` is the clip length asked from the generator; `volume` 0–2 (1 = as generated).
export function sfx(prompt: string, o: { seconds?: number; volume?: number } = {}) {
    sound.cue({ kind: "sfx", prompt, seconds: o.seconds, volume: o.volume });
}

// Runs a scene: clock reset, stage rebuilt, script started. Returns when the script ends.
export async function play(st: Stage, s: Scene) {
    clock.reset();
    sound.cues = [];
    st.reset();
    clock.render = dt => st.frame(dt);
    st.frame(0);
    await s.play(st);
}
