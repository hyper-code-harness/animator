import { el, text, type Stage } from "animator";
// Therapist office: door, clock, poster, room sign, waiting bench, plant, desk with keyboard and mug.
// The desk sits on the "furniture" layer, so a hero on the "behind" layer stands behind it.
export default function clinic(st: Stage) {
  const b = st.layer.back, f = st.layer.furniture, F = st.floor;
  el('rect', { x: -3000, y: -3000, width: 7000, height: 7000, fill: '#e6f0f1' }, b);
  el('rect', { x: -3000, y: F - 60, width: 7000, height: 60, fill: '#d6e5e7' }, b);              // панель внизу стены
  el('rect', { x: -3000, y: F, width: 7000, height: 3000, fill: '#c9d3d8' }, b);
  for (let x = -40; x < 1000; x += 64) el('path', { d: `M${x} ${F}L${x - 30} ${F + 70}`, stroke: '#b9c4ca', 'stroke-width': 2 }, b);
  el('rect', { x: -3000, y: F - 2, width: 7000, height: 4, fill: '#a9b6bd' }, b);
  // дверь
  el('rect', { x: 20, y: 290, width: 90, height: 180, rx: 4, fill: '#9cc3c8' }, b);
  el('rect', { x: 28, y: 298, width: 74, height: 172, fill: '#b8d8dc' }, b);
  el('circle', { cx: 92, cy: 390, r: 5, fill: '#5d7f85' }, b);
  text(b, 'ВХОД', { x: 65, y: 278, size: 13, fill: '#5d7f85' });
  // часы и плакат
  el('circle', { cx: 210, cy: 150, r: 26, fill: '#fff', stroke: '#5d7f85', 'stroke-width': 4 }, b);
  el('path', { d: 'M210 150V132M210 150L222 158', stroke: '#33404a', 'stroke-width': 3, 'stroke-linecap': 'round' }, b);
  el('rect', { x: 300, y: 120, width: 120, height: 150, rx: 4, fill: '#fff', stroke: '#cfd6e3' }, b);
  el('path', { d: 'M360 150V210M330 180H390', stroke: '#e05555', 'stroke-width': 16 }, b);
  text(b, 'Здоровье — это просто', { x: 360, y: 240, size: 11, fill: '#33404a', maxChars: 14 });
  // табличка кабинета
  el('rect', { x: 620, y: 110, width: 220, height: 46, rx: 8, fill: '#3d7be0' }, b);
  text(b, 'Терапевт · кабинет 12', { x: 730, y: 133, size: 17, fill: '#fff' });
  // скамейка ожидания
  el('rect', { x: 140, y: 420, width: 180, height: 12, rx: 4, fill: '#5d7f85' }, b);
  el('rect', { x: 150, y: 432, width: 8, height: 38, fill: '#46646a' }, b);
  el('rect', { x: 302, y: 432, width: 8, height: 38, fill: '#46646a' }, b);
  el('rect', { x: 140, y: 380, width: 180, height: 10, rx: 4, fill: '#5d7f85' }, b);
  // растение у врача
  el('path', { d: 'M888 470L884 420H924L920 470Z', fill: '#c47a4a' }, b);
  for (const [cx, cy, r] of [[904, 395, 28], [888, 380, 16], [920, 378, 15]]) el('circle', { cx, cy, r, fill: '#4caf50' }, b);
  // стол врача (передний план: закрывает ноги доктора)
  el('rect', { x: 555, y: 404, width: 310, height: 14, rx: 3, fill: '#8a6a4a' }, f);
  el('rect', { x: 565, y: 418, width: 290, height: 52, fill: '#a07c58' }, f);
  el('rect', { x: 575, y: 428, width: 120, height: 32, rx: 3, fill: '#b08a64' }, f);
  el('circle', { cx: 635, cy: 444, r: 3, fill: '#6e5238' }, f);
  // клавиатура и кружка
  el('rect', { x: 735, y: 397, width: 64, height: 8, rx: 2, fill: '#4a4f66' }, f);
  el('rect', { x: 815, y: 386, width: 16, height: 18, rx: 3, fill: '#fff', stroke: '#cfd6e3' }, f);
  el('path', { d: 'M831 390Q838 395 831 400', fill: 'none', stroke: '#cfd6e3', 'stroke-width': 2 }, f);
}

