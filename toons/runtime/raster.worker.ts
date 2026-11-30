// Rasterizer worker: one SVG frame in, RGBA pixels out (resvg, no browser).
import { Resvg } from "@resvg/resvg-js";

declare const self: Worker;
// RGBA → planar yuv420p (BT.601 limited range): 2.7× fewer bytes down the ffmpeg pipe than raw RGBA.
function toI420(rgba: Uint8Array, w: number, h: number): Uint8Array {
    const ys = w * h, cw = w >> 1, ch = h >> 1, out = new Uint8Array(ys + 2 * cw * ch);
    for (let i = 0, p = 0; i < ys; i++, p += 4)
        out[i] = (16 + ((66 * rgba[p]! + 129 * rgba[p + 1]! + 25 * rgba[p + 2]! + 128) >> 8));
    let u = ys, v = ys + cw * ch;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const a = ((2 * y) * w + 2 * x) * 4, b = a + 4, c = a + w * 4, d = c + 4;
        const r = (rgba[a]! + rgba[b]! + rgba[c]! + rgba[d]!) >> 2, g = (rgba[a + 1]! + rgba[b + 1]! + rgba[c + 1]! + rgba[d + 1]!) >> 2, bl = (rgba[a + 2]! + rgba[b + 2]! + rgba[c + 2]! + rgba[d + 2]!) >> 2;
        out[u++] = 128 + ((-38 * r - 74 * g + 112 * bl + 128) >> 8);
        out[v++] = 128 + ((112 * r - 94 * g - 18 * bl + 128) >> 8);
    }
    return out;
}
let fonts: string[] = [], width = 1920, family = "Helvetica";
// resvg 2.6 panics (geom.rs unwrap on None) on a shape with `opacity` whose box lies wholly outside the viewBox:
// the opacity layer gets an empty size. On a leaf shape, fill-/stroke-opacity draw the same without a layer.
const leafOpacity = (svg: string) => svg.replace(/<(rect|circle|ellipse|path|line|polygon|polyline|text)\b([^>]*?)\sopacity="([^"]*)"([^>]*)>/g,
    (all, tag, a, o, b) => /fill-opacity|stroke-opacity/.test(a + b) ? all : `<${tag}${a} fill-opacity="${o}" stroke-opacity="${o}"${b}>`);
self.onmessage = (e: MessageEvent) => {
    const m = e.data;
    if (m.init) { fonts = m.fonts; width = m.width; family = m.family; return; }
    try {
        const img = new Resvg(leafOpacity(m.svg), { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false, fontFiles: fonts, defaultFontFamily: family, sansSerifFamily: family } }).render();
        const px = toI420(img.pixels, img.width, img.height);
        self.postMessage({ n: m.n, px, w: img.width, h: img.height }, [px.buffer]);
    } catch (err: any) {
        self.postMessage({ n: m.n, error: String(err?.message ?? err) });
    }
};
