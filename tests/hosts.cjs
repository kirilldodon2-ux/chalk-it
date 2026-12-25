// Pages that are not ours: their styles, their late changes, their icons. Every case here once broke a drawing.
// CASE=ring runs the cases whose name contains "ring".
const assert = require('node:assert/strict');

const page = ({ css = '', html = '<div id="host" style="width:240px"></div>' }) => `<!doctype html><html lang="en"><meta charset="utf-8">
<link rel="stylesheet" href="/skills/chalk-it/src/chalk-it.css"><style>body { margin: 60px; color: rgb(10, 20, 30); font: 700 24px/1.4 sans-serif } ${css}</style>${html}`;
const price = '<p><span id="host">price 10</span></p>', photo = '<p id="box"><img id="host" src="/media/pear.webp" width="160" height="160" alt=""></p>';

// Runs in the page. `ring()` compares the drawing with the marked element: same middle, and a line that goes around it.
const helpers = `
  const m = await import('/skills/chalk-it/src/chalk-it.js'), host = document.getElementById('host'), soon = () => new Promise((r) => setTimeout(r, 150));
  const ring = (el = host) => {
    const svg = document.querySelector('svg.chalk-it'), box = svg?.getBoundingClientRect(), t = el.getBoundingClientRect();
    if (!box?.width) return 'no ring';
    const off = Math.max(Math.abs(box.x + box.width / 2 - t.x - t.width / 2), Math.abs(box.y + box.height / 2 - t.y - t.height / 2)), wider = svg.querySelector('path').getBoundingClientRect().width - t.width;
    return off < 1.5 && wider > 0 ? 'around' : 'off by ' + Math.round(off) + ', wider by ' + Math.round(wider);
  };
  const around = async (el = host) => { const off = m.chalkAround(el, 'ring', { instant: true }); await soon(); return off; };`;

const cases = {
  'ring around a photo': { html: photo, want: ['around', 'around', 'no ring', 'around', 0], run: `
    await host.decode(); const off = await around(), seen = [ring()];
    document.getElementById('box').insertAdjacentHTML('afterbegin', '<b style="display:block;height:70px">late</b>'); await soon(); seen.push(ring());
    host.style.display = 'none'; await soon(); seen.push(ring());
    host.style.display = ''; await soon(); seen.push(ring());
    off(); return [...seen, document.querySelectorAll('svg.chalk-it').length];` },
  'ring around a photo before it has loaded': { html: '<p id="box"></p>', want: 'around', run: `
    const late = Object.assign(new Image(), { id: 'late' }); document.getElementById('box').append(late); await around(late); late.src = '/media/pear.webp'; await late.decode(); await soon(); return ring(late);` },
  'ring around a photo in a turned, scaled and scrolled block': { html: `<div style="height:900px"></div><div style="position:relative;padding:30px;transform:scale(.5) translate(40px,10px)">${photo}</div><div style="height:900px"></div>`, css: '#host { rotate: 6deg }', want: ['around', 'around'], run: `
    await host.decode(); scrollTo(0, 700); await around(); const seen = [ring()]; scrollTo(0, 500); await soon(); return [...seen, ring()];` },
  'ring around an icon and a text field': { html: '<svg id="icon" viewBox="0 0 24 24" width="48" height="48"><path d="M4 4h16v16H4z"/></svg><p><input id="field" value="42"></p>', want: ['around', 'around'], run: `
    const seen = []; for (const id of ['icon', 'field']) { const el = document.getElementById(id), off = await around(el); seen.push(ring(el)); off(); } return seen;` },
  'two marks on one photo': { html: photo, want: { both: 2, still: true, left: 1 }, run: `
    await host.decode(); const off = m.chalkAround(host, 'ring'), all = () => [...document.querySelectorAll('svg.chalk-it')]; m.chalkAround(host, 'underline');
    let still = false; for (let i = 0; i < 20 && !still; i++) { await soon(); still = all().length === 2 && all().every((svg) => svg.getAnimations({ subtree: true }).length > 0); }
    const both = all().length; off(); return { both, still, left: all().length };` },
  'ring on a site with svg { max-width: 100% }': { html: price, css: 'img, svg, video, canvas { display: block; max-width: 100%; max-height: 100% }', want: 'around', run: 'await around(); return ring();' },
  'ring after the text inside changed': { html: price, css: '#host { display: inline-block; width: 120px }', want: ['around', 1, 0], run: `
    const off = await around(); host.textContent = 'price 20'; await soon(); const seen = [ring(), document.querySelectorAll('svg.chalk-it').length];
    off(); host.textContent = 'price 30'; await soon(); return [...seen, document.querySelectorAll('svg.chalk-it').length];` },
  'letters on a site that paints svg paths': { css: '.post svg path { fill: currentColor; stroke: red; stroke-width: 1px }', html: '<div class="post"><div id="host" style="width:240px"></div></div>', want: ['none', 'rgb(1, 2, 3)', '4'], run: `
    const css = getComputedStyle((await m.chalkIt(host, 'open', { color: 'rgb(1, 2, 3)' })).querySelector('path')); return [css.fill, css.stroke, String(parseFloat(css.strokeWidth))];` },
  'cutout on a site that paints svg shapes': { css: 'svg :is(path, rect, circle) { fill: red; stroke: red }', want: ['rgb(255, 255, 255)', 'rgb(0, 0, 0)', 'rgb(1, 2, 3)'], run: `
    const svg = await m.chalkIt(host, '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>', { finish: 'cut', color: 'rgb(1, 2, 3)' });
    return ['mask rect', 'mask circle', '.solid circle'].map((s) => getComputedStyle(svg.querySelector(s)).fill);` },
  'outline icon with its styles in a <style>': { want: { filled: 0, thick: true, styles: 0 }, run: `
    const before = document.styleSheets.length, icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><style>@import url(https://outside.test/a.css); .a { fill: none; stroke: #000; stroke-width: 4px; } body { display: none; background: url(https://outside.test/b.png) }</style></defs><path class="a" d="M4 4h16v16H4z"/></svg>';
    const svg = await m.chalkIt(host, icon); return { filled: svg.querySelectorAll('clipPath').length, thick: parseFloat(getComputedStyle(svg.querySelector('path')).strokeWidth) > 20, styles: document.styleSheets.length - before };` },
  'outline icon styled by the page': { css: '.icon { width: 24px; fill: none; stroke: currentColor }', html: '<svg class="icon" id="icon" viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/></svg><div id="host" style="width:240px"></div>', want: 0, run: `
    return (await m.chalkIt(host, document.getElementById('icon'))).querySelectorAll('clipPath').length;` },
  'import where there is no page (server, worker)': { want: 'ok', run: `
    const code = 'import(' + JSON.stringify(location.origin + '/skills/chalk-it/src/chalk-it.js') + ').then(() => postMessage("ok"), (e) => postMessage(e.message))';
    return new Promise((done) => { new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), { type: 'module' }).onmessage = (e) => done(e.data); });` },
};

module.exports = async (browser, url) => {
  const failed = [];
  for (const [name, test] of Object.entries(cases)) {
    if (process.env.CASE && !name.includes(process.env.CASE)) continue;
    const tab = await browser.newPage({ viewport: { width: 800, height: 600 } }), outside = [], errors = [];
    tab.on('pageerror', (e) => errors.push(e.message));
    tab.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    await tab.route('**/host.html', (r) => r.fulfill({ contentType: 'text/html', body: page(test) }));
    await tab.goto(`${url}host.html`);
    try {
      assert.deepEqual(await tab.evaluate(`(async () => { ${helpers} ${test.run} })()`), test.want);
      assert.deepEqual([errors, outside], [[], []], 'no errors, nothing sent outside');
      console.log(`  ok    ${name}`);
    } catch (e) { failed.push(name); console.log(`  FAIL  ${name}: ${e.message.replace(/\s+/g, ' ').slice(0, 230)}`); }
    await tab.close();
  }
  assert.deepEqual(failed, [], 'pages that are not ours');
};
