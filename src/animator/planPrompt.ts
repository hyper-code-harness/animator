/** Turns a scene plan into one prompt for a video model: roles of the samples, constants, timed segments, bans, last frame.
 *
 * Only writes text; nothing is sent or paid for. Refuses a plan with errors. Translate a non-English plan before use:
 * the headings are English, the plan's own words stay as written. Keep it near 800 words, 1000 at most.
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name, a `.anime.ts` path or a `.plan.json` path. */
    scene: string;
    /** Only these shot ids, for generating one segment at a time. */
    shots?: string[];
}): Promise<{ prompt: string; words: number; seconds: number; warnings: string[] }> {
    const r = await ctx.fns.animator.plan({ scene: opts.scene });
    if (r.errors.length) throw new Error(`animator.planPrompt: fix the plan first:\n${r.errors.join("\n")}`);
    const p = r.plan;
    const unknown = (opts.shots ?? []).filter(id => !p.shots.some(x => x.id === id));
    if (unknown.length) throw new Error(`animator.planPrompt: no shot ${unknown.join(", ")}`);
    const shots = opts.shots?.length ? p.shots.filter(x => opts.shots!.includes(x.id)) : p.shots;
    if (!shots.length) throw new Error("animator.planPrompt: no shots");
    const out: string[] = [];
    if (p.references?.length) out.push("REFERENCES", ...p.references.map((x, i) => `${i + 1}. ${x.name} — ${x.role}. Take: ${x.take}.${x.ignore ? ` Ignore: ${x.ignore}.` : ""}`), "");
    out.push("SCENE", p.about, `Point of view: ${p.pov}. ${p.reveal}`, `Feeling: ${p.viewer.feels}`, "");
    if (p.constants?.length) out.push("TRUE IN EVERY SHOT", ...p.constants.map(x => `- ${x}`), "");
    out.push("SHOTS");
    let t = 0;
    for (const x of shots) {
        const at = x.at && x.at !== "center" ? `, subject on the ${x.at} third` : "";
        out.push(`[${t.toFixed(1)}–${(t + x.seconds).toFixed(1)} s] ${x.size} shot of ${x.on}${at}. Camera: ${x.camera || "static"}. Start: ${x.start}. Action: ${x.action}. End: ${x.end}.`
            + (x.line ? ` ${x.speaker} says${x.on === x.speaker ? "" : " off screen"}: "${x.line}"` : "") + (x.sound ? ` Sound: ${x.sound}.` : ""));
        t += x.seconds;
    }
    out.push("", "DO NOT", ...["background music", ...(p.bans ?? [])].map(x => `- ${x}`));
    const last = shots[shots.length - 1]!;
    out.push("", `LAST FRAME: ${last === p.shots[p.shots.length - 1] ? p.finalFrame : last.end}`);
    const prompt = out.join("\n"), words = prompt.split(/\s+/).length;
    return { prompt, words, seconds: t, warnings: [...r.warnings, ...(words > 1000 ? [`${words} words: over 1000, generate fewer shots at a time`] : [])] };
}
