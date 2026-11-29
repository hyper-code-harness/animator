import { el, rnd, text, wait, type Rect, type Stage } from "animator";
// Monitor on the desk with a patient card: fields typed letter by letter, then a "saved" stamp.
const FIELDS: [string, string][] = [['name', 'Patient'], ['age', 'Age'], ['complaint', 'Complaints'], ['vitals', 'Exam'], ['diagnosis', 'Diagnosis']];
export default class MedCard {
  box: Rect; screen: SVGElement; sx: number; sy: number; sw: number; sh: number;
  title: SVGElement; vals: Record<string, SVGElement>; caret: SVGElement; stamp: SVGElement;
  constructor(st: Stage) {
    const f = st.layer.furniture;
    this.box = { x: 588, y: 278, w: 150, h: 112 };
    const { x, y, w, h } = this.box;
    el('rect', { x: x + w / 2 - 6, y: y + h, width: 12, height: 10, fill: '#33384d' }, f);
    el('rect', { x: x + w / 2 - 24, y: y + h + 8, width: 48, height: 5, rx: 2, fill: '#33384d' }, f);
    el('rect', { x, y, width: w, height: h, rx: 5, fill: '#33384d' }, f);
    this.screen = el('g', {}, f);
    this.sx = x + 5; this.sy = y + 5; this.sw = w - 10; this.sh = h - 10;
    el('rect', { x: this.sx, y: this.sy, width: this.sw, height: this.sh, rx: 2, fill: '#fbfcff' }, this.screen);
    el('rect', { x: this.sx, y: this.sy, width: this.sw, height: 14, fill: '#3d7be0' }, this.screen);
    this.title = text(this.screen, 'Medical record', { x: this.sx + 5, y: this.sy + 7.5, size: 7.5, fill: '#fff', anchor: 'start' });
    this.vals = {};
    FIELDS.forEach(([key, label], i) => {
      const ry = this.sy + 22 + i * 16.5;
      text(this.screen, label, { x: this.sx + 5, y: ry, size: 5.5, weight: '600', fill: '#7a819c', anchor: 'start' });
      el('rect', { x: this.sx + 4, y: ry + 3.5, width: this.sw - 8, height: 9, rx: 1.5, fill: '#fff', stroke: '#dde2ee', 'stroke-width': 0.6 }, this.screen);
      this.vals[key] = text(this.screen, '', { x: this.sx + 6.5, y: ry + 8.2, size: 6, weight: '500', fill: '#1f2340', anchor: 'start' });
    });
    this.caret = el('rect', { width: 0.7, height: 6.5, fill: '#3d7be0', visibility: 'hidden' }, this.screen);
    this.stamp = el('g', { visibility: 'hidden' }, this.screen);
    el('rect', { x: this.sx + this.sw - 47, y: this.sy + 3, width: 43, height: 8, rx: 4, fill: '#3fb37f' }, this.stamp);
    text(this.stamp, 'Saved ✓', { x: this.sx + this.sw - 25.5, y: this.sy + 7.3, size: 5, fill: '#fff' });
  }
  bounds() { return this.box; }
  keyboard() { return { x: 767, y: 398 }; }
  open(no: string) { this.title.textContent = `Record #${no}`; for (const k in this.vals) this.vals[k].textContent = ''; this.stamp.setAttribute('visibility', 'hidden'); }
  // types a field value letter by letter, with a caret
  async type(key: string, str: string, ms = 55) {
    const t = this.vals[key];
    this.caret.setAttribute('visibility', 'visible');
    for (const ch of str) {
      t.textContent += ch;
      const b = (t as SVGGraphicsElement).getBBox();
      this.caret.setAttribute('x', String(b.x + b.width + 0.5)); this.caret.setAttribute('y', String(+t.getAttribute('y')! - 3.3));
      await wait(ch === ' ' ? ms * 1.6 : ms + rnd(-15, 25));
    }
    await wait(250);
    this.caret.setAttribute('visibility', 'hidden');
  }
  async save() { this.stamp.setAttribute('visibility', 'visible'); await wait(900); }
}

