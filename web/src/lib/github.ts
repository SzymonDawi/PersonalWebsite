// Fetches a repository's files at build time so the code browser is fully
// static. Responses are cached on disk, so rebuilding doesn't hit GitHub's
// unauthenticated limit (60 API calls an hour). Set GITHUB_TOKEN to raise it.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createHighlighter, type Highlighter } from 'shiki';

export interface RepoSource {
  owner: string;
  repo: string;
  ref: string;
  include: string[];
}

const CACHE = new URL('../../node_modules/.cache/github/', import.meta.url);
const MAX_BYTES = 120_000;
const TEXT = /\.(md|txt|py|ts|tsx|js|jsx|mjs|cjs|css|scss|html|json|ya?ml|toml|graphql|sh|cfg|ini|astro|svelte)$|(^|\/)(Dockerfile|Makefile|\.gitignore)$/i;

const LANG: Record<string, string> = {
  md: 'markdown', py: 'python', ts: 'typescript', tsx: 'tsx', js: 'javascript', jsx: 'jsx', mjs: 'javascript',
  cjs: 'javascript', css: 'css', scss: 'scss', html: 'html', json: 'json', yml: 'yaml', yaml: 'yaml', toml: 'toml',
  graphql: 'graphql', sh: 'bash', astro: 'astro', svelte: 'svelte',
};

async function cached(key: string, load: () => Promise<string>): Promise<string> {
  const file = new URL(createHash('sha1').update(key).digest('hex'), CACHE);
  try {
    return await readFile(file, 'utf8');
  } catch {
    const body = await load();
    await mkdir(CACHE, { recursive: true });
    await writeFile(file, body);
    return body;
  }
}

async function get(url: string, raw = false): Promise<string> {
  const headers: Record<string, string> = { 'user-agent': 'personal-website-build' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  if (!raw) headers.accept = 'application/vnd.github+json';
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`);
  return res.text();
}

const included = (path: string, include: string[]) =>
  include.some((p) => path === p || path.startsWith(p.replace(/\/$/, '') + '/'));

/** Text files in the included folders, sorted like a file explorer. */
export async function listFiles(src: RepoSource): Promise<string[]> {
  const key = `tree:${src.owner}/${src.repo}@${src.ref}`;
  const body = await cached(key, () =>
    get(`https://api.github.com/repos/${src.owner}/${src.repo}/git/trees/${src.ref}?recursive=1`),
  );
  const tree: { path: string; type: string; size?: number }[] = JSON.parse(body).tree;
  return tree
    .filter((n) => n.type === 'blob' && included(n.path, src.include) && TEXT.test(n.path) && (n.size ?? 0) <= MAX_BYTES)
    .map((n) => n.path)
    .sort((a, b) => {
      const da = a.split('/'), db = b.split('/');
      for (let i = 0; i < Math.min(da.length, db.length); i++) {
        if (da[i] === db[i]) continue;
        const aDir = i < da.length - 1, bDir = i < db.length - 1;
        if (aDir !== bDir) return aDir ? -1 : 1; // folders before files
        return da[i].localeCompare(db[i]);
      }
      return da.length - db.length;
    });
}

/** One file as highlighted HTML. */
export async function fileHtml(src: RepoSource, path: string): Promise<string> {
  const code = await cached(`raw:${src.owner}/${src.repo}@${src.ref}:${path}`, () =>
    get(`https://raw.githubusercontent.com/${src.owner}/${src.repo}/${src.ref}/${path.split('/').map(encodeURIComponent).join('/')}`, true),
  );
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  const lang = LANG[ext] ?? 'text';
  const hl = await highlighter();
  if (lang !== 'text' && !hl.getLoadedLanguages().includes(lang)) await hl.loadLanguage(lang as never);
  return hl.codeToHtml(code, { lang, theme: 'github-light' });
}

// One highlighter for the whole build; languages load as they're needed.
let shared: Promise<Highlighter> | undefined;
const highlighter = () => (shared ??= createHighlighter({ themes: ['github-light'], langs: [] }));

export const repoUrl = (src: RepoSource) => `https://github.com/${src.owner}/${src.repo}/tree/${src.ref}`;
