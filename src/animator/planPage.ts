/** Canvas view: the plan of a scene — what it is about, the shot list on a time line, and what the check found.
 *
 * Show it to the person and agree on it before writing the scene's code.
 * @view
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Bundled scene name, a `.anime.ts` path or a `.plan.json` path. */
    scene: string;
}): Promise<string> {
    const { plan: p, seconds, errors, warnings } = await ctx.fns.animator.plan({ scene: opts.scene });
    const e = (v: unknown) => Bun.escapeHTML(String(v ?? ""));
    const tone: Record<string, string> = { wide: "#9db8c9", full: "#8fc1b0", medium: "#d9bf77", close: "#d98f77", detail: "#b58bc2" };
    const color = (s: string) => tone[s] ?? "#bbb";
    const row = (k: string, v: unknown) => `<tr><th style="text-align:left;vertical-align:top;padding:4px 14px 4px 0;white-space:nowrap;font-weight:600">${k}</th><td style="padding:4px 0">${e(v)}</td></tr>`;
    const notes = [...errors.map(x => ["#b3261e", x]), ...warnings.map(x => ["#8a6100", x])];
    return `<div style="max-width:960px;margin:0 auto;padding:16px;line-height:1.45">
<h2 style="margin:0 0 4px">${e(p.title)}</h2><p style="margin:0 0 14px">${e(p.about)}</p>
${notes.length ? `<ul style="margin:0 0 14px;padding-left:18px">${notes.map(([c, x]) => `<li style="color:${c}">${e(x)}</li>`).join("")}</ul>` : ""}
<table style="border-collapse:collapse;margin-bottom:18px">${row("Situation", p.story?.situation)}${row("Conflict", p.story?.conflict)}${row("Change", p.story?.change)}${row("Ending", p.story?.ending)}${row("Point of view", p.pov)}${row("Viewer learns", p.reveal)}${row("Viewer feels", p.viewer?.feels)}${row("Last frame", p.finalFrame)}</table>
<h3 style="margin:0 0 8px">Shots · ${p.shots.length} · ${Number(seconds.toFixed(1))} s</h3>
<div style="display:flex;gap:2px;height:26px;margin-bottom:12px">${p.shots.map(x => `<div title="${e(`${x.id}: ${x.size}, ${x.on}`)}" style="flex:${Math.max(0.1, Number(x.seconds) || 0.1)};background:${color(x.size)};color:#222;font-size:11px;padding:5px;overflow:hidden">${e(x.id)}</div>`).join("")}</div>
<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%">
${p.shots.map(x => `<tr style="border-top:1px solid #8883"><td style="padding:8px 10px 8px 0;vertical-align:top;white-space:nowrap"><b>${e(x.id)}</b><br>${e(x.seconds)} s</td>
<td style="padding:8px 10px;vertical-align:top;white-space:nowrap"><span style="background:${color(x.size)};color:#222;border-radius:4px;padding:1px 6px">${e(x.size)}</span><br>${e(x.on)}</td>
<td style="padding:8px 0;vertical-align:top">${e(x.action)}${x.line ? `<br><i>${e(x.speaker)}: ${e(x.line)}</i>` : ""}${x.camera ? `<br>Camera: ${e(x.camera)}` : ""}${x.sound ? `<br>Sound: ${e(x.sound)}` : ""}${x.why ? `<br><span style="opacity:.7">${e(x.why)}</span>` : ""}</td></tr>`).join("")}
</table></div></div>`;
}
