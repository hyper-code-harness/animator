import { expect, test } from "bun:test";
import file from "./file";
import list from "./list";
import build from "./build";

const ctx: any = { fns: { workspace: { resolve: ({ path }: { path: string }) => path }, animator: {} } };
ctx.fns.animator.file = (o: any) => file(ctx, null, o);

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
    for (const s of ["football", "commute"]) expect((await build(ctx, null, { scene: s })).error).toBeUndefined();
});

test("build bundles the clinic scene into one page", async () => {
    const b = await build(ctx, null, { scene: "clinic" });
    expect(b.error).toBeUndefined();
    expect(b.title).toBe("At the doctor's");
    expect(b.html).toContain("<svg id=\"stage\"");
    expect(b.html).not.toContain("animator:scene");
});
