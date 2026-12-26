import { expect, test } from "bun:test";
import file from "./file";
import list from "./list";
import build from "./build";
import plan from "./plan";
import planPrompt from "./planPrompt";
import planPage from "./planPage";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ctx: any = { fns: { workspace: { resolve: ({ path }: { path: string }) => path }, animator: {} } };
ctx.fns.animator.file = (o: any) => file(ctx, null, o);
ctx.fns.animator.plan = (o: any) => plan(ctx, null, o);

test("file resolves a bundled scene and refuses other files", () => {
    expect(file(ctx, null, { scene: "clinic" }).name).toBe("clinic");
    expect(() => file(ctx, null, { scene: "nope" })).toThrow(/no bundled scene/);
    expect(() => file(ctx, null, { scene: "/etc/passwd" })).toThrow(/\.anime\.ts/);
});

test("list shows the clinic scene and its heroes", async () => {
    const l = await list(ctx, null, {});
    expect(l.scenes.map(s => s.name)).toEqual(expect.arrayContaining(["clinic", "football", "commute"]));
    expect(l.heroes.map(h => h.import)).toEqual(expect.arrayContaining(["animator/heroes/doctor", "animator/heroes/kid"]));
});

test("every bundled scene builds", async () => {
    for (const s of ["football", "commute", "checkup"]) expect((await build(ctx, null, { scene: s })).error).toBeUndefined();
});

test("build bundles the clinic scene into one page", async () => {
    const b = await build(ctx, null, { scene: "clinic" });
    expect(b.error).toBeUndefined();
    expect(b.title).toBe("At the doctor's");
    expect(b.html).toContain("<svg id=\"stage\"");
    expect(b.html).not.toContain("animator:scene");
});

test("the example plan passes the check, draws and becomes a prompt", async () => {
    const r = await plan(ctx, null, { scene: "checkup" });
    expect([r.errors, r.warnings, r.seconds]).toEqual([[], [], 19]);
    const p = await planPrompt(ctx, null, { scene: "checkup" });
    expect(p.prompt).toContain('[7.0–10.0 s] close shot of the boy, subject on the left third.');
    expect(p.prompt).toContain('the doctor says off screen: "I have done this… once."');
    expect(p.words).toBeLessThan(1000);
    const one = await planPrompt(ctx, null, { scene: "checkup", shots: ["4"] });
    expect(one.prompt).toContain("LAST FRAME: he looks sad");
    expect(planPrompt(ctx, null, { scene: "checkup", shots: ["9"] })).rejects.toThrow("no shot 9");
    expect(await planPage(ctx, null, { scene: "checkup" })).toContain("Shots · 6 · 19 s");
});

test("the check names missing decisions and flat habits", async () => {
    const dir = await mkdtemp(join(tmpdir(), "plan-")), scene = join(dir, "x.plan.json");
    try {
        const shot = (id: string) => ({ id, size: "medium", on: "<b>A", speaker: "<b>A", line: "Hi", action: "talks", start: "s", end: "s", seconds: 20 });
        await Bun.write(scene, JSON.stringify({ title: "x", shots: [shot("1"), shot("2"), shot("2")] }));
        const r = await plan(ctx, null, { scene });
        expect(r.errors).toEqual(expect.arrayContaining(["missing: pov", "missing: story.change", "shot 1: nothing changes, start and end are the same", "shot 2: the id is used twice"]));
        expect(r.warnings.join("\n")).toMatch(/third medium[\s\S]*no wide[\s\S]*always on the speaker[\s\S]*every shot has a line[\s\S]*no close-up/);
        expect(planPrompt(ctx, null, { scene })).rejects.toThrow("fix the plan first");
        expect(await planPage(ctx, null, { scene })).not.toContain("<b>A");
    } finally { await rm(dir, { recursive: true, force: true }); }
});
