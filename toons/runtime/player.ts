// Browser entry: mounts the stage, plays the scene, drives the clock.
// Live mode: requestAnimationFrame moves the clock; click restarts; sound cues play their prepared clips.
// Record mode (?record): nothing moves by itself; the recorder calls window.animator.step(ms) per frame
// and reads window.animator.cues() at the end to mix the sound track.
import { clock, play, sound, Stage, type Cue } from "animator";
import sceneDef from "animator:scene";

declare global {
    interface Window {
        animator: { step(ms: number): Promise<boolean>; done: boolean; error: string | null; title: string; cues(): Cue[] };
        __animatorSounds?: Record<string, number>;
        __animatorSoundUrl?: string;
    }
}

const svg = document.getElementById("stage") as unknown as SVGSVGElement;
const s = sceneDef;
const st = new Stage(svg, { W: s.W, H: s.H, floor: s.floor });
if (s.background) svg.style.background = s.background;
sound.known = window.__animatorSounds ?? {};
const api: Window["animator"] = (window.animator = {
    done: false, error: null as string | null, title: s.title,
    step: (ms: number): Promise<boolean> => clock.step(ms).then(() => api.done),
    cues: () => sound.cues,
});
const fail = (e: any) => {
    api.error = String(e?.stack ?? e);
    const p = document.getElementById("error");
    if (p) { p.textContent = api.error; p.hidden = false; }
};
const playing = new Set<HTMLAudioElement>();
const start = () => {
    for (const a of playing) a.pause();
    playing.clear();
    api.done = false; play(st, s).then(() => { api.done = true; }, fail);
};

if (!document.body.hasAttribute("data-record")) {
    const base = window.__animatorSoundUrl;
    if (base) sound.onCue = (c: Cue) => {
        if (sound.known[c.id] == null) return;
        const a = new Audio(base + encodeURIComponent(c.id));
        a.volume = Math.min(1, c.volume ?? 1);
        playing.add(a); a.onended = () => playing.delete(a);
        a.play().catch(() => playing.delete(a));          // blocked until the first click: the click restarts with sound
    };
    let last = performance.now();
    const loop = (now: number) => {
        const dt = Math.min(50, now - last); last = now;
        clock.step(dt).then(() => requestAnimationFrame(loop), fail);
    };
    requestAnimationFrame(loop);
    svg.addEventListener("click", start);
    const fs = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(fail);
    document.getElementById("fs")?.addEventListener("click", fs);
    document.addEventListener("keydown", e => { if (e.key === "f" || e.key === "F") fs(); });
}
start();
