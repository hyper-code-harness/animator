export {};
// Video recorder. Headless Chrome only runs the scene: it steps the clock one frame at a time.
// fast (default): each frame's SVG markup goes to a pool of resvg workers, raw pixels go to ffmpeg (VideoToolbox on a Mac).
// chrome: Chrome screenshots every frame — slow, but pixel-exact for anything resvg cannot draw.
// cues: no video — runs the scene on big steps and prints its sound cues as JSON (what animator.sounds must prepare).
// With a sounds dir, the cues' clips (<dir>/<id>.wav|mp3) are mixed into the MP4 at their clock times.
// bun record.ts <page.html> <out.mp4> [fps=30] [scale=2] [maxSeconds=600] [fast|chrome|cues] [soundsDir]
import { cpus } from "node:os";
import { existsSync, renameSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const [page, outArg, fpsArg, scaleArg, maxArg, modeArg, soundsDir] = process.argv.slice(2);
const out = outArg!;
if (!page || !out) { console.error("usage: bun record.ts <page.html> <out.mp4> [fps] [scale] [maxSeconds] [fast|chrome]"); process.exit(2); }
const fps = Number(fpsArg ?? 30), scale = Number(scaleArg ?? 2), maxSeconds = Number(maxArg ?? 600);
const mode = modeArg === "chrome" ? "chrome" : modeArg === "cues" ? "cues" : "fast";
const W = Math.round(960 * scale), H = Math.round(540 * scale);
const t0 = performance.now();

// ---- Chrome over CDP ----
const chromeBin = process.env.CHROME_BIN ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9400 + Math.floor(Math.random() * 500);
const profile = `/tmp/animator-rec-${process.pid}`;
const chrome = Bun.spawn([chromeBin, "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars",
    // these speed up screenshots but slow down script evaluation, so only the chrome mode takes them
    ...(mode === "chrome" ? ["--disable-gpu-vsync", "--disable-frame-rate-limit", "--run-all-compositor-stages-before-draw"] : []), "--window-size=960,540", "about:blank"], { stdout: "ignore", stderr: "ignore" });
const cleanup = () => { try { chrome.kill(); } catch {} };
process.on("exit", cleanup);

let list: any;
for (let i = 0; i < 100 && !list; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await Bun.sleep(150); } }
if (!list) { console.error("chrome did not start"); process.exit(1); }
const ws = new WebSocket(list.find((t: any) => t.type === "page").webSocketDebuggerUrl);
let id = 0; const pending = new Map<number, (m: any) => void>(); const errors: string[] = [];
ws.onmessage = e => {
    const m = JSON.parse(String(e.data));
    if (m.id && pending.has(m.id)) { pending.get(m.id)!(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
await new Promise(r => (ws.onopen = r));
const send = (method: string, params: any = {}) => new Promise<any>(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression: string) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 540, deviceScaleFactor: mode === "chrome" ? scale : 1, mobile: false });
await send("Page.navigate", { url: "file://" + page });
for (let i = 0; i < 100 && !(await evaluate("!!window.animator")); i++) await Bun.sleep(100);
const err0 = await evaluate("window.animator && window.animator.error");
if (err0 || !(await evaluate("!!window.animator"))) { console.error("scene failed: " + (err0 ?? errors.join("\n") ?? "no player")); process.exit(1); }

if (mode === "cues") {
    const r = await evaluate(`(async () => { let done = window.animator.done, n = 0;
      while (!done && n++ < ${Math.round(maxSeconds * 10)}) { done = await window.animator.step(100); if (window.animator.error) break; }
      return { done, err: window.animator.error, cues: window.animator.cues() }; })()`);
    ws.close(); cleanup();
    console.log(JSON.stringify({ finished: r?.done ?? false, cues: r?.cues ?? [], errors: r?.err ? [r.err] : errors }));
    process.exit(r?.err ? 1 : 0);
}

// ---- ffmpeg ----
const hasVT = process.platform === "darwin" && (await new Response(Bun.spawn(["ffmpeg", "-hide_banner", "-encoders"], { stdout: "pipe", stderr: "ignore" }).stdout).text()).includes("h264_videotoolbox");
const codec = hasVT ? ["-c:v", "h264_videotoolbox", "-b:v", `${Math.round(6 * scale * scale)}M`, "-allow_sw", "1"] : ["-c:v", "libx264", "-crf", "18", "-preset", "veryfast"];
const input = mode === "fast"
    ? ["-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", `${W}x${H}`, "-framerate", String(fps), "-i", "-"]
    : ["-f", "image2pipe", "-framerate", String(fps), "-i", "-"];
const videoOut = soundsDir ? out.replace(/\.mp4$/, ".video.mp4") : out;
const ff = Bun.spawn(["ffmpeg", "-y", "-loglevel", "error", ...input, ...codec, "-pix_fmt", "yuv420p", "-movflags", "+faststart", videoOut], { stdin: "pipe", stderr: "inherit" });

// ---- rasterizer pool (fast mode) ----
const fontCandidates = ["/System/Library/Fonts/Helvetica.ttc", "/System/Library/Fonts/HelveticaNeue.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf"];
const fonts = fontCandidates.filter(f => existsSync(f));
const family = fonts[0]?.includes("Helvetica") ? "Helvetica" : "DejaVu Sans";
const nWorkers = mode === "fast" ? Math.max(1, Math.min(16, cpus().length - 2)) : 0;
const workers: Worker[] = [];
const ready = new Map<number, Uint8Array>();
let next = 0, written = 0, inflight = 0, rasterError = "";
let wake: (() => void) | null = null;
// frames go to ffmpeg strictly one after another, each fully flushed — a fast producer otherwise overruns the pipe
let piping: Promise<unknown> = Promise.resolve(), pipeBacklog = 0;
const toFfmpeg = (buf: Uint8Array) => { pipeBacklog++; piping = piping.then(async () => { ff.stdin.write(buf); await ff.stdin.flush(); pipeBacklog--; poke(); }); };
const poke = () => { const w = wake; wake = null; w?.(); };
for (let i = 0; i < nWorkers; i++) {
    const w = new Worker(join(import.meta.dir, "raster.worker.ts"));
    w.postMessage({ init: true, fonts, width: W, family });
    w.onmessage = (e: MessageEvent) => {
        inflight--;
        if (e.data.error) rasterError ||= e.data.error;
        else ready.set(e.data.n, new Uint8Array(e.data.px.buffer ?? e.data.px));
        while (ready.has(next)) { toFfmpeg(ready.get(next)!); ready.delete(next); next++; written++; }
        poke();
    };
    workers.push(w);
}
// The stage background lives in CSS; resvg needs it as a shape.
const grab = `(() => { const s = document.getElementById("stage"); const bg = getComputedStyle(s).backgroundColor;
  const x = s.outerHTML; const i = x.indexOf(">") + 1;
  return x.slice(0, i) + '<rect x="-100000" y="-100000" width="200000" height="200000" fill="' + bg + '"/>' + x.slice(i); })()`;
const waitFor = (cond: () => boolean) => new Promise<void>(r => { const check = () => cond() ? r() : (wake = check); check(); });

const dt = 1000 / fps;
// fast mode: the page renders a batch of frames per round trip — grab the SVG, step the clock, repeat.
const BATCH = fps;
const batch = `(async () => { const out = []; let done = window.animator.done;
  for (let i = 0; i < ${BATCH} && !done; i++) { out.push(${grab}); done = await window.animator.step(${dt}); if (window.animator.error) break; }
  return { frames: out, done, err: window.animator.error }; })()`;
let n = 0, done = false, tail = 0, lastSvg = "";
const queue: string[] = [];
while (n < fps * maxSeconds) {
    if (mode === "fast") {
        if (!queue.length && !done) {
            const r = await evaluate(batch);
            if (r.err) { errors.push(r.err); break; }
            queue.push(...r.frames); done = r.done;
        }
        const svg = queue.shift() ?? lastSvg; lastSvg = svg;
        await waitFor(() => (inflight < nWorkers * 3 && pipeBacklog < nWorkers * 2) || !!rasterError);
        if (rasterError) break;
        inflight++; workers[n % nWorkers]!.postMessage({ n, svg });
        n++;
        if (done && !queue.length && ++tail > fps * 1.5) break;      // hold the last frame 1.5 s
        continue;
    }
    const s = await send("Page.captureScreenshot", { format: "jpeg", quality: 92, optimizeForSpeed: true });
    ff.stdin.write(Buffer.from(s.result.data, "base64"));
    n++;
    if (done && ++tail > fps * 1.5) break;
    if (!done) done = (await evaluate(`window.animator.step(${dt})`)) === true;
    const err = done ? null : await evaluate("window.animator.error");
    if (err) { errors.push(err); break; }
}
const cues: { at: number; id: string; volume?: number }[] = soundsDir ? ((await evaluate("window.animator.cues()")) ?? []) : [];
ws.close(); cleanup();
if (mode === "fast") { await waitFor(() => inflight === 0); await piping; workers.forEach(w => w.terminate()); if (rasterError) errors.push("resvg: " + rasterError); }
await ff.stdin.end(); let code = await ff.exited;

// ---- sound track: every cue's clip delayed to its clock time, mixed, cut to the video length ----
let mixed = 0; const missing: string[] = [];
if (soundsDir && code === 0) {
    const clips = cues.map(c => ({ c, f: ["wav", "mp3"].map(e => join(soundsDir, `${c.id}.${e}`)).find(existsSync) }));
    for (const x of clips) if (!x.f) missing.push(x.c.id);
    const have = clips.filter(x => x.f);
    if (!have.length) renameSync(videoOut, out);
    else {
        const inputs = have.flatMap(x => ["-i", x.f!]);
        const chains = have.map((x, i) => `[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.max(0, Math.round(x.c.at))}:all=1,volume=${x.c.volume ?? 1}[a${i}]`);
        const filter = `${chains.join(";")};${have.map((_, i) => `[a${i}]`).join("")}amix=inputs=${have.length}:normalize=0:duration=longest,alimiter=limit=0.95,apad[a]`;
        const mux = Bun.spawn(["ffmpeg", "-y", "-loglevel", "error", "-i", videoOut, ...inputs, "-filter_complex", filter, "-map", "0:v", "-map", "[a]",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], { stderr: "inherit" });
        code = await mux.exited;
        if (code === 0) { unlinkSync(videoOut); mixed = have.length; }
        else errors.push("ffmpeg: sound mix failed");
    }
}
console.log(JSON.stringify({ out, mode, frames: n, sounds: mixed, ...(missing.length ? { missingSounds: missing.length } : {}), seconds: +(n / fps).toFixed(2), finished: done, wallSeconds: +((performance.now() - t0) / 1000).toFixed(1), workers: nWorkers, encoder: hasVT ? "videotoolbox" : "libx264", ffmpeg: code, errors }));
process.exit(code || (errors.length ? 1 : 0));
