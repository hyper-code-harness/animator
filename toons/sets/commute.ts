import { el, text, type Stage } from "animator";
// Long road from the office (x≈0) through town and fields to a house (x≈3400); sky turns to sunset by distance; hills scroll slower (parallax). Returns { office, house, length }.
const lerp = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i]! - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, "0")).join("");
};
export default function commute(st: Stage) {
  const b = st.layer.back, f = st.layer.furniture, F = st.floor, L = 3400;
  const sky = el("rect", { x: -3000, y: -3000, width: 10000, height: 7000, fill: "#9fd3f5" }, b);
  const sun = el("circle", { cx: 0, cy: 120, r: 38, fill: "#ffe082" }, b);
  // far hills: parallax group
  const hills = el("g", {}, b);
  for (let x = -400; x < 1900; x += 260) el("ellipse", { cx: x, cy: F - 40, rx: 220, ry: 120 - (x % 3) * 10, fill: "#8fbf86" }, hills);
  for (let x = -270; x < 1900; x += 300) el("ellipse", { cx: x, cy: F - 20, rx: 180, ry: 80, fill: "#79ad70" }, hills);
  // road
  el("rect", { x: -3000, y: F - 6, width: 10000, height: 3000, fill: "#55585f" }, b);
  el("rect", { x: -3000, y: F - 10, width: 10000, height: 6, fill: "#9a9da5" }, b);
  for (let x = -200; x < L + 600; x += 90) el("rect", { x, y: F + 30, width: 46, height: 5, fill: "#f5f5f5" }, b);
  // office tower
  el("rect", { x: -60, y: 90, width: 260, height: F - 100, fill: "#6b7a8f" }, b);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) el("rect", { x: -40 + c * 48, y: 110 + r * 38, width: 32, height: 24, fill: (r * 5 + c) % 4 ? "#bfe3ff" : "#ffe9a8" }, b);
  el("rect", { x: 50, y: F - 75, width: 60, height: 65, fill: "#3d4656" }, b);
  text(b, "OFFICE", { x: 70, y: 75, size: 22, fill: "#3d4656" });
  // town: small houses and lamp posts
  for (const [x, c, h] of [[520, "#e8b04b", 140], [700, "#c97b63", 180], [880, "#8fa6c9", 120], [1060, "#b5a07a", 160]] as [number, string, number][]) {
    el("rect", { x, y: F - 10 - h, width: 140, height: h, fill: c }, b);
    for (let r = 0; r < h / 50 - 1; r++) for (let k = 0; k < 3; k++) el("rect", { x: x + 18 + k * 40, y: F - h + 10 + r * 50, width: 24, height: 24, fill: "#fdf3c4" }, b);
  }
  for (let x = 400; x < 2900; x += 320) {
    el("rect", { x, y: F - 170, width: 6, height: 160, fill: "#3d4656" }, b);
    el("path", { d: `M${x + 3} ${F - 170}Q${x + 3} ${F - 186} ${x + 26} ${F - 182}`, stroke: "#3d4656", "stroke-width": 5, fill: "none" }, b);
    el("ellipse", { cx: x + 28, cy: F - 178, rx: 9, ry: 5, fill: "#fff3b0" }, b);
  }
  // fields: trees
  for (let x = 1350; x < 3000; x += 170) {
    el("rect", { x: x - 6, y: F - 70, width: 12, height: 60, fill: "#7a5236" }, b);
    el("circle", { cx: x, cy: F - 92, r: 34 + (x % 3) * 5, fill: x % 2 ? "#3f8f47" : "#4caf50" }, b);
  }
  // home: house with garden fence (fence in front)
  const H = L;
  el("rect", { x: H - 10, y: F - 170, width: 230, height: 160, fill: "#f4e3c3" }, b);
  el("path", { d: `M${H - 30} ${F - 168}L${H + 105} ${F - 260}L${H + 240} ${F - 168}Z`, fill: "#b4432f" }, b);
  el("rect", { x: H + 30, y: F - 100, width: 50, height: 90, rx: 3, fill: "#6d4c41" }, b);        // door
  el("circle", { cx: H + 72, cy: F - 55, r: 3, fill: "#ffd54f" }, b);
  for (const wx of [H + 110, H + 165]) el("rect", { x: wx, y: F - 130, width: 40, height: 40, fill: "#ffe9a8", stroke: "#fff", "stroke-width": 4 }, b);
  el("rect", { x: H + 260, y: F - 110, width: 10, height: 100, fill: "#7a5236" }, b);
  el("circle", { cx: H + 265, cy: F - 140, r: 45, fill: "#4caf50" }, b);
  for (let x = H + 120; x < H + 330; x += 16) el("rect", { x, y: F - 40, width: 9, height: 32, rx: 3, fill: "#fff" }, f);
  el("rect", { x: H + 116, y: F - 30, width: 216, height: 5, fill: "#fff" }, f);
  // sunset by camera position; hills parallax; sun sinks
  st.onFrame(() => {
    const t = st.cam.x / (L - 400);
    sky.setAttribute("fill", lerp("#9fd3f5", "#f7a66b", t));
    sun.setAttribute("cx", String(st.cam.x + 760));
    sun.setAttribute("cy", String(110 + Math.max(0, Math.min(1, t)) * 230));
    sun.setAttribute("fill", lerp("#ffe082", "#ff7043", t));
    hills.setAttribute("transform", `translate(${st.cam.x * 0.7} 0)`);
  });
  return { office: { x: 80 }, house: { x: H, door: H + 55 }, length: L };
}
