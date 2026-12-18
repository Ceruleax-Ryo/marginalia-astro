import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const posts = defineCollection({
  loader: glob({
    base: import.meta.env.LOCAL_POSTS === 'true' ? './src/content/local' : './src/content/posts',
    pattern: '**/*.{md,mdx}',
  }),
  schema: z.object({
    number: z.number().int().positive(),
    title: z.string().trim().min(1),
    date: z.coerce.date(),
    abstract: z.string().optional(),
    category: z.string().trim().min(1).default('Essay'),
    keywords: z.string().optional(),
    translationOf: z
      .string()
      .trim()
      .regex(/^(zh|en)\/[a-z0-9-]+$/)
      .optional(),
    draft: z.boolean().default(false),
  }),
})
export const collections = { posts }
