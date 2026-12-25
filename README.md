# Chalk It

**Turn any icon, text or picture into a chalk drawing or cutout.** A skill for Claude Code, Codex, Cursor, Antigravity, Copilot, Gemini CLI and other AI agents, and a plain JavaScript module without one.

![Chalk It at work: a pear, a cup and the words open late turn into chalk, a price gets a chalk ring, then the title and the install command.](media/chalk-it.gif)

**[Try it in your browser](https://kirilldodon2-ux.github.io/chalk-it/)**: type a word or drop in a picture, then save a transparent PNG. Files stay on your computer.

## Install

```sh
npx skills add kirilldodon2-ux/chalk-it
```

It needs Node 22 and asks which of your agents should get the skill. Then ask your agent:

> Turn the icons on this page into chalk cutouts in our accent colour.

> Make a transparent chalk sticker from this photo of a cup.

> Circle the price in chalk, strike out the old one and point an arrow at the button.

<details>
<summary>Install without npx: Claude Code plugin, by hand, local models</summary>

**Claude Code plugin**

```
/plugin marketplace add kirilldodon2-ux/chalk-it
/plugin install chalk-it@chalk-it
```

**By hand.** Copy the [skills/chalk-it](skills/chalk-it) folder into your project:

| Agent | Where |
| --- | --- |
| Claude Code | `.claude/skills/chalk-it/` |
| Codex | `.agents/skills/chalk-it/` |
| Cursor | `.agents/skills/chalk-it/` or `.cursor/skills/chalk-it/` |
| Antigravity, GitHub Copilot, Gemini CLI, OpenCode, Windsurf | `.agents/skills/chalk-it/` |
| Claude app | add `chalk-it.zip` from the [latest release](https://github.com/kirilldodon2-ux/chalk-it/releases/latest) in the skills settings |
| Other agents with skills | the folder named in their documentation |
| Local models and anything else | anywhere, then say "Read chalk-it/SKILL.md and follow it" |

</details>

## What it is good for

- Stickers, covers and social posts from a photo of a thing or a logo.
- Menus, price lists and "new today" notes for cafés, bars and shops.
- Rings, underlines and arrows on an ordinary page. The text stays real text.
- One hand-drawn style for a set of mixed icons.

## Three finishes

![An icon and a picture of a pear, then both in line, shade and cut.](media/finishes.png)

| Finish | Icon | Picture | Text |
| --- | --- | --- | --- |
| `line` | outline | edges | handwritten, in six languages |
| `shade` | outline and rubbed tone | tone | your page's font, chalked |
| `cut` | solid with a contour | tone with a contour | your page's font with a contour |

## Use it without an agent

Copy the [src](skills/chalk-it/src) folder. There is no build step and nothing to install. [Minimal page](skills/chalk-it/examples/minimal.html).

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

- `chalkAround(element, 'ring' | 'underline' | 'strike')` marks something already on the page, photos and form fields too, follows its size, and returns `unmount()`. In a strip that scrolls sideways, give the strip `position: relative`.
- `chalkMark(host, { vb, lines, words })` draws your own lines and arrows.
- `chalkPNG(drawing)` returns a transparent PNG.

## Good to know

- Handwriting covers lowercase Latin and Cyrillic for English, Russian, French, Romanian, German and Spanish. Other alphabets use your page's font.
- A picture is cut out by its transparency or by an even background. It does not recognise objects on a busy one.
- Icons need real shapes. Fills and strokes set by classes or a `<style>` are read. `<use>`, SVG text, gradients and inner clips are not.
- Use pictures and logos you have the right to change.

## Checks

```sh
npm install --no-save playwright
node tests/check.cjs
```

## License

[MIT](LICENSE) for the code, documentation, sample icons and the pear. The cover images and the film in `media/` are excluded.

Grown from the chalk marks in [the room of things](https://dodon.one/) by Kirill Dodon. Also from the same place: [Morph Dock](https://github.com/kirilldodon2-ux/morph-dock), [Flip Cards](https://github.com/kirilldodon2-ux/dodon-flip-cards), [Concentric Border Radius](https://github.com/kirilldodon2-ux/concentric-border-radius).
