import { existsSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";

/**
 * Resolves a scene reference to its `.anime.ts` file: a bundled scene name or a path in the workspace
 *
 * Use before building, playing or rendering a scene. A bare name (`clinic`) is a scene shipped with the plugin
 * (`toons/scenes/<name>.anime.ts`); anything with a slash or ending in `.anime.ts` is a file path, relative to the
 * workspace or absolute. The file must exist and end in `.anime.ts`.
 * @param opts.scene Scene name or path.
 */
export default function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name (e.g. `clinic`) or a path to a `.anime.ts` file, workspace-relative or absolute. */
    scene: string;
}): { path: string; name: string; bundled: boolean; toons: string } {
    const toons = resolve(import.meta.dir, "../../toons");
    const s = String(opts.scene ?? "").trim();
    if (!s || s.length > 400 || /[\u0000-\u001f]/.test(s)) throw new Error(`animator: invalid scene "${s}"`);
    const bundled = !s.includes("/") && !s.endsWith(".anime.ts");
    const path = bundled ? join(toons, "scenes", `${s}.anime.ts`) : isAbsolute(s) ? s : ctx.fns.workspace.resolve({ path: s });
    if (!path.endsWith(".anime.ts")) throw new Error(`animator: a scene file must end in .anime.ts: "${s}"`);
    if (!existsSync(path)) throw new Error(`animator: scene not found: ${bundled ? `no bundled scene "${s}" (see animator.list)` : path}`);
    const name = path.split("/").pop()!.replace(/\.anime\.ts$/, "");
    return { path, name, bundled, toons };
}
