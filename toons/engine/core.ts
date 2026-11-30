// Engine primitives: svg elements, a virtual clock, tweens, wrapped text.
// Every animation reads time from `clock`, never from performance.now/setTimeout: in the
// player the clock follows requestAnimationFrame, in the recorder it is stepped frame by frame,
// so a recorded video is exactly as smooth as the code says.

export const NS = "http://www.w3.org/2000/svg";

export type Attrs = Record<string, string | number>;
export type Rect = { x: number; y: number; w: number; h: number };

export function el(tag: string, attrs: Attrs = {}, parent?: Element): SVGElement {
    const e = document.createElementNS(NS, tag) as SVGElement;
    for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
}

export const ease = {
    linear: (t: number) => t,
    inOut: (t: number) => 0.5 - Math.cos(Math.PI * t) / 2,
    out: (t: number) => 1 - (1 - t) * (1 - t),
    backOut: (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
};
export type Ease = (t: number) => number;

// ── virtual clock ──────────────────────────────────────────────────────────
type Timer = { at: number; fn: () => void; run: number };
// a macrotask turn without setTimeout's 4 ms clamp (nested timers), so stepping thousands of frames stays fast
const yieldTask: () => Promise<void> = typeof MessageChannel === "undefined" ? () => new Promise(r => setTimeout(r, 0)) : (() => {
    const ch = new MessageChannel(), q: (() => void)[] = [];
    ch.port1.onmessage = () => q.shift()?.();
    return () => new Promise<void>(r => { q.push(r); ch.port2.postMessage(0); });
})();
export const clock = {
    now: 0,                      // ms since the scene started
    run: 0,                      // bumped on restart: callbacks of an old run are dropped
    timers: [] as Timer[],
    frames: new Set<(dt: number) => void>(),
    seed: 1,
    render: null as null | ((dt: number) => void),   // drawn after all tweens of the frame
    reset() { this.now = 0; this.run++; this.timers = []; this.frames.clear(); this.seed = 1; this.render = null; },
    wait(ms: number): Promise<void> {
        const run = this.run;
        return new Promise(res => this.timers.push({ at: this.now + Math.max(0, ms), fn: res, run }));
    },
    // advance time by dt ms: fire due timers in order, then one frame
    async step(dt: number) {
        const end = this.now + dt;
        for (;;) {
            await Promise.resolve(); await Promise.resolve();
            this.timers.sort((a, b) => a.at - b.at);
            const t = this.timers[0];
            if (!t || t.at > end) break;
            this.timers.shift();
            if (t.run !== this.run) continue;
            this.now = Math.max(this.now, t.at);
            t.fn();
            await yieldTask();
        }
        this.now = end;
        for (const f of [...this.frames]) f(dt / 1000);
        this.render?.(dt / 1000);
        await yieldTask();
    },
};
export const wait = (ms: number) => clock.wait(ms);

// Sound: a scene does not play audio itself, it marks cues on the clock. The page knows the length of every
// prepared clip (`known`, id → seconds); the live player plays a cue's clip, the recorder mixes all cues into the MP4.
export type Cue = { at: number; id: string; kind: "voice" | "sfx"; text?: string; voice?: string; style?: string; prompt?: string; seconds?: number; volume?: number };
export const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
export const cueId = (c: Omit<Cue, "at" | "id" | "volume">) => c.kind === "voice"
    ? "v" + fnv(`${c.voice}\u0001${c.style ?? ""}\u0001${c.text}`) + fnv(`${c.text}\u0001${c.voice}`)
    : "s" + fnv(`${c.prompt}\u0001${c.seconds ?? ""}`) + fnv(`${c.seconds ?? ""}\u0001${c.prompt}`);
export const sound = {
    cues: [] as Cue[],
    known: {} as Record<string, number>,
    onCue: null as null | ((c: Cue) => void),
    cue(c: Omit<Cue, "at" | "id">): Cue {
        const cue: Cue = { ...c, id: cueId(c), at: Math.round(clock.now) };
        this.cues.push(cue); this.onCue?.(cue);
        return cue;
    },
    // seconds of a prepared clip, or null while it is not generated yet
    length(id: string): number | null { return this.known[id] ?? null; },
};
// seeded random: the same scene looks the same on every play and in the video
export const rnd = (a: number, b: number) => {
    clock.seed = (clock.seed * 16807) % 2147483647;
    return a + ((clock.seed - 1) / 2147483646) * (b - a);
};
export const deg = (r: number) => (r * 180) / Math.PI;

export function tween(obj: object, to: Record<string, number>, ms: number, e: Ease = ease.inOut): Promise<void> {
    const from: Record<string, number> = {};
    for (const k in to) from[k] = (obj as any)[k];
    const t0 = clock.now;
    return new Promise(res => {
        const f = () => {
            const p = ms <= 0 ? 1 : Math.min(1, (clock.now - t0) / ms), q = e(p);
            for (const k in to) (obj as any)[k] = from[k] + (to[k] - from[k]) * q;
            if (p >= 1) { clock.frames.delete(f); res(); }
        };
        clock.frames.add(f);
    });
}

export type TextOpts = { x?: number; y?: number; size?: number; weight?: string | number; fill?: string; maxChars?: number; anchor?: string; valign?: "middle" | "top" };
// multi-line text wrapped by character count
export function text(parent: Element, str: string, o: TextOpts = {}): SVGElement {
    const { x = 0, y = 0, size = 12, weight = "bold", fill = "#333", maxChars = 99, anchor = "middle", valign = "middle" } = o;
    const lines: string[] = [];
    for (const w of String(str).split(" ")) {
        const l = lines[lines.length - 1];
        if (l !== undefined && (l + " " + w).length <= maxChars) lines[lines.length - 1] = l + " " + w;
        else lines.push(w);
    }
    const y0 = valign === "middle" ? y - (lines.length - 1) * size * 0.6 : y;
    const t = el("text", { x, y: y0, "font-size": size, "font-weight": weight, fill, "text-anchor": anchor, "dominant-baseline": "middle" }, parent);
    lines.forEach((l, i) => { const s = el("tspan", { x, dy: i ? size * 1.2 : 0 }, t); s.textContent = l; });
    return t;
}

export const union = (rs: Rect[]): Rect => {
    const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y));
    return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y };
};
