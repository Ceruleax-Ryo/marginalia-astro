# Marginalia

An Astro journal for essays, reading notes, and small experiments in code.

[Live demo](https://ceruleax-ryo.github.io/marginalia-astro/) · [Use this template](https://github.com/Ceruleax-Ryo/marginalia-astro/generate) · [Writing guide](docs/writing.md) · [Configuration and deployment](docs/deployment.md) · [Contributing](CONTRIBUTING.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-dark.png">
  <img src="docs/images/cover-light.png" alt="The Marginalia home page, with a gradient descent illustration above the three most recent essays." width="100%">
</picture>

Each visit opens on one of six animated illustrations. Open an essay and the illustration gives way to a reading column, a chapter list, and a progress marker. Open a footnote without losing your place. Press `/` to search the entire journal.

Marginalia builds to static HTML. Fonts are served locally, search runs in the browser, and bookmarks stay on the reader’s device.

## Start a journal

Create a repository from the template and clone it. With Node.js 24.16 or a later 24.x release and npm installed, run the following in the project directory.

```sh
npm ci
npm run dev
```

Open the address printed by Astro. Edit [`src/site.ts`](src/site.ts) to set your journal title, byline, and introduction. The [four sample posts](src/content/posts/en) can be edited or removed.

## Write your first post

Save this as `src/content/posts/en/first-note.md`.

```md
---
number: 5
date: 2026-01-15
title: The folded corner
---

## A small habit

I can tell which books I borrowed from my father by the way the corners fold.
```

Second-level headings become chapter links. See [The last line on the page](src/content/posts/en/last-line.md) for footnotes or [The space between letters](src/content/posts/en/spacing.mdx) for an interactive MDX figure.

## Publish

```sh
npm run build
npm run verify
npm run preview
```

Deploy the contents of `dist/` to a static host. For a site under a project path, set `BASE_PATH` before building. The [deployment guide](docs/deployment.md) covers canonical URLs, GitHub Pages, and 1Panel.

## License

[MIT](LICENSE) © 2026 Ceruleax Ryo. The license covers the template, documentation, and sample essays. [Newsreader](public/fonts/Newsreader-OFL.txt) and [Departure Mono](public/fonts/DepartureMono-OFL.txt) are distributed under the SIL Open Font License.
