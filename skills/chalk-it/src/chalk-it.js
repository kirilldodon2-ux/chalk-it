// Chalk It: turns text, icons and pictures into chalk. chalkIt() picks the right tool for what it is given.
// Text and icons become SVG strokes, pictures become a canvas. Same seed, same drawing. No dependencies, no font files.
//
// Finishes, the same three for everything:
//   'line'   the outline only
//   'shade'  outline and tone, as if rubbed in with the side of the stick
//   'cut'    a solid piece with a contour drawn around it, like something cut out and stuck on
import { glyphFor, glyphWidth, missingGlyphs } from './glyphs.js';
import { chalkPixels, textCanvas } from './picture.js';
const NS = 'http://www.w3.org/2000/svg';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches; // asked when drawing: a server that loads this file has no matchMedia
const prefix = `chalk-it-${Math.random().toString(36).slice(2, 8)}`; // two copies of the module on one page
let defs = null;

// The tooth of the board belongs to the screen, not to the drawing: a small icon and a big word get the same grain.
// `zoom` is screen pixels per drawing unit. Returns the filter to use at that zoom.
function tooth(host, boxWidth) {
  const zoom = Math.min(4, Math.max(.5, Math.round((host.clientWidth || boxWidth * 2) / boxWidth * 4) / 4)), id = `${prefix}-${zoom * 100}`;
  if (!defs) {
    defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('class', 'chalk-it-defs');
  }
  if (!defs.isConnected) document.body.appendChild(defs);
  if (!defs.querySelector(`#${id}`)) defs.insertAdjacentHTML('beforeend', `<filter id="${id}" filterUnits="userSpaceOnUse" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${.25 * zoom}" numOctaves="2" seed="4" result="wob"/>
    <feDisplacementMap in="SourceGraphic" in2="wob" scale="${(3.6 * Math.min(1.5, Math.sqrt(2 / zoom))).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="${.6 * zoom}" numOctaves="2" seed="11" result="tooth"/>
    <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.05" result="m"/>
    <feComposite in="d" in2="m" operator="in"/></filter>`);
  return `url(#${id})`;
}

const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
function catmull(p, n = 10) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
// a hand never draws the same line twice: drift sideways a little along the stroke
function wobble(pts, amp, r, pace = 1) {
  const ph = r() * 9, f = 0.6 + r() * 0.5;
  return pts.map((q, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    const o = (Math.sin(i * pace * 0.21 * f + ph) * 0.6 + Math.sin(i * pace * 0.53 + ph * 2) * 0.4) * amp;
    return [q[0] + nx * o, q[1] + ny * o];
  });
}
const d = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');

// Paint goes inline: a page rule such as `svg path { fill: currentColor }` beats SVG attributes.
const paintOn = (el, styles) => { for (const [key, value] of Object.entries(styles)) el.style.setProperty(key, value); };

function stroke(g, pts, color, w, r, delay, dur, pace) {
  const dense = wobble(catmull(pts, pts.length > 6 ? 5 : 12), Math.min(w * 0.22, 1.1), r, pace);
  // two passes: the body, then a thinner, lighter drag that leaves the grain uneven
  [[w, 0.92, 0], [w * 0.55, 0.55, w * 0.18]].forEach(([sw, op, off], k) => {
    const p = document.createElementNS(NS, 'path');
    const shifted = off ? dense.map(([x, y]) => [x + (r() - 0.5) * off, y + off * 0.6]) : dense;
    p.setAttribute('d', d(shifted));
    p.setAttribute('pathLength', '1');
    paintOn(p, { fill: 'none', stroke: k ? '#ffffff' : color, 'stroke-opacity': k ? 0.2 : op, 'stroke-width': sw.toFixed(2), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    p.style.setProperty('--dl', `${delay}ms`);
    if (dur) p.style.setProperty('--du', `${dur}ms`);
    g.appendChild(p);
  });
  return dense;
}

function reveal(host, el, instant) {
  host.appendChild(el);
  if (still() || instant) el.classList.add('drawn', 'instant');
  else requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('drawn')));
  return el;
}
// A host that is not on the page yet has no computed style: use the page's own.
const styleOf = (host) => getComputedStyle(host.isConnected ? host : document.body);
function name(el, label) {
  if (label) { el.removeAttribute('aria-hidden'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); }
  else el.setAttribute('aria-hidden', 'true');
  return el;
}

// text → chalk polylines in the mark's box; returns [lines, width]
export function hand(text, x, base, size, r, tilt = -0.05) {
  const out = []; let pen = 0;
  for (const ch of text.normalize('NFC')) {
    const g = glyphFor(ch);
    const lift = (r() - 0.5) * 0.08, grow = 1 + (r() - 0.5) * 0.12;
    g.s.forEach((st) => {
      const pts = st.map(([gx, gy]) => {
        const sx = (pen + gx + (1 - gy) * 0.2) * size, sy = (gy - 1 + lift) * size * grow;
        return [x + sx * Math.cos(tilt) - sy * Math.sin(tilt) + (r() - 0.5) * size * 0.03, base + sx * Math.sin(tilt) + sy * Math.cos(tilt) + (r() - 0.5) * size * 0.03];
      });
      if (pts.length === 2 && Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) < size * 0.08) pts.push([pts[1][0] + 1, pts[1][1] + 1]);
      out.push(pts);
    });
    pen += g.adv + 0.05;
  }
  return [out, pen * size];
}

/**
 * Draw one chalk mark into `host` (positioned). `vb` is the SVG box in px; `lines` are polylines in it;
 * `arrow` puts a head on the last point of the first line. `css` places the svg.
 */
export function chalkMark(host, { vb, lines = [], color = 'currentColor', width = 5, arrow = true, seed = 7, css = {}, cls = '', words = null, instant = false }) {
  const r = rng(seed);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', `chalk-it ${cls}`.trim());
  svg.setAttribute('viewBox', `0 0 ${vb[0]} ${vb[1]}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  Object.assign(svg.style, css);
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('filter', tooth(host, vb[0]));
  svg.appendChild(g);
  let delay = 0;
  if (words) { // written first, letter by letter, before the lines that follow
    for (const row of [words].flat()) {
      const [ws] = hand(row.value, row.x, row.y, row.size, r, row.tilt);
      ws.forEach((ln) => { stroke(g, ln, color, row.width || width * 0.8, r, delay, 260); delay += 70; });
    }
    delay += 200;
  }
  lines.forEach((ln, i) => {
    const dense = stroke(g, ln, color, width, r, delay);
    delay += 380;
    if (arrow && i === 0) {
      const end = dense[dense.length - 1], prev = dense[Math.max(0, dense.length - 9)];
      const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]), len = width * (4.4 + r() * 1.2);
      [-1, 1].forEach((s) => {
        const a = ang + Math.PI + s * (0.52 + r() * 0.14), l = len * (s > 0 ? 1 : 0.85);
        stroke(g, [[end[0] + (r() - 0.5) * 2, end[1] + (r() - 0.5) * 2], [end[0] + Math.cos(a + s * 0.1) * l * 0.5, end[1] + Math.sin(a + s * 0.1) * l * 0.5], [end[0] + Math.cos(a) * l, end[1] + Math.sin(a) * l]], color, width * 0.9, r, delay);
      });
      delay += 200;
    }
  });
  return reveal(host, svg, instant);
}

/**
 * Write text into `host` and size the drawing to fit it. A line break starts a new line. The host's width sets the size,
 * `label` names the drawing for screen readers; leave it out when the same words are already in the page.
 */
export function chalkWrite(host, text, { size = 60, lineHeight = 1.35, tilt = -0.04, label = '', seed = 7, ...options } = {}) {
  const rows = String(text).split('\n'), pad = size * 0.35;
  const wide = Math.max(...rows.map((row) => glyphWidth(row, 0.05))) * size, rise = Math.abs(tilt) * wide;
  const box = [Math.max(1, wide + pad * 2), rows.length * size * lineHeight + pad * 1.4 + rise];
  const words = rows.map((value, i) => ({ value, x: pad, y: pad * 0.6 + size + rise + i * size * lineHeight, size, tilt }));
  const svg = chalkMark(host, { arrow: false, ...options, seed, vb: box, words });
  return name(svg, label);
}

// Paths for things already on the page. `pad` is the air around the element, in pixels.
const SHAPES = {
  underline: (w, h, pad, r) => [[[pad * 0.5, h + pad * 1.5], [pad + w * 0.3, h + pad * (1.25 + r() * 0.2)], [pad + w * 0.7, h + pad * 1.3], [w + pad * 1.5, h + pad * 0.95]]],
  strike: (w, h, pad, r) => [[[pad * 0.5, pad + h * (0.56 + r() * 0.08)], [pad + w * 0.5, pad + h * 0.5], [w + pad * 1.5, pad + h * (0.42 + r() * 0.08)]]],
  ring: (w, h, pad, r) => {
    const cx = w / 2 + pad, cy = h / 2 + pad, rx = w / 2 + pad * 0.75, ry = h / 2 + pad * 0.7, from = -2.2 - r() * 0.4, points = [];
    for (let i = 0; i <= 15; i++) { const a = from + (i / 15) * (Math.PI * 2 + 0.5), out = 1 + (i / 15 - 0.5) * 0.09; points.push([cx + Math.cos(a) * rx * out, cy + Math.sin(a) * ry * out]); }
    return [points];
  },
};

// A drawing inside one of these is never shown: it goes right after them instead.
const CLOSED = 'img, svg, video, canvas, iframe, object, embed, input, textarea, select, progress, meter, hr';

/** Mark an element with a 'ring', 'underline' or 'strike'. Follows its size. Returns unmount(). */
export function chalkAround(target, shape = 'ring', { pad = 12, seed = 7, width = 4, ...options } = {}) {
  if (!SHAPES[shape]) throw new Error(`chalk-it: unknown shape "${shape}"`);
  let svg = null, seen = '';
  const before = target.style.position, beside = target.matches(CLOSED);
  if (!beside && getComputedStyle(target).position === 'static') target.style.position = 'relative';
  const place = () => {
    if (!beside) { if (svg.parentNode !== target) target.append(svg); return; } // new text in the element wipes the mark: put it back
    if (svg.parentNode !== target.parentNode) target.after(svg);
    // Nobody knows what the drawing is positioned from here, so measure: its middle goes to the middle of the target.
    const a = svg.getBoundingClientRect(), b = target.getBoundingClientRect(), zoom = a.width / parseFloat(svg.style.width) || 1;
    svg.style.left = `${parseFloat(svg.style.left) + (b.left + b.width / 2 - a.left - a.width / 2) / zoom}px`;
    svg.style.top = `${parseFloat(svg.style.top) + (b.top + b.height / 2 - a.top - a.height / 2) / zoom}px`;
  };
  const draw = () => {
    const box = beside && !target.offsetWidth ? target.getBoundingClientRect() : null; // an <svg> has no offsetWidth
    const w = box ? Math.round(box.width) : target.offsetWidth, h = box ? Math.round(box.height) : target.offsetHeight, now = `${w}x${h}`;
    if (!w || !h) { if (beside) { svg?.remove(); seen = ''; } return; }
    if (now !== seen) {
      const again = Boolean(svg);
      seen = now;
      svg?.remove();
      svg = chalkMark(target, { arrow: false, ...options, width, seed, instant: again || options.instant, vb: [w + pad * 2, h + pad * 2],
        lines: SHAPES[shape](w, h, pad, rng(seed)), css: { position: 'absolute', left: `${-pad}px`, top: `${-pad}px`, width: `${w + pad * 2}px`, height: `${h + pad * 2}px`, maxWidth: 'none', maxHeight: 'none', margin: '0' } });
    }
    place();
  };
  const watch = new ResizeObserver(draw), wiped = new MutationObserver(draw);
  watch.observe(target);
  if (!beside) wiped.observe(target, { childList: true });
  else for (const el of new Set([target.parentElement, target.offsetParent])) if (el) watch.observe(el); // a photo moves when these change
  draw();
  return function unmount() { watch.disconnect(); wiped.disconnect(); svg?.remove(); svg = null; target.style.position = before; };
}

const DRAWN = new Set(['path', 'line', 'polyline', 'polygon', 'rect', 'circle', 'ellipse']);
const GEOMETRY = ['d', 'points', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'transform'];

// How an icon is painted. One that stands on the page wears the page's styles. One from a file may carry its own <style>:
// its rules are only read, in a sheet no page uses, so they neither restyle the page nor load anything.
function painter(root) {
  if (root.isConnected && root.ownerDocument.defaultView) return (el, key) => getComputedStyle(el).getPropertyValue(key);
  const text = Array.from(root.querySelectorAll('style'), (el) => el.textContent).join('\n'), sheet = text && new CSSStyleSheet();
  if (sheet) sheet.replaceSync(text);
  const rules = sheet ? [...sheet.cssRules].filter((rule) => rule.selectorText).reverse() : []; // the last matching rule wins
  return (el, key) => el.style?.getPropertyValue(key) || rules.find((rule) => rule.style.getPropertyValue(key) && el.matches(rule.selectorText))?.style.getPropertyValue(key) || el.getAttribute(key);
}

// Copies geometry only: scripts, styles, links and event handlers in the source never reach the page.
function readIcon(source) {
  let root = source;
  if (typeof source === 'string') {
    const text = /xmlns=/.test(source) ? source : source.replace(/<svg/i, `<svg xmlns="${NS}"`);
    root = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  }
  if (root?.localName !== 'svg') throw new Error('chalk-it: this is not an SVG icon');
  const paint = painter(root), number = (key) => parseFloat(root.getAttribute(key)) || 24;
  const box = (root.getAttribute('viewBox') || `0 0 ${number('width')} ${number('height')}`).trim().split(/[\s,]+/).map(Number);
  const probe = document.createElementNS(NS, 'svg'), shapes = [];
  probe.setAttribute('viewBox', box.join(' '));
  probe.setAttribute('width', box[2]); probe.setAttribute('height', box[3]);
  probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none';
  const walk = (from, to, ink) => {
    for (const el of from.children) {
      const type = el.localName;
      if (type !== 'g' && !DRAWN.has(type)) continue;
      if (paint(el, 'display') === 'none') continue;
      const now = { fill: paint(el, 'fill') || ink.fill, stroke: paint(el, 'stroke') || ink.stroke,
        weight: parseFloat(paint(el, 'stroke-width')) || ink.weight, rule: paint(el, 'fill-rule') || ink.rule };
      const copy = document.createElementNS(NS, type);
      for (const key of GEOMETRY) if (el.hasAttribute(key)) copy.setAttribute(key, el.getAttribute(key));
      to.appendChild(copy);
      if (type === 'g') walk(el, copy, now);
      else if (now.fill !== 'none' || now.stroke !== 'none') shapes.push({ el: copy, ...now });
    }
  };
  walk(root, probe, { fill: paint(root, 'fill') || 'black', stroke: paint(root, 'stroke') || 'none',
    weight: parseFloat(paint(root, 'stroke-width')) || 1, rule: paint(root, 'fill-rule') || 'nonzero' });
  if (!shapes.length) throw new Error('chalk-it: no shapes found. Expand <use> and convert text to paths first');
  return { probe, shapes, box };
}

// Walk along a shape. A jump longer than the step means the path lifted the stick and started a new line.
function trace(el, matrix) {
  const length = el.getTotalLength(), scale = Math.hypot(matrix.a, matrix.b) || 1, step = Math.max(2 / scale, length / 900), lines = [[]];
  let last = null;
  for (let at = 0; ; at = Math.min(length, at + step)) {
    const p = el.getPointAtLength(at);
    if (last && Math.hypot(p.x - last.x, p.y - last.y) > step * 1.2) lines.push([]);
    lines.at(-1).push([p.x * matrix.a + p.y * matrix.c + matrix.e, p.x * matrix.b + p.y * matrix.d + matrix.f]);
    last = p;
    if (at >= length) break;
  }
  return lines.filter((l) => l.length > 1).map((points) => {
    const kept = points.filter((p, i) => {
      if (!i || i === points.length - 1 || i % 4 === 0) return true;
      const a = points[i - 1], b = points[i + 1];
      return (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]) < .9 * Math.hypot(p[0] - a[0], p[1] - a[1]) * Math.hypot(b[0] - p[0], b[1] - p[1]);
    });
    if (kept.length === 2 && Math.hypot(kept[1][0] - kept[0][0], kept[1][1] - kept[0][1]) < 3) kept.push([kept[1][0] + 1, kept[1][1] + 1]);
    return kept;
  });
}

/** Draw any SVG icon in chalk. `icon` is an <svg> element or its source text. `size` is the drawing's longer side in its own units. */
export function chalkIcon(host, icon, { finish = 'shade', color = 'currentColor', size = 240, width, seed = 7, label = '', instant = false } = {}) {
  const r = rng(seed), { probe, shapes, box } = readIcon(icon), pad = finish === 'cut' ? 26 : 12, k = size / Math.max(box[2], box[3]);
  document.body.appendChild(probe);
  const svg = document.createElementNS(NS, 'svg'), g = document.createElementNS(NS, 'g');
  svg.setAttribute('class', 'chalk-it');
  svg.setAttribute('viewBox', `0 0 ${(box[2] * k + pad * 2).toFixed(1)} ${(box[3] * k + pad * 2).toFixed(1)}`);
  svg.setAttribute('focusable', 'false');
  g.setAttribute('filter', tooth(host, box[2] * k + pad * 2));
  svg.appendChild(g);
  let delay = 0;
  const pieces = [];
  try {
    for (const { el, fill, stroke: ink, weight, rule } of shapes) {
      const m = el.getCTM(), matrix = { a: m.a * k, b: m.b * k, c: m.c * k, d: m.d * k, e: m.e * k + pad, f: m.f * k + pad };
      const filled = fill !== 'none', solid = finish === 'cut';
      if (filled && finish !== 'line') {
        const body = el.cloneNode();
        body.setAttribute('transform', `matrix(${Object.values(matrix).join(' ')})`);
        if (solid) {
          body.setAttribute('class', 'solid'); paintOn(body, { fill: color, 'fill-rule': rule, stroke: 'none' });
          g.appendChild(body);
        } else {
          const id = `chalk-it-clip-${++clips}`, clip = document.createElementNS(NS, 'clipPath'), rub = document.createElementNS(NS, 'g');
          clip.id = id; body.setAttribute('clip-rule', rule); clip.appendChild(body);
          rub.setAttribute('clip-path', `url(#${id})`); rub.setAttribute('opacity', '.62');
          g.append(clip, rub);
          stroke(rub, hatch(el.getBBox(), matrix, r), color, 7, r, delay + 260, 900);
        }
      }
      const thick = width || (ink !== 'none' ? Math.max(5, weight * k * (solid ? 1 : .62)) : solid ? 3 : 5);
      if (solid) pieces.push({ el, matrix, filled, thick, scale: Math.hypot(matrix.a, matrix.b) || 1 });
      for (const points of trace(el, matrix)) { stroke(g, points, color, thick, r, delay, 420, .4); delay += 90; }
    }
    if (pieces.length) contour(g, pieces, color, svg.getAttribute('viewBox').split(' '), delay);
  } finally { probe.remove(); }
  return reveal(host, name(svg, label), instant);
}
let clips = 0;

// The cut line: every shape grown by a wide band, minus the same shapes grown a little less.
function contour(g, pieces, color, box, delay) {
  const id = `chalk-it-cut-${++clips}`, mask = document.createElementNS(NS, 'mask'), line = document.createElementNS(NS, 'g');
  const all = (grow, ink) => pieces.map(({ el, matrix, filled, thick, scale }) => {
    const copy = el.cloneNode();
    copy.setAttribute('transform', `matrix(${Object.values(matrix).join(' ')})`);
    paintOn(copy, { fill: filled ? ink : 'none', stroke: ink, 'stroke-width': (thick + grow * 2) / scale, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    return copy;
  });
  const sheet = document.createElementNS(NS, 'rect');
  sheet.setAttribute('width', box[2]); sheet.setAttribute('height', box[3]);
  paintOn(sheet, { fill: '#fff', stroke: 'none' });
  mask.id = id; mask.setAttribute('maskUnits', 'userSpaceOnUse');
  for (const [key, value] of Object.entries({ x: 0, y: 0, width: box[2], height: box[3] })) mask.setAttribute(key, value);
  mask.append(sheet, ...all(10, '#000'));
  line.setAttribute('mask', `url(#${id})`); line.setAttribute('class', 'solid'); line.style.setProperty('--dl', `${delay + 200}ms`);
  line.append(...all(15, color));
  g.append(mask, line);
}

// One long zigzag over a shape's box, at the angle a right hand rubs.
function hatch(b, m, r) {
  const at = (x, y) => [x * m.a + y * m.c + m.e, x * m.b + y * m.d + m.f];
  const corners = [at(b.x, b.y), at(b.x + b.width, b.y), at(b.x, b.y + b.height), at(b.x + b.width, b.y + b.height)];
  const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), tall = Math.max(...ys) - top, points = [];
  for (let x = left - tall * .5, up = false; x < right + 10; x += 5 + r() * 3.5, up = !up) points.push(up ? [x + tall * .5, top - 4 - r() * 5] : [x, top + tall + 4 + r() * 5]);
  return points;
}

/** Draw a picture in chalk. `picture` is an <img>, a canvas, an ImageBitmap or a File. Resolves with a transparent <canvas>. */
export async function chalkPicture(host, picture, { color = 'currentColor', label = '', instant = false, ...options } = {}) {
  let source = picture;
  if (picture instanceof Blob) source = await createImageBitmap(picture);
  else if (picture instanceof HTMLImageElement) await picture.decode();
  const canvas = chalkPixels(source, { ...options, color: color === 'currentColor' ? styleOf(host).color : color });
  canvas.className = 'chalk-it';
  return reveal(host, name(canvas, label), instant);
}

/**
 * Chalk anything: text, an <svg> or SVG source, an <img>, a canvas or a File. Resolves with the drawing; call its remove() to clear it.
 * Text is handwritten when every letter is known. Other alphabets, and the 'shade' and 'cut' finishes, use the host's own font.
 */
export async function chalkIt(host, thing, options = {}) {
  if (thing instanceof Blob && /svg/.test(thing.type)) thing = await thing.text();
  if (thing instanceof SVGSVGElement || (typeof thing === 'string' && /^\s*(<\?xml[^>]*>\s*|<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i.test(thing))) return chalkIcon(host, thing, options);
  if (typeof thing !== 'string') return chalkPicture(host, thing, options);
  const { finish = 'line', size, ...rest } = options;
  if (finish === 'line' && !missingGlyphs(thing.replace(/\n/g, '')).length) return chalkWrite(host, thing, { label: thing, ...rest });
  await document.fonts.ready;
  return chalkPicture(host, textCanvas(thing, styleOf(host)), { label: thing, ...rest, finish, solid: finish !== 'line', background: 'keep', size: size || 1100 });
}

/** Turn a finished drawing into a transparent PNG file (a Blob). `scale` multiplies an SVG drawing's own units. */
export async function chalkPNG(drawing, { scale = 4 } = {}) {
  let canvas = drawing;
  if (drawing instanceof SVGElement) {
    const copy = drawing.cloneNode(true), [, , w, h] = drawing.getAttribute('viewBox').split(' ').map(Number), style = document.createElementNS(NS, 'style');
    style.textContent = 'path{stroke-dasharray:none!important}';
    copy.setAttribute('xmlns', NS); copy.setAttribute('width', w * scale); copy.setAttribute('height', h * scale); copy.removeAttribute('style');
    copy.style.color = getComputedStyle(drawing).color;
    copy.prepend(document.querySelector(drawing.querySelector('g').getAttribute('filter').slice(4, -1)).cloneNode(true), style);
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
    await image.decode();
    canvas = Object.assign(document.createElement('canvas'), { width: w * scale, height: h * scale });
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('chalk-it: the picture could not be saved'))), 'image/png'));
}
