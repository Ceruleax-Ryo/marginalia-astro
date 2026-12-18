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
| `SITE_URL` | Unset | Public origin used to generate canonical links |
| `BASE_PATH` | `/` | Path where the site is served, including both slashes |
| `LOCAL_POSTS` | `false` | Use [local writing](writing.md#keeping-personal-writing-separate) instead of the samples |

## Visual details

The [cover component](../src/components/Plates.astro) pairs each drawing with a caption. Append `?fig=3` to the home page URL to preview the gradient descent illustration or `?fig=5` for rotary embedding. The controls let readers pause or advance the drawing. Animations start paused when reduced motion is enabled.

Edit [theme colors](../src/styles/theme.css), [cover layout](../src/styles/cover.css), and [reading styles](../src/styles/reading.css) independently.

## Build and check

```sh
npm ci
npm run build
npm run verify
npm run preview
```

The verifier checks the generated navigation, search paths, canonical links, and language metadata. The [CI workflow](../.github/workflows/ci.yml) tests both root and subdirectory builds. It does not publish the site.

### Custom domain or 1Panel

```dotenv
SITE_URL=https://example.org
BASE_PATH=/
```

Replace the example origin before building. Create a static site in 1Panel and upload the contents of `dist/` to its document root, preserving the directory structure. Keep the project source and environment files outside that directory.

### GitHub Pages project site

```dotenv
SITE_URL=https://your-name.github.io
BASE_PATH=/your-repository/
```

Set these values in the environment that builds your Pages artifact. Publish `dist/` with your Pages workflow. Include the project prefix in any root-relative links you write by hand.
