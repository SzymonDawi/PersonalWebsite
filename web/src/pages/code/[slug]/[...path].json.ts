// Pre-built, syntax-highlighted files for each project's code browser.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { fileHtml, listFiles, type RepoSource } from '../../../lib/github';

export const getStaticPaths: GetStaticPaths = async () => {
  const paths = [];
  for (const project of await getCollection('projects')) {
    for (const chapter of project.data.chapters) {
      for (const block of chapter.blocks) {
        if (block.discriminant !== 'github') continue;
        const src: RepoSource = block.value;
        for (const path of await listFiles(src)) {
          paths.push({ params: { slug: project.id, path }, props: { src, path } });
        }
      }
    }
  }
  return paths;
};

export const GET: APIRoute = async ({ props }) => {
  const { src, path } = props as { src: RepoSource; path: string };
  return new Response(JSON.stringify({ html: await fileHtml(src, path) }), {
    headers: { 'content-type': 'application/json' },
  });
};
