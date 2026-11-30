/**
 * Canvas view: the hero catalog of a cartoon project — a tile per hero, each hero alive in its own small stage
 *
 * Use to pick a character to work on. A click on a tile opens the hero's own page (`animator.hero`) with its
 * movements and voice in the same tab. After editing hero files, `canvas.refresh` the tab.
 * @view
 * @param opts.project Absolute path of the cartoon project folder (contains `heroes/`).
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Absolute path of the cartoon project folder (contains `heroes/`). */
    project: string;
}): Promise<string> {
    const d = await ctx.fns.animator.heroScene({ project: opts.project });
    const esc = (s: string) => Bun.escapeHTML(s);
    const tiles = await Promise.all(d.heroes.map(async h => {
        const s = await ctx.fns.animator.heroScene({ project: d.project, focus: h.name, move: "idle" });
        const url = ctx.fns.rpc.url({ fn: "animator.hero", params: { project: d.project, name: h.name } });
        const sw = h.colors.slice(0, 6).map(c => `<span style="display:inline-block;width:10px;height:10px;border-radius:3px;border:1px solid #0002;background:${esc(c.color)}"></span>`).join(" ");
        return `<div style="position:relative;border:1px solid #dde;border-radius:12px;overflow:hidden;background:#eef0f4">
<iframe src="/animator/play?bare&amp;scene=${esc(encodeURIComponent(s.scene))}" title="${esc(h.name)}" loading="lazy" style="display:block;width:100%;aspect-ratio:16/9;border:0;pointer-events:none"></iframe>
<div style="padding:8px 10px;background:#fff;border-top:1px solid #e4e6ef">
<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:15px">${esc(h.name)}</b><span style="color:#7a7f9c;font-size:12px">${esc(h.voice || "без голоса")}</span></div>
<div style="font-size:12px;color:#555;margin:3px 0 5px;line-height:1.3">${esc(h.about.replace(/;.*$/, ""))}</div>
<div style="display:flex;justify-content:space-between;align-items:center"><span>${sw}</span><span style="font-size:11px;color:#7a7f9c">${h.scenes.length} сцен</span></div>
</div>
<a href="${esc(url)}" title="${esc(h.name)}" style="position:absolute;inset:0"></a></div>`;
    }));
    return `<div style="display:flex;flex-direction:column;gap:10px">
<div style="display:flex;justify-content:space-between;align-items:baseline"><h2 style="margin:0">Герои · ${esc(d.title)}</h2><span style="font-size:12px;color:#7a7f9c">${esc(d.project)} · ${d.heroes.length}</span></div>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">${tiles.join("")}</div>
</div>`;
}
