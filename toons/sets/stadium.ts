import { el, text, type Stage } from "animator";
// Football pitch side view (returns { score(text) } for the scoreboard): sky, crowd stand, advertising boards, striped grass, goal on the right (net in "furniture", in front of the keeper).
export default function stadium(st: Stage, { home = "REDS", away = "BLUES" } = {}) {
  const b = st.layer.back, f = st.layer.furniture, F = st.floor;
  el("rect", { x: -3000, y: -3000, width: 7000, height: 7000, fill: "#9fd3f5" }, b);
  // stand with the crowd
  el("rect", { x: -3000, y: 150, width: 7000, height: 200, fill: "#5b6478" }, b);
  for (let row = 0; row < 6; row++)
    for (let x = -20 + (row % 2) * 9; x < 1000; x += 18) {
      const c = ["#e53935", "#1e63c8", "#f2c230", "#fff", "#e53935", "#1e63c8"][(x * 7 + row * 13) % 6 | 0];
      el("circle", { cx: x, cy: 170 + row * 28, r: 7, fill: c }, b);
      el("circle", { cx: x, cy: 160 + row * 28, r: 5, fill: "#e8c3a0" }, b);
    }
  // scoreboard
  el("rect", { x: 380, y: 40, width: 200, height: 70, rx: 8, fill: "#1f2340" }, b);
  const board = text(b, `${home}  —  ${away}`, { x: 480, y: 75, size: 16, fill: "#fff" });
  // advertising boards
  el("rect", { x: -3000, y: 350, width: 7000, height: 30, fill: "#fff" }, b);
  for (let x = 0; x < 960; x += 240) text(b, "HYPER", { x: x + 120, y: 366, size: 16, fill: x % 480 ? "#e53935" : "#1e63c8" });
  // grass with stripes
  el("rect", { x: -3000, y: 380, width: 7000, height: 3000, fill: "#4caf50" }, b);
  for (let x = -3000; x < 4000; x += 120) el("rect", { x, y: 380, width: 60, height: 3000, fill: "#43a047" }, b);
  el("rect", { x: -3000, y: F + 8, width: 7000, height: 3, fill: "#fff", opacity: 0.8 }, b);
  // goal: back post and net in back, front post in "furniture"
  el("path", { d: `M850 ${F - 130}L930 ${F - 115}V${F}`, fill: "none", stroke: "#ddd", "stroke-width": 4 }, b);
  for (let i = 0; i < 9; i++) el("path", { d: `M${850 + i * 10} ${F - 130 + i * 1.9}V${F}`, stroke: "#fff", "stroke-width": 1, opacity: 0.6 }, b);
  for (let j = 0; j < 13; j++) el("path", { d: `M850 ${F - 130 + j * 10}L930 ${F - 115 + j * 9}`, stroke: "#fff", "stroke-width": 1, opacity: 0.6 }, b);
  el("rect", { x: 846, y: F - 134, width: 8, height: 134 + 6, fill: "#fff" }, f);
  el("rect", { x: 846, y: F - 134, width: 84, height: 7, fill: "#fff" }, f);
  // change the scoreboard text
  return { score: (s: string) => { board.textContent = s; } };
}
// The goal mouth, for the camera and for shots: the ball counts as a goal inside it.
export const goal = { x: 850, y: 470 - 128, w: 80, h: 128 };
