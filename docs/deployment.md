# Configuration and deployment

[Home](../README.md) · [Writing guide](writing.md)

## Site settings

Edit [`src/site.ts`](../src/site.ts) or copy [`.env.example`](../.env.example) to `.env.local`. Restart the development server after changing environment variables.

| Variable | Default | Effect |
| --- | --- | --- |
| `SITE_NAME` | `Marginalia` | Name in the header, footer, and browser tab |
| `SITE_OWNER` | `Alex Chen` | Author profile, byline, and citations |
| `SITE_SUBTITLE_EN` | Site introduction | English text on the cover and contents page |
| `SITE_ABOUT_EN` | Author profile | English paragraph on the About page |
| `SITE_SUBTITLE`, `SITE_ABOUT` | Chinese translations | Optional text for the Chinese interface |
| `SITE_URL` | Unset | Public origin used for canonical links, RSS feeds, the sitemap, and social preview cards |
| `BASE_PATH` | `/` | Path where the site is served, including both slashes |
| `LOCAL_POSTS` | `false` | Use [local writing](writing.md#keeping-personal-writing-separate) instead of the samples |

## Feeds, sitemap, and missing pages

Set `SITE_URL` to the public origin, such as `https://example.org`. Put any project prefix in `BASE_PATH`. Without a public origin, production builds omit the feeds and subscription links.

Each language with published posts gets its own feed at `en/rss.xml` or `zh/rss.xml` under the site base. The shorter `rss.xml` path serves the English feed when available, otherwise the Chinese feed. Each item includes the post’s title, permanent URL, publication date, and abstract or opening excerpt. Readers can subscribe from the footer or use feed discovery in the page head.

The build also writes `sitemap.xml` and a `robots.txt` that points to it. Crawlers read `robots.txt` at the domain root, so a subdirectory deployment needs the host’s root file to advertise its sitemap. The device-local Saved page carries `noindex` and stays out of the sitemap.

With `SITE_URL` set, article pages include `BlogPosting` structured data. Open Graph and Twitter Card tags use the site’s preview card, `public/og.png`. Share a post link in a chat app or on a social network to see it. Regenerate the card after changing the cover drawing or its colors with `npm run og`.

The build includes `404.html`. On a custom host, serve it for missing paths with HTTP status 404 and keep the requested URL in the address bar. The page links to Contents and the three latest posts. Press `/` to search.

## Visual details

The [cover](../src/components/Dipole.astro) shows a magnetic dipole. At build time, [the projection](../src/dipole.ts) turns field lines of the form `r = L sin² θ` into SVG paths. Dots indicate the direction of the field. Their speed is illustrative.

Readers can pause the animation for the rest of the tab session. It starts paused when the reader prefers reduced motion. Without JavaScript, the same drawing appears as a still.

Edit [theme colors](../src/styles/theme.css), [cover layout](../src/styles/cover.css), [dipole styles](../src/styles/dipole.css), and [reading styles](../src/styles/reading.css) independently.

## Build and check

```sh
npm ci
npm run build
npm run verify
npm run preview
```

The verifier checks the generated navigation, search paths, canonical links, language metadata, social preview tags, and the sitemap. The [CI workflow](../.github/workflows/ci.yml) tests both root and subdirectory builds.

### Custom domain

```dotenv
SITE_URL=https://example.org
BASE_PATH=/
```

Replace the example origin before building, then serve the contents of `dist/` from your host's document root.

### GitHub Pages project site

The [live demo](https://ceruleax-ryo.github.io/marginalia-astro/) updates after all checks pass on `main`. Copies of the template run the same checks with publishing disabled.

1. In **Settings → Pages**, choose **GitHub Actions** as the source.
2. In the [workflow](../.github/workflows/ci.yml), replace `Ceruleax-Ryo/marginalia-astro` in the upload condition with your repository's `owner/name`. Adjust the branch if needed.
3. Push the change to your publishing branch. Once the workflow finishes, open `https://your-name.github.io/your-repository/`.

The workflow derives `SITE_URL` from the repository owner and `BASE_PATH` from the repository name. For a custom domain, set both values explicitly in the subdirectory build step. Include the project prefix in any root-relative links you write by hand.
