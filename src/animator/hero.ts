import { readFileSync } from "node:fs";

/**
 * Canvas view: one hero of a cartoon project — its movements on a stage (switchable), its voice lines from the scenes, look and source
 *
 * Use to work on one character. The movement buttons switch the stage between idle, moods, walk, wave, talk, jump,
 * reach and turn without a history step; each spoken line of the hero plays from its cached clip (lines not voiced
 * yet are marked). Opened from the hero catalog (`animator.heroes`). After editing the hero file, `canvas.refresh`.
 * @view
 * @param opts.project Absolute path of the cartoon project folder (contains `heroes/`).
 * @param opts.name Hero name — the file `heroes/<name>.ts`.
 * @param opts.move Movement shown on the stage. @default "moods"
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** Absolute path of the cartoon project folder (contains `heroes/`). */
    project: string;
    /** Hero name — the file `heroes/<name>.ts`. */
    name: string;
    /** Movement shown on the stage: idle, moods, walk, wave, talk, jump, reach, turn. @default "moods" */
    move?: string;
}): Promise<string> {
    const esc = (s: string) => Bun.escapeHTML(s);
    const all = await ctx.fns.animator.heroScene({ project: opts.project });
    const back = ctx.fns.rpc.url({ fn: "animator.heroes", params: { project: all.project } });
    const h = all.heroes.find(x => x.name === opts.name);
    if (!h) return `<p><a href="${esc(back)}">← все герои</a></p><p style="color:#b00020">Нет героя «${esc(opts.name)}» в ${esc(all.project)}/heroes</p>`;
    const move = (all.moves as string[]).includes(opts.move ?? "") ? opts.move as typeof all.moves[number] : "moods";
    const d = await ctx.fns.animator.heroScene({ project: all.project, focus: h.name, move });
    const { lines } = await ctx.fns.animator.heroLines({ project: all.project, name: h.name });
    const i = all.heroes.indexOf(h);
    const link = (params: Record<string, string>) => ctx.fns.rpc.url({ fn: "animator.hero", params: { project: all.project, ...params } });
    const nav = (x: typeof h | undefined, label: string) => x ? `<a href="${esc(link({ name: x.name }))}" data-canvas-open="replace">${label}</a>` : "";
    const LABEL: Record<string, string> = { idle: "покой", moods: "эмоции", walk: "ходьба", wave: "машет", talk: "говорит", jump: "прыжок", reach: "рука", turn: "поворот" };
    const moves = all.moves.map(m => m === move
        ? `<span style="padding:4px 10px;border-radius:14px;background:#3d4a8a;color:#fff;font-size:12px">${esc(LABEL[m] ?? m)}</span>`
        : `<a href="${esc(link({ name: h.name, move: m }))}" data-canvas-open="replace" style="padding:4px 10px;border-radius:14px;background:#e8eaf3;color:#334;font-size:12px;text-decoration:none">${esc(LABEL[m] ?? m)}</a>`).join(" ");
    const frame = ctx.fns.rpc.frame({ src: `/animator/play?scene=${encodeURIComponent(d.scene)}`, title: `${h.name} ${move}`, allow: "fullscreen" });
    const voiceRows = lines.length ? lines.map(l => `<div style="border:1px solid #e4e6ef;border-radius:8px;padding:6px 8px;background:#fff">
<div style="font-size:13px">«${esc(l.text)}» <span style="color:#7a7f9c;font-size:11px">${esc(l.scene)}${l.seconds ? ` · ${l.seconds.toFixed(1)} с` : ""}</span></div>
${l.cached ? `<audio controls preload="none" src="/animator/sound?id=${esc(l.id)}" style="width:100%;height:30px;margin-top:4px"></audio>` : `<div style="color:#b26a00;font-size:12px">ещё не озвучено</div>`}
${l.style ? `<div style="color:#7a7f9c;font-size:11px;margin-top:2px">${esc(l.style.replace(/^[^.]*\.\s*/, ""))}</div>` : ""}</div>`).join("")
        : `<div style="color:#7a7f9c;font-size:13px">${h.voice ? "В сценах реплик нет." : "Голос не задан."}</div>`;
    const colors = h.colors.map(c => `<span title="${esc(c.key)}" style="display:inline-flex;align-items:center;gap:4px;font-size:11px;margin-right:8px"><span style="width:14px;height:14px;border-radius:4px;border:1px solid #0002;background:${esc(c.color)}"></span>${esc(c.key)}</span>`).join("");
    const fileUrl = `/files/absolute${h.path.split("/").map(encodeURIComponent).join("/")}`;
    return `<div style="display:flex;flex-direction:column;gap:12px">
<div style="display:flex;gap:14px;align-items:baseline;font-size:13px"><a href="${esc(back)}">← все герои</a><span style="flex:1"></span>${nav(all.heroes[i - 1], `← ${esc(all.heroes[i - 1]?.name ?? "")}`)}${nav(all.heroes[i + 1], `${esc(all.heroes[i + 1]?.name ?? "")} →`)}</div>
<div><h2 style="margin:0">${esc(h.name)}</h2><div style="color:#444;margin-top:2px">${esc(h.about)}</div></div>
<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">
  <div style="flex:3 1 440px;display:flex;flex-direction:column;gap:8px">
    <div style="display:flex;gap:6px;flex-wrap:wrap">${moves}</div>
    <div style="height:min(55vh,480px)">${frame}</div>
    <div>${colors}</div>
  </div>
  <div style="flex:2 1 260px;display:flex;flex-direction:column;gap:8px">
    <div><b>Голос:</b> ${esc(h.voice || "нет")} · <b>сцены:</b> ${h.scenes.length ? esc(h.scenes.join(", ")) : "нет"}</div>
    <div><b>Реплики</b> (${lines.length})</div>
    ${voiceRows}
  </div>
</div>
<details><summary style="cursor:pointer;font-size:13px">Код героя · <a href="${esc(fileUrl)}">heroes/${esc(h.name)}.ts</a></summary>
<pre style="background:#f6f7fb;border:1px solid #dde;border-radius:8px;padding:10px;font-size:12px;white-space:pre-wrap">${esc(readFileSync(h.path, "utf8"))}</pre></details>
</div>`;
}
