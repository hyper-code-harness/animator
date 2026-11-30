import { el, rnd, type Stage } from "animator";
// Russian fairy-tale road: a log izba with a window sill (x≈80–300, sill at x≈240, y≈floor−150), then a long birch-and-fir forest path to x≈3000. Wide set — follow the hero with st.follow.
export default function forest(st: Stage) {
  const b = st.layer.back, f = st.layer.furniture, F = st.floor;
  el("rect", { x: -3000, y: -3000, width: 9000, height: 7000, fill: "#cfe8f7" }, b);
  el("circle", { cx: 760, cy: 80, r: 38, fill: "#fff6c2" }, b);
  for (let i = 0; i < 8; i++) { const x = rnd(-100, 3000), y = rnd(40, 140); el("ellipse", { cx: x, cy: y, rx: 50, ry: 16, fill: "#fff", opacity: 0.85 }, b); el("ellipse", { cx: x + 30, cy: y - 10, rx: 30, ry: 14, fill: "#fff", opacity: 0.85 }, b); }
  // far hills
  el("path", { d: `M-400 ${F - 80}Q200 ${F - 200} 800 ${F - 90}T2000 ${F - 100}T3400 ${F - 90}V${F}H-400Z`, fill: "#a9d18e" }, b);
  // grass and path
  el("rect", { x: -3000, y: F - 80, width: 9000, height: 3000, fill: "#7dbb5a" }, b);
  el("rect", { x: -3000, y: F - 24, width: 9000, height: 40, fill: "#d8b77c" }, b);
  for (let i = 0; i < 160; i++) el("path", { d: `M${rnd(-100, 3100)} ${rnd(F - 70, F - 30)}l3 -8l3 8`, stroke: "#5c9a3e", "stroke-width": 1.5, fill: "none" }, b);
  // forest: firs and birches behind the path, from x 450 on
  for (let x = 450; x < 3100; x += rnd(55, 95)) {
    const h = rnd(150, 260), y = F - 70 - rnd(0, 20);
    if (rnd(0, 1) < 0.6) {
      el("rect", { x: x - 5, y: y - 20, width: 10, height: 24, fill: "#6b4a2d" }, b);
      for (let k = 0; k < 3; k++) { const w = 46 - k * 11, top = y - 20 - (k + 1) * h / 3.4; el("path", { d: `M${x} ${top - 20}L${x + w} ${top + h / 3}H${x - w}Z`, fill: k % 2 ? "#2f6b3a" : "#2a5f34" }, b); }
    } else {
      el("rect", { x: x - 5, y: y - h, width: 10, height: h, fill: "#f4f1ea" }, b);
      for (let k = 0; k < 6; k++) el("rect", { x: x - 5, y: y - h + rnd(10, h - 10), width: rnd(4, 9), height: 3, fill: "#333" }, b);
      el("ellipse", { cx: x, cy: y - h, rx: 36, ry: 44, fill: "#8cc95f" }, b);
    }
  }
  // izba
  const x0 = 60;
  for (let y = F - 220; y < F - 60; y += 20) el("rect", { x: x0, y, width: 240, height: 20, rx: 10, fill: y % 40 ? "#a86f3c" : "#9a6233", stroke: "#7a4e28", "stroke-width": 1 }, b);
  el("path", { d: `M${x0 - 25} ${F - 220}L${x0 + 120} ${F - 320}L${x0 + 265} ${F - 220}Z`, fill: "#b5432f", stroke: "#8a2f20", "stroke-width": 3 }, b);
  el("circle", { cx: x0 + 120, cy: F - 260, r: 18, fill: "#f4d58d", stroke: "#8a2f20", "stroke-width": 3 }, b);
  el("rect", { x: x0 + 20, y: F - 160, width: 52, height: 100, fill: "#6b4226", stroke: "#4a2d18", "stroke-width": 3 }, b);
  // window with carved frame and the sill where the bun cools
  el("rect", { x: x0 + 150, y: F - 200, width: 64, height: 50, fill: "#9fd3f0", stroke: "#fff", "stroke-width": 5 }, b);
  el("path", { d: `M${x0 + 182} ${F - 200}V${F - 150}M${x0 + 150} ${F - 175}H${x0 + 214}`, stroke: "#fff", "stroke-width": 3 }, b);
  el("path", { d: `M${x0 + 142} ${F - 200}L${x0 + 182} ${F - 222}L${x0 + 222} ${F - 200}Z`, fill: "#fff" }, b);
  el("rect", { x: x0 + 140, y: F - 150, width: 84, height: 9, rx: 3, fill: "#fff" }, f);
  // fence
  for (let x = 330; x < 460; x += 16) el("rect", { x, y: F - 110, width: 10, height: 52, rx: 3, fill: "#b48a55" }, b);
  el("rect", { x: 326, y: F - 92, width: 140, height: 6, fill: "#9c7444" }, b);
}
