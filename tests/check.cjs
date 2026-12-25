// Browser checks for chalk-it. From this folder: npm install --no-save playwright && node tests/check.cjs
// Uses installed Chrome. ENGINE=chromium or ENGINE=webkit switches to a browser downloaded by Playwright.
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium, webkit } = require(process.env.PW || 'playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  const url = `http://127.0.0.1:${server.address().port}/`, engine = process.env.ENGINE;
  const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch(engine ? {} : { channel: 'chrome' });
  const open = async (where, width = 1200, height = 800) => {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [], outside = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    await page.goto(url + where, { waitUntil: 'networkidle' });
    return { page, errors, outside };
  };
  try {
    const demo = async (width, height) => {
      const { page, errors, outside } = await open('', width, height);
      const drawn = () => page.waitForSelector('#words .chalk-it');
      await drawn();
      for (const thing of ['cherry', 'key', 'cup', 'plane', 'pear']) for (const finish of ['line', 'shade', 'cut']) {
        await page.locator(`#things [aria-label=${thing}]`).click();
        await page.locator('#finish button', { hasText: finish }).click();
        await page.waitForTimeout(150); await drawn();
        const box = await page.locator('#words .chalk-it').last().boundingBox();
        assert.ok(box.width > 100 && box.x >= -1 && box.x + box.width <= width + 1, `${thing} ${finish} fits ${width}px: ${JSON.stringify(box)}`);
      }
      await page.setInputFiles('#file', { name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
      await page.waitForFunction(() => /did not work/.test(document.getElementById('message').textContent));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
      assert.deepEqual([errors, outside], [[], []], 'no errors, nothing sent outside');
      await page.close();
    };
    const module = async () => {
      const { page, errors } = await open('skills/chalk-it/examples/minimal.html');
      await page.waitForSelector('#picture canvas');
      const got = await page.evaluate(async () => {
        const m = await import('../src/chalk-it.js'), out = {}, host = document.createElement('div');
        host.style.width = '240px'; document.body.append(host);
        const alpha = (canvas, x, y) => canvas.getContext('2d').getImageData(Math.round(canvas.width * x), Math.round(canvas.height * y), 1, 1).data[3];
        const ink = (canvas) => { const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 40; return n / (d.length / 4); };
        const icon = '<svg viewBox="0 0 24 24" onload="window.hacked=1"><script>window.hacked=1</scr' + 'ipt><path fill="none" d="M0 0h24v24H0z"/><path d="M4 4h6v6H4zM14 14h6v6h-6z" fill="none" stroke="red" onclick="hacked=1"/></svg>';
        const a = await m.chalkIt(host, icon, { finish: 'line', seed: 3 }), b = await m.chalkIt(host, icon, { finish: 'line', seed: 3 }), c = await m.chalkIt(host, icon, { finish: 'line', seed: 4 });
        out.same = a.innerHTML === b.innerHTML; out.differs = a.innerHTML !== c.innerHTML;
        out.paths = a.querySelectorAll('path').length; // two separate squares, two passes each; the empty 24 px box is skipped
        out.clean = !window.hacked && !a.querySelector('script, [onclick], [onload]');
        out.hand = (await m.chalkIt(host, 'scrie aici')).localName; out.font = (await m.chalkIt(host, 'Ελλάδα')).localName;
        out.label = (await m.chalkIt(host, 'hello')).getAttribute('aria-label');
        const flat = Object.assign(document.createElement('canvas'), { width: 200, height: 200 }), x = flat.getContext('2d');
        x.fillStyle = '#eee'; x.fillRect(0, 0, 200, 200); x.fillStyle = '#803010'; x.fillRect(60, 60, 80, 80); x.fillStyle = '#e09050'; x.fillRect(70, 70, 60, 60);
        const cut = await m.chalkIt(host, flat), keep = await m.chalkIt(host, flat, { background: 'keep' });
        out.corner = alpha(cut, .12, .12); out.less = ink(cut) < ink(keep) * .6; out.some = ink(cut) > .05;
        for (const drawing of [a, cut]) { const png = await createImageBitmap(await m.chalkPNG(drawing)); const t = Object.assign(document.createElement('canvas'), { width: png.width, height: png.height }); t.getContext('2d').drawImage(png, 0, 0); (out.png ||= []).push(ink(t) > .02 && ink(t) < .9); }
        const word = document.createElement('span'); word.textContent = 'price'; host.append(word);
        const off = m.chalkAround(word, 'ring'); out.ring = word.querySelectorAll('svg').length; off(); off(); out.gone = word.querySelectorAll('svg').length; out.style = word.style.position;
        return out;
      });
      assert.deepEqual(got, { same: true, differs: true, paths: 4, clean: true, hand: 'svg', font: 'canvas', label: 'hello', corner: 0, less: true, some: true, png: [true, true], ring: 1, gone: 0, style: '' });
      assert.deepEqual(errors, []);
      await page.close();
    };
    await Promise.all([demo(1440, 900), demo(390, 844), module()]);
    await require('./hosts.cjs')(browser, url);
    console.log(`chalk-it: all checks passed (${engine || 'chrome'})`);
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
