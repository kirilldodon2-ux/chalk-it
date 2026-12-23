// Pixels for Chalk It: silhouette, tone and edges of a picture, broken up by the tooth of the board.
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Smooth value noise from a fixed random table, so a seed always gives the same grain.
function noise(seed) {
  let s = (Math.abs(Math.trunc(seed)) % 2147483646) + 1;
  const table = Float32Array.from({ length: 65536 }, () => (s = (s * 16807) % 2147483647) / 2147483647);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, at = (i, j) => table[((yi + j) & 255) * 256 + ((xi + i) & 255)];
    const a = at(0, 0) + (at(1, 0) - at(0, 0)) * u, b = at(0, 1) + (at(1, 1) - at(0, 1)) * u;
    return a + (b - a) * v;
  };
}

function blur(from, W, H, radius) {
  let a = from;
  for (const [step, line, count, lines] of [[1, W, W, H], [W, 1, H, W]]) {
    const b = new Float32Array(a.length);
    for (let l = 0; l < lines; l++) {
      const start = l * line; let sum = 0;
      for (let i = -radius; i < count; i++) {
        if (i + radius < count) sum += a[start + (i + radius) * step];
        if (i - radius - 1 >= 0) sum -= a[start + (i - radius - 1) * step];
        if (i >= 0) b[start + i * step] = sum / (radius * 2 + 1);
      }
    }
    a = b;
  }
  return a;
}

// A picture without transparency on an even background: remove what touches the edge and has the edge's colour.
function cutBackground(px, mask, W, x0, y0, x1, y1, tolerance) {
  const edge = [];
  for (let x = x0; x < x1; x++) edge.push(y0 * W + x, (y1 - 1) * W + x);
  for (let y = y0; y < y1; y++) edge.push(y * W + x0, y * W + x1 - 1);
  const mean = [0, 1, 2].map((c) => edge.reduce((n, i) => n + px[i * 4 + c], 0) / edge.length);
  const far = (i) => Math.hypot(px[i * 4] - mean[0], px[i * 4 + 1] - mean[1], px[i * 4 + 2] - mean[2]);
  if (edge.filter((i) => far(i) > tolerance).length > edge.length * .25) return; // a busy edge: keep the whole picture
  const queue = edge.filter((i) => far(i) <= tolerance);
  for (const i of queue) mask[i] = 0;
  while (queue.length) {
    const i = queue.pop(), x = i % W, y = (i - x) / W;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const n = ny * W + nx;
      if (nx >= x0 && nx < x1 && ny >= y0 && ny < y1 && mask[n] && far(n) <= tolerance) { mask[n] = 0; queue.push(n); }
    }
  }
}

/** ground: 'dark' puts chalk where the picture is light, 'light' where it is dark. background: 'auto' cuts an even one, 'keep' does not. */
export function chalkPixels(source, { finish = 'cut', color = '#fff', ground = 'dark', background = 'auto', tolerance = 44, contrast = 1.2, size = 640, seed = 7, solid = false } = {}) {
  const w = source.naturalWidth || source.width, h = source.naturalHeight || source.height;
  if (!w || !h) throw new Error('chalk-it: the picture has no size yet');
  const k = size / Math.max(w, h), gap = Math.max(3, Math.round(size * (solid ? .008 : .013))), pad = gap * 4 + 6, iw = Math.max(1, Math.round(w * k)), ih = Math.max(1, Math.round(h * k)), W = iw + pad * 2, H = ih + pad * 2;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, pad, pad, iw, ih);
  let image;
  try { image = ctx.getImageData(0, 0, W, H); } catch { throw new Error('chalk-it: the browser blocks reading this picture. Serve it from your own site or with CORS headers'); }
  const px = image.data, count = W * H, mask = new Float32Array(count), light = new Float32Array(count);
  let clear = 0;
  for (let i = 0; i < count; i++) {
    mask[i] = px[i * 4 + 3] / 255;
    light[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
  }
  for (let y = pad; y < pad + ih; y++) for (let x = pad; x < pad + iw; x++) if (mask[y * W + x] < .5) clear++;
  if (background === 'auto' && clear < iw * ih * .01) cutBackground(px, mask, W, pad, pad, pad + iw, pad + ih, tolerance);

  const inside = [];
  for (let i = 0; i < count; i += 7) if (mask[i] > .5) inside.push(light[i]);
  inside.sort((a, b) => a - b);
  const low = inside[Math.floor(inside.length * .03)] ?? 0, high = inside[Math.floor(inside.length * .97)] ?? 1, span = Math.max(.08, high - low);
  const soft = blur(light, W, H, 1), wide = finish === 'cut' ? blur(blur(mask, W, H, gap), W, H, gap) : null, n = noise(seed);
  ctx.fillStyle = color; ctx.clearRect(0, 0, W, H); ctx.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ctx.getImageData(0, 0, 1, 1).data;

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, m = mask[i];
    let cover = 0;
    if (m > .02) {
      const inner = x > 1 && y > 1 && x < W - 2 && y < H - 2 && mask[i - 2] > .5 && mask[i + 2] > .5 && mask[i - 2 * W] > .5 && mask[i + 2 * W] > .5;
      const edge = inner ? clamp(Math.hypot(soft[i + 1] - soft[i - 1], soft[i + W] - soft[i - W]) / span * 3.4 - .22) : 0;
      const tone = clamp(((light[i] - low) / span - .5) * contrast + .5), rubbed = ground === 'light' ? 1 - tone : tone;
      if (solid) cover = .93;
      else if (finish === 'line') cover = inner ? edge * 1.5 : .95;
      else cover = Math.max(.05 + rubbed * .86, edge * .8);
      cover *= m;
    }
    if (finish === 'cut') { // the contour stands a little away from the silhouette and wavers like a hand
      const sway = (n(x / 38, y / 38) - .5) * 5, j = Math.min(count - 1, Math.max(0, Math.round(y + sway) * W + Math.round(x + sway)));
      if (m < .1) cover = Math.max(cover, 1 - Math.abs(wide[j] - .1) / .075);
    }
    if (cover <= 0) { px[i * 4 + 3] = 0; continue; }
    // the tooth: fine grain and streaks along the direction of the hand
    const along = x * .8 - y * .6, across = x * .6 + y * .8;
    const tooth = clamp((n(x / 1.7, y / 1.7) * .5 + n(along / 22, across / 1.9) * .5 - .5) * 1.7 + .5);
    px[i * 4] = red; px[i * 4 + 1] = green; px[i * 4 + 2] = blue;
    px[i * 4 + 3] = Math.round(smooth(tooth - .16, tooth + .16, cover) * 242);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Text in the page's own font, as a picture. Used for alphabets the hand does not know and for solid letters. */
export function textCanvas(text, style) {
  const rows = String(text).split('\n'), size = 200, canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  const font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
  ctx.font = font;
  canvas.width = Math.ceil(Math.max(1, ...rows.map((row) => ctx.measureText(row).width)) + size * .2);
  canvas.height = Math.ceil(rows.length * size * 1.15 + size * .15);
  ctx.font = font; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
  rows.forEach((row, i) => ctx.fillText(row, size * .1, size * (.65 + i * 1.15)));
  return canvas;
}
