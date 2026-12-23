# Chalk It, notes for agents

**Using it in a project:** read [skills/chalk-it/SKILL.md](skills/chalk-it/SKILL.md) and follow it. It is plain Markdown, so it works without skill or plugin support. Copy `skills/chalk-it/src/` into the project and start from `skills/chalk-it/examples/minimal.html`. Do not rewrite the drawing code: change `finish`, `color`, `size` and `seed`.

**Changing this repository:**

- `skills/chalk-it/` is what people install. Keep it small and self-contained: no links to files outside it.
- `index.html` is the live demo on GitHub Pages. `media/` is only for the README and the demo.
- Plain ES modules. No build step and no runtime dependencies.
- Run `npm install --no-save playwright && node tests/check.cjs` after every change, then look at the demo at 390 px and desktop width.
- The version lives in `SKILL.md`, `.claude-plugin/` and `.codex-plugin/`. Change all of them together.
