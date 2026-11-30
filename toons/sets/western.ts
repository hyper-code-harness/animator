import { el, rnd, text, type Stage } from "animator";
// Dusty western main street at high noon: hot sky, sun, mesas, saloon (left, doors at x≈140), sheriff's office (right), water tower, a well. Pair with props/tumbleweed.
export default function western(st: Stage) {
  const b = st.layer.back, f = st.layer.furniture, F = st.floor;
  el("rect", { x: -3000, y: -3000, width: 7000, height: 7000, fill: "#f6c98a" }, b);
  el("rect", { x: -3000, y: -3000, width: 7000, height: 3200, fill: "#f3b56b" }, b);
  el("circle", { cx: 480, cy: 70, r: 42, fill: "#fff1b8" }, b);
  // mesas
  el("path", { d: `M-200 ${F - 60}L-60 ${F - 200}H180L260 ${F - 60}Z`, fill: "#c97b4a" }, b);
  el("path", { d: `M560 ${F - 60}L640 ${F - 170}H900L1000 ${F - 60}Z`, fill: "#bb6d40" }, b);
  // ground
  el("rect", { x: -3000, y: F - 60, width: 7000, height: 3000, fill: "#d9a566" }, b);
  for (let i = 0; i < 70; i++) el("ellipse", { cx: rnd(-100, 1060), cy: rnd(F - 40, F + 60), rx: rnd(6, 22), ry: 2, fill: "#c48f52", opacity: 0.7 }, b);
  // saloon
  el("rect", { x: -40, y: F - 250, width: 260, height: 190, fill: "#9c6a3f" }, b);
  el("rect", { x: -40, y: F - 290, width: 260, height: 50, fill: "#86592f" }, b);
  text(b, "SALOON", { x: 90, y: F - 265, size: 24, fill: "#ffe6b0" });
  for (let y = F - 230; y < F - 60; y += 14) el("rect", { x: -40, y, width: 260, height: 2, fill: "#000", opacity: 0.12 }, b);
  el("rect", { x: 20, y: F - 210, width: 50, height: 40, fill: "#ffd98a" }, b);
  el("rect", { x: 160, y: F - 210, width: 50, height: 40, fill: "#ffd98a" }, b);
  el("rect", { x: 100, y: F - 150, width: 70, height: 90, fill: "#4a2f1a" }, b);
  el("path", { d: `M102 ${F - 135}H134V${F - 85}H102ZM136 ${F - 135}H168V${F - 85}H136Z`, fill: "#b07a45" }, b);
  // sheriff's office
  el("rect", { x: 740, y: F - 220, width: 240, height: 160, fill: "#b78b5a" }, b);
  el("rect", { x: 730, y: F - 240, width: 260, height: 26, fill: "#8c6236" }, b);
  text(b, "SHERIFF", { x: 860, y: F - 227, size: 18, fill: "#fff3d6" });
  el("rect", { x: 830, y: F - 160, width: 60, height: 100, fill: "#5a3a20" }, b);
  for (const x of [760, 910]) { el("rect", { x, y: F - 190, width: 46, height: 40, fill: "#3b2a1a" }, b); for (let k = 1; k < 4; k++) el("rect", { x: x + k * 11.5, y: F - 190, width: 2, height: 40, fill: "#999" }, b); }
  // water tower
  el("path", { d: `M380 ${F - 60}L400 ${F - 200}M460 ${F - 60}L440 ${F - 200}M392 ${F - 130}H448`, stroke: "#6b4a2d", "stroke-width": 5 }, b);
  el("rect", { x: 380, y: F - 250, width: 80, height: 55, rx: 6, fill: "#8a5d36" }, b);
  el("path", { d: `M372 ${F - 250}L420 ${F - 285}L468 ${F - 250}Z`, fill: "#6b4a2d" }, b);
  // hitching post in front
  el("path", { d: `M600 ${F}V${F - 50}M680 ${F}V${F - 50}M594 ${F - 46}H686`, stroke: "#6b4a2d", "stroke-width": 6, "stroke-linecap": "round" }, f);
}
