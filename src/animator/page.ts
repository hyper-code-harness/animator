/**
 * Canvas view of one cartoon: the scene playing in a frame, rebuilt from its `.anime.ts` files on every display
 *
 * Use to show a scene to the person (canvas kind `animator.player` opens it). Click on the stage restarts it;
 * build and runtime errors appear on the page. After editing a scene, hero or set, `canvas.refresh` the tab.
 * @view
 * @param opts.scene Scene name or path to a `.anime.ts` file.
 */
export default function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name (e.g. `clinic`) or a path to a `.anime.ts` file. */
    scene: string;
}): string {
    const f = ctx.fns.animator.file({ scene: opts.scene });
    const scene = f.bundled ? f.name : f.path;
    return ctx.fns.rpc.frame({ src: `/animator/play?scene=${encodeURIComponent(scene)}`, title: `Cartoon ${f.name}`, allow: "fullscreen" });
}
