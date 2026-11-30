import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Lists a hero's spoken lines in a cartoon project: every voice cue of the hero in its scenes, with the clip state
 *
 * Use to hear how a hero sounds (the hero page plays these clips) or to find which lines still need a voice. A line
 * belongs to the hero when it is spoken in the hero's voice in a scene that uses the hero. Scenes are run headless
 * once (`animator.sounds` with `list: true`) and the result is kept in memory until a scene file changes.
 * @param opts.project Absolute path of the cartoon project folder.
 * @param opts.name Hero name — the file `heroes/<name>.ts`.
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Absolute path of the cartoon project folder. */
    project: string;
    /** Hero name — the file `heroes/<name>.ts`. */
    name: string;
}): Promise<{ voice: string; lines: { scene: string; id: string; text: string; style: string; cached: boolean; seconds: number | null }[] }> {
    const d = await ctx.fns.animator.heroScene({ project: opts.project });
    const h = d.heroes.find(x => x.name === opts.name);
    if (!h || !h.voice) return { voice: h?.voice ?? "", lines: [] };
    const st = ((ctx.state as any).animator ??= {}) as { cues?: Map<string, { mtime: number; items: any[] }> };
    const cache = (st.cues ??= new Map());
    const lines: { scene: string; id: string; text: string; style: string; cached: boolean; seconds: number | null }[] = [];
    const files = readdirSync(d.project).filter(f => f.endsWith(".anime.ts"));
    for (const scene of h.scenes) {
        const file = join(d.project, `${scene}.anime.ts`);
        if (!files.includes(`${scene}.anime.ts`)) continue;
        // a scene also depends on common.ts / sets: key on the newest file of the project
        const mtime = Math.max(statSync(file).mtimeMs, ...["common.ts"].map(f => { try { return statSync(join(d.project, f)).mtimeMs; } catch { return 0; } }));
        let hit = cache.get(file);
        if (!hit || hit.mtime !== mtime) {
            const r = await ctx.fns.animator.sounds({ scene: file, list: true });
            hit = { mtime, items: r.items ?? [] };
            cache.set(file, hit);
        }
        for (const c of hit.items) if (c.kind === "voice" && c.voice === h.voice)
            lines.push({ scene, id: c.id, text: c.text ?? "", style: c.style ?? "", cached: c.cached, seconds: c.seconds });
    }
    return { voice: h.voice, lines };
}
