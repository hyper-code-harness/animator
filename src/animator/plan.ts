import { existsSync } from "node:fs";
import { isAbsolute } from "node:path";

const SIZES = ["wide", "full", "medium", "close", "detail"];
const filled = (v: unknown) => typeof v === "string" && v.trim().length > 0;

/** Reads the plan of a scene and checks it as a director would, before any code or paid generation.
 *
 * `errors` are missing decisions; `warnings` are habits that make a scene flat: only speakers on screen, one shot size
 * in a row, no pause, no establishing shot. A warning may be ignored on purpose.
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name, a `.anime.ts` path or a `.plan.json` path. */
    scene: string;
}): Promise<{ path: string; plan: types.animator.ScenePlan; seconds: number; errors: string[]; warnings: string[] }> {
    const s = String(opts.scene ?? "").trim();
    const path = s.endsWith(".plan.json")
        ? (isAbsolute(s) ? s : ctx.fns.workspace.resolve({ path: s }))
        : ctx.fns.animator.file({ scene: s }).path.replace(/\.anime\.ts$/, ".plan.json");
    if (!existsSync(path)) throw new Error(`animator.plan: no plan at ${path}`);
    let plan: types.animator.ScenePlan;
    try { plan = JSON.parse(await Bun.file(path).text()); } catch (e) { throw new Error(`animator.plan: ${path} is not JSON: ${(e as Error).message}`); }
    if (!plan || typeof plan !== "object" || !Array.isArray(plan.shots) || !plan.shots.length) throw new Error(`animator.plan: ${path} has no shots`);

    const errors: string[] = [], warnings: string[] = [];
    const need = (v: unknown, what: string) => { if (!filled(v)) errors.push(`missing: ${what}`); };
    need(plan.title, "title"); need(plan.about, "about"); need(plan.pov, "pov"); need(plan.reveal, "reveal"); need(plan.finalFrame, "finalFrame");
    for (const k of ["situation", "conflict", "change", "ending"] as const) need(plan.story?.[k], `story.${k}`);
    for (const k of ["understands", "feels", "leavesWith"] as const) need(plan.viewer?.[k], `viewer.${k}`);
    for (const r of plan.references ?? []) if (!filled(r.role) || !filled(r.take)) errors.push(`reference "${r.name}": say its role and what to take from it`);

    const ids = new Set<string>();
    for (const [i, x] of plan.shots.entries()) {
        const id = x.id || `#${i + 1}`;
        if (!filled(x.id)) errors.push(`shot ${id}: no id`);
        if (ids.has(id)) errors.push(`shot ${id}: the id is used twice`);
        ids.add(id);
        if (!SIZES.includes(x.size)) errors.push(`shot ${id}: size must be ${SIZES.join(", ")}`);
        if (!(Number(x.seconds) > 0)) errors.push(`shot ${id}: seconds must be positive`);
        for (const k of ["on", "action", "start", "end"] as const) if (!filled(x[k])) errors.push(`shot ${id}: missing ${k}`);
        if (filled(x.start) && x.start === x.end) errors.push(`shot ${id}: nothing changes, start and end are the same`);
        if (filled(x.line) && !filled(x.speaker)) errors.push(`shot ${id}: a line without a speaker`);
        if (x.seconds > 15) warnings.push(`shot ${id}: ${x.seconds} s is long; split it`);
        const [a, b] = [plan.shots[i - 1], plan.shots[i - 2]];
        if (a && b && a.size === x.size && b.size === x.size) warnings.push(`shot ${id}: third ${x.size} shot in a row`);
    }
    const spoken = plan.shots.filter(x => filled(x.line));
    if (!plan.shots.slice(0, 3).some(x => x.size === "wide")) warnings.push("no wide shot among the first three: the viewer does not know the place");
    if (spoken.length > 1 && spoken.every(x => x.on === x.speaker)) warnings.push("the camera is always on the speaker: put at least one important line on the listener");
    if (spoken.length > 1 && spoken.length === plan.shots.length) warnings.push("every shot has a line: add a silent reaction or a pause");
    if (!plan.shots.some(x => x.size === "close" || x.size === "detail")) warnings.push("no close-up or detail: nothing is marked as important");
    return { path, plan, seconds: plan.shots.reduce((n, x) => n + (Number(x.seconds) || 0), 0), errors, warnings };
}
