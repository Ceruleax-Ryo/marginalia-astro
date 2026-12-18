# Contributing to Marginalia

Small, focused changes are welcome. For a bug report, include the steps to reproduce it, what you expected, and what happened. For layout issues, include the browser and viewport width.

## Local setup

Use the Node.js version in [`.nvmrc`](.nvmrc). Run `npm ci` and `npm run dev` from the project root. Keep personal articles in the [ignored local collection](docs/writing.md#keeping-personal-writing-separate).

On Windows, some paths — for example folders under OneDrive — deny the folder probing behind Vite’s optional dependency prebundling, so `astro.config.mjs` disables it there. Static builds are unaffected.

## Before opening a pull request

```sh
npm run format:check
npm run lint
npm run check
npm test
npm run build
npm run verify
npm run test:browser
```

Install the test browser once with `npx playwright install chromium`. To use an existing Chrome installation, set `PLAYWRIGHT_CHANNEL=chrome`. Browser tests build a temporary site from [fixtures](tests/fixtures) under `/journal/` and leave your published files alone.

- Use `npm run format` to apply Prettier. It skips article content.
- Keep prose, comments, and documentation in English. Add optional Chinese interface strings to [the locale file](src/locales/zh.mjs).
- Keep Markdown heading IDs available to authors. Prefix interface IDs with `ui` followed by a capital letter, as in `uiFind`.
- Cover parsing and search changes in [unit tests](tests/unit). Add browser cases for behavior that depends on layout, focus, or storage.

## Dependency pins

`@astrojs/markdown-remark` is pinned to the exact version Astro uses internally, so the rehype plugin in `astro.config.mjs` runs inside Astro’s own Markdown pipeline. After upgrading Astro, run `npm ls @astrojs/markdown-remark` and repin it to the single version that appears. A duplicate copy fails silently, skipping article metadata in search and word counts.

Describe the visible change and how you verified it. Include before and after screenshots for visual work, ideally in both color schemes.
