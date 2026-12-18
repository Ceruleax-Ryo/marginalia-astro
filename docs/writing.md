# Writing in Marginalia

[Home](../README.md) · [Configuration and deployment](deployment.md)

## Posts and permalinks

An article at `src/content/posts/en/field-notes.md` is published at `/en/field-notes/`. Use lowercase letters, digits, and hyphens in the filename. Renaming it changes both the URL and the key used for bookmarks.

| Field | Purpose |
| --- | --- |
| `number` | Required. A unique positive integer printed on the article. |
| `date` | Required. Use `YYYY-MM-DD`. Newer posts appear first, with higher numbers first on the same day. |
| `title` | Required. Quote titles that contain a colon. |
| `abstract` | A short introduction for the article and its listing. |
| `category` | Defaults to `Essay`. Add your own categories or use `Design` and `Technology`. |
| `keywords` | Additional search terms in a single string. |
| `draft` | Set to `true` to omit the article from pages, listings, and search. |
| `translationOf` | The original post’s content ID, without its extension. |

The [content schema](../src/content.config.ts) checks frontmatter at build time. Drafts committed to a public repository are still visible in its source.

## Subjects

The Subjects index groups published posts by `category`, using the same labels as the Contents filters. For example, `category: Field Notes` creates `subjects/field-notes/`. Each language edition counts as a separate post. A subject disappears when its last published post is removed or marked as a draft.

Edit the introductions in [`src/subjects.ts`](../src/subjects.ts) to give a subject its own description. New categories get a short default introduction. Keep category spelling consistent so each name has a distinct URL.

## Chapters, notes, and figures

Use `##` for a chapter. A footnote marker such as `[^paper]` links to a definition at the end of the post.

```md
The imprint survived the eraser.[^paper]

[^paper]: The paper was thin enough to hold the impression of the pencil.
```

For a figure with a working slider, use an `.mdx` file and put the following after the frontmatter.

```mdx
import Spacing from '../../../components/Spacing.astro'

<Spacing />
```

The [sample essay](../src/content/posts/en/spacing.mdx) pairs the figure with a code example. The article and its chapter links remain readable without JavaScript.

## Optional translations

English is the default interface language. Readers can select Chinese or follow their browser’s language from the globe menu. Changing the interface leaves the article in its original language.

The interface ships in English in the HTML and switches as soon as the page’s scripts load, so a saved preference appears almost immediately. Without JavaScript, or on a first visit from a browser set to Chinese, the interface stays in English; article text always stays in its own language. A static site cannot ask the server for the reader’s language.

To publish a Chinese edition of `en/field-notes`, create `src/content/posts/zh/field-notes.md`. Give it a new number and add `translationOf: en/field-notes` to that edition only. Once both editions are published, Marginalia generates reciprocal links and `hreflang` metadata. Each edition has its own URL and bookmark.

## Keeping personal writing separate

Set `LOCAL_POSTS=true` in `.env.local` to read only from `src/content/local/`. Use the same `en/` and `zh/` directories there. Both the local content directory and the environment file are ignored by Git, so back them up separately.

Published posts still appear in the generated HTML and full-text search index. Supply the local files to any machine that builds your personal site.
