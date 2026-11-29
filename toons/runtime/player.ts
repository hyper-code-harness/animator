// Browser entry: mounts the stage, plays the scene, drives the clock.
// Live mode: requestAnimationFrame moves the clock; click restarts.
// Record mode (?record): nothing moves by itself; the recorder calls window.animator.step(ms) per frame.
import { clock, play, Stage } from "animator";
import sceneDef from "animator:scene";

declare global { interface Window { animator: { step(ms: number): Promise<boolean>; done: boolean; error: string | null; title: string } } }

const svg = document.getElementById("stage") as unknown as SVGSVGElement;
const s = sceneDef;
const st = new Stage(svg, { W: s.W, H: s.H, floor: s.floor });
if (s.background) svg.style.background = s.background;
const api: Window["animator"] = (window.animator = { done: false, error: null as string | null, title: s.title, step: (ms: number): Promise<boolean> => clock.step(ms).then(() => api.done) });
const fail = (e: any) => {
    api.error = String(e?.stack ?? e);
    const p = document.getElementById("error");
    if (p) { p.textContent = api.error; p.hidden = false; }
};
const start = () => { api.done = false; play(st, s).then(() => { api.done = true; }, fail); };
start();

if (!document.body.hasAttribute("data-record")) {
    let last = performance.now();
    const loop = (now: number) => {
        const dt = Math.min(50, now - last); last = now;
        clock.step(dt).then(() => requestAnimationFrame(loop), fail);
    };
    requestAnimationFrame(loop);
    svg.addEventListener("click", start);
}
