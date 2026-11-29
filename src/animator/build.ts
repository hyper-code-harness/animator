import { dirname, join } from "node:path";

/**
 * Bundles a `.anime.ts` scene with the animator engine into one self-contained HTML page
 *
 * Use to get the playable page of a scene (the canvas view and the video recorder both use it). The scene and
 * everything it imports — `animator` (engine), `animator/heroes/*`, `animator/sets/*`, `animator/props/*`, or its
 * own relative files — are compiled by Bun.build into one browser script inlined in the page, so the page needs no
 * other request. With `record: true` the page does not run by itself: the recorder steps its clock frame by frame.
 * Build errors come back in `error` and the page shows them instead of the scene.
 * @param opts.scene Scene name or path to a `.anime.ts` file.
 * @param opts.record Page for the video recorder: fixed 960×540 stage, no title, clock stepped from outside. @default false
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name (e.g. `clinic`) or a path to a `.anime.ts` file. */
    scene: string;
    /** Page for the video recorder: fixed 960×540 stage, no chrome, clock stepped from outside. @default false */
    record?: boolean;
}): Promise<{ html: string; title: string; path: string; error?: string }> {
    const f = ctx.fns.animator.file({ scene: opts.scene });
    const engine = join(f.toons, "engine/index.ts");
    const plugin: import("bun").BunPlugin = {
        name: "animator",
        setup(b) {
            b.onResolve({ filter: /^animator:scene$/ }, () => ({ path: f.path }));
            b.onResolve({ filter: /^animator$/ }, () => ({ path: engine }));
            b.onResolve({ filter: /^animator\// }, a => ({ path: join(f.toons, a.path.slice("animator/".length)) + (a.path.endsWith(".ts") ? "" : ".ts") }));
        },
    };
    let js = "", error: string | undefined;
    try {
        const out = await Bun.build({ entrypoints: [join(f.toons, "runtime/player.ts")], target: "browser", format: "iife", minify: false, plugins: [plugin], root: dirname(f.toons) });
        if (!out.success) error = out.logs.map(l => String(l.message ?? l)).join("\n");
        else js = await out.outputs[0]!.text();
    } catch (e: any) {
        error = String(e?.message ?? e);
        if (e?.errors) error += "\n" + e.errors.map((x: any) => String(x.message ?? x)).join("\n");
    }
    const title = (error ? null : /title:\s*(?:"([^"]+)"|'((?:[^'\\]|\\.)+)'|`([^`]+)`)/.exec(await Bun.file(f.path).text())?.slice(1).find(Boolean)?.replace(/\\'/g, "'")) ?? f.name;
    const esc = (s: string) => Bun.escapeHTML(s);
    const css = opts.record
        ? `html,body{margin:0;overflow:hidden;background:#000}svg#stage{display:block;width:960px;height:540px;background:#e6f0f1}`
        : `html,body{margin:0;height:100%;background:#f4f5fb;font:14px -apple-system,"Segoe UI",sans-serif}
body{display:flex;flex-direction:column;align-items:center;justify-content:center}
svg#stage{width:min(100vw - 24px,(100vh - 40px)*16/9);height:auto;aspect-ratio:16/9;border-radius:10px;box-shadow:0 2px 12px #0002;background:#e6f0f1;cursor:pointer}
#hint{color:#7a7f9c;margin:6px;font-size:12px}`;
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>${css}
svg#stage{font-family:-apple-system,"Segoe UI",sans-serif}
#error{white-space:pre-wrap;color:#b00020;background:#fff0f0;border:1px solid #f3c2c2;border-radius:8px;padding:10px 14px;max-width:900px;font:12px ui-monospace,monospace}</style>
</head><body${opts.record ? " data-record" : ""}>
<pre id="error"${error ? "" : " hidden"}>${error ? esc(error) : ""}</pre>
<svg id="stage" xmlns="http://www.w3.org/2000/svg"></svg>
${opts.record ? "" : `<div id="hint">click the stage to restart</div>`}
${js ? `<script>${js.replace(/<\/script/gi, "<\\/script")}</script>` : ""}
</body></html>`;
    return { html, title, path: f.path, ...(error ? { error } : {}) };
}
