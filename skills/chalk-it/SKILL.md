---
name: chalk-it
description: Turn any icon, text or picture into a chalk drawing or cutout, on a web page or as a transparent PNG. Use when someone wants chalk, chalkboard, hand-drawn, handwritten or sketchy icons, lettering, menus, stickers or logos, or wants to circle, underline, strike out or point an arrow at something on a page, even if they do not say "chalk". Runs in the browser with no dependencies. Not for drawing a new illustration from scratch or for AI image generation.
license: MIT
compatibility: Works with any coding agent. The result needs a web page served over HTTP in a current browser.
metadata:
  author: Kirill Dodon
  version: "1.0.1"
  homepage: https://kirilldodon2-ux.github.io/chalk-it/
---

# Chalk It

One call handles everything: `chalkIt(host, thing, options)`. The thing can be text, an `<svg>` or its source, an `<img>`, a canvas or a File. It runs in the browser with no dependencies, no network and no build step.

## Do it

1. Copy the whole [src](src) folder: [chalk-it.js](src/chalk-it.js), [picture.js](src/picture.js), [glyphs.js](src/glyphs.js), [chalk-it.css](src/chalk-it.css). Start from [the minimal page](examples/minimal.html). Serve the page over HTTP, because browsers do not load modules from `file://`.
2. Give the host element a width. The drawing fills it.
3. Choose a finish:
   - `line`: outline only. Text is handwritten in this mode.
   - `shade`: outline and tone.
   - `cut`: a solid piece with a chalk contour around it, like a cutout.
4. Set `color` from the page's palette. On a light page pass `ground: 'light'` for pictures, so chalk lands on the dark parts.
5. Try three seeds and look at them at the real size. The same `seed` always gives the same drawing, so keep the number you chose.
6. For a file instead of a page, send the person to [the live demo](https://kirilldodon2-ux.github.io/chalk-it/), which has a Save PNG button, or call `chalkPNG(drawing)`.

```js
import { chalkIt, chalkAround } from './src/chalk-it.js';
const drawing = await chalkIt(host, svgSource, { finish: 'cut', color: '#ff9d88', seed: 4, label: 'Cherries' });
const unmount = chalkAround(document.querySelector('.price'), 'ring', { color: '#d9573f' });
```

## Know the limits

- The hand writes lowercase Latin and Cyrillic: English, Russian, French, Romanian, German and Spanish. Any other alphabet uses the host's own font, as do `shade` and `cut`.
- Icons need real shapes. Expand `<use>` and turn SVG text into paths first. Fills and strokes set by classes or a `<style>` are read. Gradients, filters and inner clips are ignored.
- A picture is cut out by its transparency, or by an even background. With a busy background, remove it first or accept a full rectangle.
- Pictures from another site need CORS headers.
- Do not chalk over a person's face. For portraits, draw around the photo with `chalkAround`. In a strip that scrolls sideways, give the strip `position: relative`, so the ring moves with the photo.
- Chalk is texture. Keep long text, prices and buttons as ordinary HTML.

## Check the result

- Look at 390 px and desktop width. Fine icons may need a larger host or `finish: 'line'`.
- Turn on reduced motion: the drawing appears at once.
- Give meaningful drawings a `label`. Decorative ones stay hidden from screen readers.
- Remove a drawing with `drawing.remove()`, a mark with its `unmount()`.
- If you cannot open a browser, say that you have not seen the result.
