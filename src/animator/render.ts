import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";

/**
 * Renders a `.anime.ts` scene to an MP4 video in the background
 *
 * Use when the person wants a video file of a cartoon. Builds the record page, then starts a background job:
 * headless Chrome steps the scene clock exactly one frame at a time, so the video is smooth whatever the machine
 * speed. Mode `fast` (default) takes each frame's SVG markup, rasterizes it with resvg in parallel workers and
 * encodes with VideoToolbox: about 1/3 of the cartoon length at 1920×1080. Mode `chrome` screenshots every frame
 * instead — about 3–5× the cartoon length, for effects resvg cannot draw. Returns the job at once; the job reports
 * to the calling agent when the file is written — do not poll it. Needs Google Chrome and ffmpeg on this machine.
 * @param opts.scene Scene name or path to a `.anime.ts` file.
 * @param opts.out Output .mp4 path, workspace-relative or absolute. @default ~/Downloads/<scene>.mp4
 * @param opts.fps Frames per second. @default 30
 * @param opts.scale Pixel scale of the 960×540 stage: 2 gives 1920×1080. @default 2
 * @param opts.mode `fast` (resvg) or `chrome` (screenshots). @default "fast"
 * @param opts.sound Generate missing clips (animator.sounds) and mix the scene's voices and effects in. @default true
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name (e.g. `clinic`) or a path to a `.anime.ts` file. */
    scene: string;
    /** Output .mp4 path, workspace-relative or absolute. @default ~/Downloads/<scene>.mp4 */
    out?: string;
    /** Frames per second, 10–60. @default 30 */
    fps?: number;
    /** Pixel scale of the 960×540 stage, 1–3; 2 gives 1920×1080. @default 2 */
    scale?: number;
    /** `fast` rasterizes the SVG with resvg; `chrome` screenshots each frame (slow, pixel-exact). @default "fast" */
    mode?: "fast" | "chrome";
    /** Generate missing clips (animator.sounds) and mix the scene's voices and effects into the video. @default true */
    sound?: boolean;
}): Promise<{ jobId: string; out: string; page: string; sound?: { cues: number; cached: number; generated: number; failed: number } }> {
    const snd = opts.sound === false ? null : await ctx.fns.animator.sounds({ scene: opts.scene });
    if (snd?.failed.length) throw new Error(`animator.render: ${snd.failed.length} sound clip(s) failed: ${snd.failed.map(x => `${x.what} — ${x.error}`).join("; ").slice(0, 800)}`);
    const built = await ctx.fns.animator.build({ scene: opts.scene, record: true });
    if (built.error) throw new Error(`animator.render: the scene does not build:\n${built.error}`);
    const f = ctx.fns.animator.file({ scene: opts.scene });
    const fps = Math.min(60, Math.max(10, Math.round(opts.fps ?? 30)));
    const scale = Math.min(3, Math.max(1, opts.scale ?? 2));
    const out = opts.out ? (opts.out.startsWith("~/") ? join(homedir(), opts.out.slice(2)) : resolve(ctx.fns.workspace.resolve({ path: opts.out }))) : join(homedir(), "Downloads", `${f.name}.mp4`);
    if (!out.endsWith(".mp4")) throw new Error("animator.render: out must end in .mp4");
    mkdirSync(dirname(out), { recursive: true });
    const page = await ctx.fns.workspace.tmp({ path: `animator/${f.name}-${Date.now()}.html` });
    await Bun.write(page, built.html);
    const q = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
    const job = await ctx.fns.jobs.start({
        command: `bun ${q(join(f.toons, "runtime/record.ts"))} ${q(page)} ${q(out)} ${fps} ${scale} 600 ${opts.mode === "chrome" ? "chrome" : "fast"}${snd?.cues ? ` ${q(snd.dir)}` : ""}`,
        title: `animator: ${f.name} → ${out.split("/").pop()}`,
        prompt: `Video of "${built.title}" rendered to ${out} — check a frame (ffmpeg -ss) and tell the person.`,
    });
    return { jobId: job.id, out, page, ...(snd ? { sound: { cues: snd.cues, cached: snd.cached, generated: snd.generated, failed: snd.failed.length } } : {}) };
}
