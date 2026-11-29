import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";

/**
 * Lists what a cartoon can be made of: bundled scenes, heroes, sets and props, with the first comment line of each
 *
 * Use before writing a new `.anime.ts` scene, to reuse existing heroes (`animator/heroes/<name>`), sets
 * (`animator/sets/<name>`) and props (`animator/props/<name>`) instead of drawing them again. Each entry has the
 * import path and the file's own one-line description.
 */
export default async function (_ctx: Context, _session: Session | null, _opts?: {}): Promise<{
    dir: string;
    scenes: { name: string; about: string }[];
    heroes: { import: string; about: string }[];
    sets: { import: string; about: string }[];
    props: { import: string; about: string }[];
}> {
    const dir = resolve(import.meta.dir, "../../toons");
    const about = async (p: string) => {
        const lines = (await Bun.file(p).text()).split("\n");
        return (lines.find(l => l.startsWith("//")) ?? "").replace(/^\/\/\s*/, "").slice(0, 200);
    };
    const read = async (sub: string) => {
        const names = readdirSync(join(dir, sub)).filter(n => n.endsWith(".ts")).sort();
        return Promise.all(names.map(async n => ({ import: `animator/${sub}/${n.replace(/\.ts$/, "")}`, about: await about(join(dir, sub, n)) })));
    };
    const scenes = await Promise.all(readdirSync(join(dir, "scenes")).filter(n => n.endsWith(".anime.ts")).sort()
        .map(async n => ({ name: n.replace(/\.anime\.ts$/, ""), about: await about(join(dir, "scenes", n)) })));
    return { dir, scenes, heroes: await read("heroes"), sets: await read("sets"), props: await read("props") };
}
