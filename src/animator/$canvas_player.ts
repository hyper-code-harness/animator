// A cartoon as a canvas tab (kind animator.player): the .anime.ts scene playing in a frame, rebuilt on every display.

export const hint = "play an SVG cartoon written as a `.anime.ts` scene — args `{ scene }`: a bundled name (`clinic`) or a path to a `.anime.ts` file; click restarts; `canvas.refresh` after editing; animator.render({ scene }) makes the MP4";

export default {
    view: "animator.page",
    icon: "film-slate",
    live: true,
    prepare(ctx: Context, opts: { agentId: string; args: Record<string, any> }) {
        const f = ctx.fns.animator.file({ scene: String(opts.args.scene ?? "") });
        return { args: { scene: f.bundled ? f.name : f.path }, title: `Cartoon · ${f.name}` };
    },
    render(ctx: Context, opts: { agentId: string; item: types.canvas.Item }) {
        return ctx.fns.animator.page({ scene: String(opts.item.args.scene) });
    },
    describe(_ctx: Context, opts: { item: types.canvas.Item }) {
        return `cartoon ${opts.item.args.scene} playing — edit its .anime.ts (and heroes/sets) then canvas.refresh; animator.render({ scene: "${opts.item.args.scene}" }) makes an MP4`;
    },
} satisfies types.canvas.Kind;
