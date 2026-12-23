# Chalk It

![Chalk It. A word, a pear, cherries and a cup drawn in chalk.](media/cover.png)

Any icon, text or picture, in chalk. Give it an SVG, a word or a photo of a thing, and get a drawing or a cutout with a chalk line around it. It runs in the browser, with no dependencies, fonts or uploads. Works as a skill for AI agents and as a plain JavaScript module.

Grown from the chalk marks in [the room of things](https://dodon.one/).

**[Try the live demo](https://kirilldodon2-ux.github.io/chalk-it/)** · [Agent instructions](SKILL.md) · [Minimal page](examples/minimal.html) · [Demo source](index.html) · [Browser checks](tests/check.cjs)

## Try it

Open the [live demo](https://kirilldodon2-ux.github.io/chalk-it/). To run it locally, start `python3 -m http.server 8000 --bind 127.0.0.1` in this folder and open [localhost:8000](http://127.0.0.1:8000/). Type a word, drop in your own icon or picture, choose a stick and save a transparent PNG. Files stay in your browser.

## Three finishes

![The same icon and pear as line, shade and cut.](media/finishes.png)

| Finish | Icon | Picture | Text |
| --- | --- | --- | --- |
| `line` | outline | edges | handwritten, in six languages |
| `shade` | outline and rubbed tone | tone | your page's font, chalked |
| `cut` | solid with a contour | tone with a contour | your page's font with a contour |

## Use it

Copy the [src](src) folder.

```html
<link rel="stylesheet" href="./src/chalk-it.css">
<div id="spot" style="width: 260px"></div>
<script type="module">
  import { chalkIt } from './src/chalk-it.js';
  await chalkIt(document.querySelector('#spot'), 'open late', { color: '#e0a100', seed: 4 });
</script>
```

The second argument can be text, an `<svg>` element or its source, an `<img>`, a canvas or a File.

| Option | Default | What it does |
| --- | --- | --- |
| `finish` | `line` for text, `shade` for icons, `cut` for pictures | See the table above. |
| `color` | the text colour | Any CSS colour. |
| `seed` | `7` | Same number, same drawing. |
| `label` | the text itself, or none | Name for screen readers. |
| `instant` | `false` | Skip the drawing motion. Reduced motion does this too. |
| `size` | `240` icon, `640` picture, `1100` text | Detail of the drawing. Its display size comes from the host. |
| `ground` | `dark` | Pictures only. Use `light` on a light page. |
| `background` | `auto` | Pictures only. `keep` leaves an even background in. |

Also in the module:

- `chalkAround(element, 'ring' | 'underline' | 'strike')` marks something already on the page, follows its size, and returns `unmount()`.
- `chalkMark(host, { vb, lines, words })` draws your own lines and arrows.
- `chalkPNG(drawing)` returns a transparent PNG.

## Use it with an agent

It follows the open [Agent Skills format](https://agentskills.io/specification): one folder with a `SKILL.md`. From your project's root:

```sh
git clone --depth 1 https://github.com/kirilldodon2-ux/chalk-it.git .agents/skills/chalk-it
```

Change the last path for your agent:

| Agent | Where |
| --- | --- |
| Claude Code | `.claude/skills/chalk-it/` |
| Codex | `.agents/skills/chalk-it/` |
| Cursor | `.agents/skills/chalk-it/` or `.cursor/skills/chalk-it/` |
| Other clients with skills | the folder named in their documentation |
| Local models and anything else | keep the folder in the project and start with "Read chalk-it/AGENTS.md" |

> Use chalk-it. Turn the three icons on this page into chalk cutouts in our accent colour. Show me three seeds before you choose.

## Good to know

- Handwriting covers lowercase Latin and Cyrillic for English, Russian, French, Romanian, German and Spanish. Other alphabets use your page's font.
- A picture is cut out by its transparency or by an even background. It does not recognise objects on a busy one.
- Icons need real shapes. `<use>`, SVG text, gradients and inner clips are not read.
- Use pictures and logos you have the right to change.

## Checks

```sh
npm install --no-save playwright
node tests/check.cjs
```

## License

The [MIT license](LICENSE) covers the code, documentation and sample icons. The pictures in `media/` are original demo artwork and are excluded from that grant.
