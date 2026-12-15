import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Prepares the sound of a scene: collects its cues and generates every clip that is not cached yet
 *
 * Use before playing or rendering a scene with sound — `animator.render` calls it itself. A scene makes sound with
 * `hero.say(text)` when the hero has a `voice` (look) or `say(text, { voice, style })`, and with `sfx(prompt)`.
 * The scene runs headless once to list the cues; voices are synthesized with Gemini TTS (`tts.gemini`), effects
 * with ElevenLabs (`elevenlabs.sfx`). Clips are cached by content in `~/.hyper/cache/animator/sounds`, so a
 * repeated call only pays for changed lines. With `list: true` it only reports the cues and the cache state.
 * @param opts.scene Scene name or path to a `.anime.ts` file.
 * @param opts.list Only list cues (returned in `items`), generate nothing. @default false
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name (e.g. `clinic`) or a path to a `.anime.ts` file. */
    scene: string;
    /** Only list cues and which are cached; generate nothing. @default false */
    list?: boolean;
}): Promise<{ dir: string; cues: number; cached: number; generated: number; failed: { id: string; what: string; error: string }[]; seconds: number;
    /** Every distinct cue in order of first use, with its clip state (filled with `list: true`). */
    items?: { id: string; at: number; kind: "voice" | "sfx"; text?: string; voice?: string; style?: string; prompt?: string; cached: boolean; seconds: number | null }[] }> {
    const dir = soundsDir();
    const built = await ctx.fns.animator.build({ scene: opts.scene, record: true });
    if (built.error) throw new Error(`animator.sounds: the scene does not build:\n${built.error}`);
    const f = ctx.fns.animator.file({ scene: opts.scene });
    const page = await ctx.fns.workspace.tmp({ path: `animator/${f.name}-cues-${Date.now()}.html` });
    await Bun.write(page, built.html);
    const p = Bun.spawn(["bun", join(f.toons, "runtime/record.ts"), page, "/dev/null", "30", "1", "600", "cues"], { stdout: "pipe", stderr: "pipe" });
    const [stdout, stderr] = [await new Response(p.stdout).text(), await new Response(p.stderr).text()];
    await p.exited;
    const line = stdout.trim().split("\n").pop() ?? "";
    let res: { cues: any[]; errors: string[] };
    try { res = JSON.parse(line); } catch { throw new Error(`animator.sounds: could not run the scene: ${(stderr || stdout).slice(0, 600)}`); }
    if (res.errors?.length) throw new Error(`animator.sounds: the scene failed: ${res.errors[0]!.slice(0, 600)}`);
    const uniq = new Map<string, any>();
    for (const c of res.cues) if (!uniq.has(c.id)) uniq.set(c.id, c);
    const have = (id: string) => ["wav", "mp3"].some(e => existsSync(join(dir, `${id}.${e}`)));
    const todo = [...uniq.values()].filter(c => !have(c.id));
    const failed: { id: string; what: string; error: string }[] = [];
    let generated = 0, seconds = 0;
    if (!opts.list) {
        // a few at a time: TTS and SFX APIs rate-limit bursts
        for (let i = 0; i < todo.length; i += 4) {
            await Promise.all(todo.slice(i, i + 4).map(async c => {
                const what = c.kind === "voice" ? `${c.voice}: ${c.text}` : `sfx: ${c.prompt}`;
                try {
                    if (c.kind === "voice") {
                        const out = join(dir, `${c.id}.wav`);
                        // style goes to tts.gemini as speech_metadata (Interactions API), never into the spoken text
                        const how = c.style ? String(c.style).trim() : "";
                        // the model can still add or drop words: check each clip with local Whisper
                        // (when installed) and regenerate up to 3 times, keeping the cleanest take
                        let best = Infinity;
                        for (let attempt = 0; attempt < 3; attempt++) {
                            const tmp = join(dir, `${c.id}.try${attempt}.wav`);
                            await ctx.fns.tts.gemini({ text: c.text, ...(how ? { style: how } : {}), voice: c.voice, out: tmp, strip: false });
                            const extra = await extraWords(ctx, tmp, c.text);
                            if (extra < best) { best = extra; renameSync(tmp, out); } else unlinkSync(tmp);
                            if (best <= 2) break;
                        }
                    } else {
                        const out = join(dir, `${c.id}.mp3`);
                        await ctx.fns.elevenlabs.sfx({ prompt: c.prompt, out, ...(c.seconds ? { seconds: c.seconds } : {}) });
                    }
                    generated++;
                } catch (e: any) { failed.push({ id: c.id, what: what.slice(0, 120), error: String(e?.message ?? e).slice(0, 300) }); }
            }));
        }
    }
    const index = readIndex(dir, true);
    for (const c of uniq.values()) seconds += index[c.id] ?? 0;
    const items = opts.list ? [...uniq.values()].map(c => ({ id: c.id, at: c.at, kind: c.kind, text: c.text, voice: c.voice, style: c.style, prompt: c.prompt, cached: have(c.id), seconds: index[c.id] ?? null })) : undefined;
    return { dir, cues: res.cues.length, cached: uniq.size - todo.length, generated, failed, seconds: +seconds.toFixed(1), ...(items ? { items } : {}) };
}

// mismatch between the clip and the line: extra words heard + long words missing (0 when Whisper is unavailable)
async function extraWords(ctx: Context, path: string, line: string): Promise<number> {
    const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
    try {
        const t: any = await (ctx.fns as any).whisper.transcribe({ path });
        const want = new Set(norm(line)), got = norm(String(t?.text ?? ""));
        const heard = new Set(got);
        const extra = got.filter(w => !want.has(w)).length;
        const missing = norm(line).filter(w => w.length > 3 && !heard.has(w)).length;
        return extra + missing + (got.length > norm(line).length * 1.4 ? 99 : 0);
    } catch { return 0; }
}

const soundsDir = () => { const d = join(homedir(), ".hyper/cache/animator/sounds"); mkdirSync(d, { recursive: true }); return d; };

// id → seconds of every cached clip; lengths are probed once and kept in index.json
function readIndex(dir: string, probe: boolean): Record<string, number> {
    const file = join(dir, "index.json");
    let idx: Record<string, number> = {};
    try { idx = JSON.parse(readFileSync(file, "utf8")); } catch {}
    let changed = false;
    for (const n of readdirSync(dir)) {
        const m = /^([vs][0-9a-f]{16})\.(wav|mp3)$/.exec(n);
        if (!m || idx[m[1]!] != null || !probe) continue;
        const r = Bun.spawnSync(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", join(dir, n)]);
        const s = Number(r.stdout.toString().trim());
        if (s > 0) { idx[m[1]!] = +s.toFixed(3); changed = true; }
    }
    if (changed) writeFileSync(file, JSON.stringify(idx));
    return idx;
}
