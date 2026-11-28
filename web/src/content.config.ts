import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const width = z.enum(['half', 'full']).default('full');

const art = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/art' }),
  schema: ({ image }) => z.object({ title: z.string(), order: z.number().default(500), image: image() }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      year: z.number().nullable().optional(),
      summary: z.string().default(''),
      listImage: image(),
      heroImages: z.array(z.object({ image: image(), alt: z.string() })).default([]),
      purposeLead: z.string().default(''),
      purposeBody: z.string().default(''),
      learned: z.array(z.string()).default([]),
      chapters: z
        .array(
          z.object({
            title: z.string(),
            accent: z.enum(['pink', 'yellow', 'blue']).default('pink'),
            blocks: z.array(
              z.discriminatedUnion('discriminant', [
                z.object({ discriminant: z.literal('text'), value: z.object({ body: z.string() }) }),
                z.object({
                  discriminant: z.literal('image'),
                  value: z.object({ image: image(), alt: z.string(), width }),
                }),
                z.object({
                  discriminant: z.literal('figma'),
                  value: z.object({ label: z.string(), url: z.url(), width }),
                }),
                z.object({
                  discriminant: z.literal('claude'),
                  value: z.object({
                    label: z.string(),
                    embed: z.string().min(1),
                    height: z.number().default(600),
                    width,
                    previews: z.array(z.object({ image: image(), caption: z.string() })).default([]),
                  }),
                }),
                z.object({
                  discriminant: z.literal('palette'),
                  value: z.object({ colors: z.array(z.object({ name: z.string(), hex: z.string() })) }),
                }),
                z.object({
                  discriminant: z.literal('github'),
                  value: z.object({ owner: z.string(), repo: z.string(), ref: z.string(), include: z.array(z.string()) }),
                }),
              ]),
            ),
          }),
        )
        .default([]),
    }),
});

// Single files, each exposed as a one-entry collection.
const home = defineCollection({
  loader: glob({ pattern: 'home.yaml', base: './src/content/site' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      greeting: z.string(),
      intro: z.string(),
      portrait: image(),
      links: z.array(z.object({ label: z.string(), url: z.url(), icon: z.enum(['github', 'linkedin', 'instagram']) })),
    }),
});

const work = defineCollection({
  loader: glob({ pattern: 'work.yaml', base: './src/content/site' }),
  schema: ({ image }) =>
    z.object({
      intro: z.string(),
      jobs: z.array(
        z.object({
          employer: z.string(),
          roles: z.array(
            z.object({
              title: z.string(),
              period: z.string(),
              achievements: z.array(z.string()),
              clientProjects: z.array(z.object({ label: z.string(), link: z.url(), image: image() })).default([]),
            }),
          ),
        }),
      ),
    }),
});

export const collections = { art, projects, home, work };
