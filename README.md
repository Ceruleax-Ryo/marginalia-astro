# Marginalia

An Astro journal template for long-form essays, reading notes, and interactive figures.

[Live demo](https://ceruleax-ryo.github.io/marginalia-astro/) · [Use this template](https://github.com/Ceruleax-Ryo/marginalia-astro/generate) · [Writing guide](docs/writing.md) · [Deployment](docs/deployment.md)

<a href="https://ceruleax-ryo.github.io/marginalia-astro/contents/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/reader-dark.png">
    <img src="docs/images/reader-light.png" alt="Marginalia’s article reader with the chapter sidebar open on the left and a reading progress scale on the right." width="100%">
  </picture>
</a>

Read [*The last line on the page*](https://ceruleax-ryo.github.io/marginalia-astro/en/last-line/) or [*A pencil in the margin*](https://ceruleax-ryo.github.io/marginalia-astro/en/margin/).

## Reading in Marginalia

Chapter links sit in the margin on wide screens and fold into a drawer on phones. Readers can open a footnote in place, adjust the type size, or press `/` to search across essays. Bookmarks stay on the device.

Astro builds each post to static HTML. Fonts ship with the site, search runs in the browser, and the text, chapter links, and footnotes work without JavaScript. The search index holds every post's full text and downloads once, which stays quick into the low hundreds of posts.

Open [Contents](https://ceruleax-ryo.github.io/marginalia-astro/contents/) to see all posts, browse by [subject](https://ceruleax-ryo.github.io/marginalia-astro/subjects/), or find a year in the [archive](https://ceruleax-ryo.github.io/marginalia-astro/archive/). Language and subject filters appear only when there is more than one choice.

Subscribe to the [English RSS feed](https://ceruleax-ryo.github.io/marginalia-astro/en/rss.xml). Bilingual journals publish separate feeds for each language.

## Start a journal

[Create a repository](https://github.com/Ceruleax-Ryo/marginalia-astro/generate), clone it, and open the project directory. Use Node.js 24.16 or a later 24.x release with npm.

```sh
npm ci
npm run dev
```

Open the address printed by Astro. Set your title, byline, and introduction in [`src/site.ts`](src/site.ts), or copy [`.env.example`](.env.example) to `.env.local` and set them there. Replace the [four sample posts](src/content/posts/en) whenever you're ready.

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

Second-level headings become chapter links. The [writing guide](docs/writing.md) covers footnotes, translations, and drafts.

For an interactive figure, try the slider in [*The space between letters*](https://ceruleax-ryo.github.io/marginalia-astro/en/spacing/). The [MDX source](src/content/posts/en/spacing.mdx) shows how to place a working example between two paragraphs.

## Publish

```sh
npm run build
npm run verify
npm run preview
```

Set `SITE_URL` to your public origin before building to enable RSS, canonical links, the sitemap, and social preview cards. Serve the contents of `dist/` on any static host. To publish a copy on GitHub Pages, [enable the workflow for your repository](docs/deployment.md#github-pages-project-site). The [deployment guide](docs/deployment.md) also covers custom domains and 1Panel.

## Design notes

Marginalia’s design is a tribute to Dan Hollick’s [*Making Software*](https://makingsoftware.com/). You can see its influence in the numbered sections, the fine blue rules, and the way a diagram can carry part of an explanation.

The [cover illustration](src/components/Dipole.astro) traces the field of a magnetic dipole. A [short projection function](src/dipole.ts) turns the field equation into curves, and CSS moves a dot along each one.

See [Contributing](CONTRIBUTING.md) for local checks and browser tests.

## License

[MIT](LICENSE) © 2026 Ceruleax Ryo. The license covers the template, documentation, and sample essays. [Newsreader](public/fonts/Newsreader-OFL.txt) and [Departure Mono](public/fonts/DepartureMono-OFL.txt) are distributed under the SIL Open Font License.
