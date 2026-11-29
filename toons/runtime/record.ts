export {};
// Video recorder: headless Chrome steps the page clock frame by frame, screenshots each frame, pipes them to ffmpeg.
// bun record.ts <page.html> <out.mp4> [fps=30] [scale=2] [maxSeconds=600]
const [page, out, fpsArg, scaleArg, maxArg] = process.argv.slice(2);
if (!page || !out) { console.error("usage: bun record.ts <page.html> <out.mp4> [fps] [scale] [maxSeconds]"); process.exit(2); }
const fps = Number(fpsArg ?? 30), scale = Number(scaleArg ?? 2), maxSeconds = Number(maxArg ?? 600);
const chromeBin = process.env.CHROME_BIN ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9400 + Math.floor(Math.random() * 500);
const profile = `/tmp/animator-rec-${process.pid}`;
const chrome = Bun.spawn([chromeBin, "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "--window-size=960,540", "about:blank"], { stdout: "ignore", stderr: "ignore" });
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
await send("Emulation.setDeviceMetricsOverride", { width: 960, height: 540, deviceScaleFactor: scale, mobile: false });
await send("Page.navigate", { url: "file://" + page });
for (let i = 0; i < 100 && !(await evaluate("!!window.animator")); i++) await Bun.sleep(100);
const err0 = await evaluate("window.animator && window.animator.error");
if (err0 || !(await evaluate("!!window.animator"))) { console.error("scene failed: " + (err0 ?? errors.join("\n") ?? "no player")); process.exit(1); }

const ff = Bun.spawn(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", "-movflags", "+faststart", out], { stdin: "pipe" });
const dt = 1000 / fps;
let n = 0, done = false, tail = 0;
while (n < fps * maxSeconds) {
    const s = await send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
    ff.stdin.write(Buffer.from(s.result.data, "base64")); n++;
    if (done && ++tail > fps * 1.5) break;          // hold the last frame 1.5 s
    done = done || (await evaluate(`window.animator.step(${dt})`)) === true;
    const err = await evaluate("window.animator.error");
    if (err) { errors.push(err); break; }
    if (n % (fps * 10) === 0) console.log(`${n / fps}s`);
}
await ff.stdin.end(); const code = await ff.exited;
ws.close(); cleanup();
console.log(JSON.stringify({ out, frames: n, seconds: +(n / fps).toFixed(2), finished: done, ffmpeg: code, errors }));
process.exit(code || (errors.length ? 1 : 0));
