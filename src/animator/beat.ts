/**
 * Finds the tempo of a music file and the time of its first beat, to move things in time with it.
 *
 * Beat n falls at first + n * beat seconds. Works for music with a steady tempo; needs ffmpeg. The tempo may come out
 * doubled or halved and the beat may be the off-beat: others lists the next candidates, and drift shows how far the beat
 * wanders between quarters of the track, in beats (above 0.15 do not trust it). Listen once before relying on it.
 * @param opts.file Absolute path of the audio file.
 * @param opts.min Slowest tempo to look for, beats a minute. @default 70
 * @param opts.max Fastest tempo to look for, beats a minute. @default 140
 */
export default async function (_ctx: Context, _session: Session | null, opts: {
    /** Absolute path of the audio file. */
    file: string;
    /** Slowest tempo to look for, beats a minute. @default 70 */
    min?: number;
    /** Fastest tempo to look for, beats a minute. @default 140 */
    max?: number;
}): Promise<{ bpm: number; beat: number; first: number; drift: number; seconds: number; others: number[] }> {
    const min = opts.min ?? 70, max = opts.max ?? 140, rate = 11025, hop = 128;
    if (!(min >= 30 && max > min && max <= 300)) throw new Error("animator.beat: need 30 <= min < max <= 300");
    if (!(await Bun.file(opts.file).exists())) throw new Error(`animator.beat: file not found: ${opts.file}`);
    const p = Bun.spawn(["ffmpeg", "-v", "error", "-i", opts.file, "-ac", "1", "-ar", String(rate), "-af", "highpass=f=30", "-f", "f32le", "-"], { stdin: "ignore", stdout: "pipe", stderr: "pipe" });
    const [raw, err, code] = await Promise.all([new Response(p.stdout).arrayBuffer(), new Response(p.stderr).text(), p.exited]);
    if (code) throw new Error(`animator.beat: ffmpeg failed: ${err.slice(-300)}`);
    const x = new Float32Array(raw), frames = Math.floor(x.length / hop) - 1, seconds = x.length / rate;
    if (seconds < 8) throw new Error("animator.beat: need at least 8 seconds of music");
    // onset strength: how much louder every short frame is than the one before, in bass and in everything above
    const onset = new Float64Array(frames), a = 1 - Math.exp(-2 * Math.PI * 180 / rate); let low = 0, wasLow = 0, wasHigh = 0;
    for (let i = 0; i < frames; i++) {
        let el = 0, eh = 0; for (let k = i * hop; k < (i + 2) * hop; k++) { const v = x[k]!; if (k < (i + 1) * hop) low += a * (v - low); const h = v - low; el += low * low; eh += h * h; }
        const l = Math.log1p(1000 * el / hop), h = Math.log1p(1000 * eh / hop);
        onset[i] = Math.max(0, l - wasLow) + Math.max(0, h - wasHigh); wasLow = l; wasHigh = h;
        if (i % 20000 === 19999) await Bun.sleep(0);
    }
    onset[0] = 0; const mean = onset.reduce((s, v) => s + v, 0) / frames, dt = hop / rate;
    const pulse = (bpm: number, from = 0, to = frames) => { const w = 2 * Math.PI * bpm / 60 * dt; let re = 0, im = 0; for (let i = from; i < to; i++) { const v = onset[i]! - mean; re += v * Math.cos(w * i); im += v * Math.sin(w * i); } return { size: Math.hypot(re, im), at: (Math.atan2(im, re) / (2 * Math.PI) + 1) % 1 }; };
    // a real beat is also divided in halves and quarters; a syncopated pattern alone is not
    const score = (bpm: number) => pulse(bpm).size + pulse(bpm * 2).size + pulse(bpm * 4).size / 2;
    const found: { bpm: number; size: number }[] = [], step = 60 / seconds / 4; let n = 0;
    for (let bpm = min; bpm <= max; bpm += step) { found.push({ bpm, size: score(bpm) }); if (++n % 40 === 0) await Bun.sleep(0); }
    found.sort((p, q) => q.size - p.size);
    const top: typeof found = []; for (const f of found) { if (top.every(t => Math.abs(t.bpm - f.bpm) > 1.5)) top.push(f); if (top.length === 4) break; }
    let best = top[0]!; for (let d = step / 2; d > 0.002; d /= 2) for (const bpm of [best.bpm - d, best.bpm + d]) { const size = score(bpm); if (size > best.size) best = { bpm, size }; }
    const at = pulse(best.bpm).at, q = Math.floor(frames / 4);
    const drift = Math.max(...[0, 1, 2, 3].map(i => { const d = pulse(best.bpm, i * q, (i + 1) * q).at - at; return Math.abs(d - Math.round(d)); }));
    const round = (v: number, k: number) => Math.round(v * k) / k, beat = 60 / best.bpm;
    return { bpm: round(best.bpm, 100), beat: round(beat, 1e5), first: round((at * beat + hop / rate) % beat, 1000), drift: round(drift, 100), seconds: round(seconds, 10), others: top.slice(1).map(t => round(t.bpm, 10)) };
}
