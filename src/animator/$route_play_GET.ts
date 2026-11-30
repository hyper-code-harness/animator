/**
 * Serves the playable page of one `.anime.ts` scene, rebuilt from the files on every request:
 * `/animator/play?scene=clinic` or `?scene=docs/onboarding.anime.ts`. Build errors are shown on the page.
 * @param opts.req Incoming HTTP request.
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Incoming HTTP request with `?scene=`. */ req: Request }) {
    const scene = new URL(opts.req.url).searchParams.get("scene") ?? "";
    try {
        const b = await ctx.fns.animator.build({ scene, bare: new URL(opts.req.url).searchParams.has("bare") });
        return new Response(b.html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-frame-options": "SAMEORIGIN" } });
    } catch (e: any) {
        return new Response(String(e?.message ?? e), { status: 400 });
    }
}
