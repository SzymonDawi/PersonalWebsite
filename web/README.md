# Personal website (v4)

Astro + Svelte, with content edited in Keystatic. Builds to plain static files, so it can be hosted for free.

## Run it

Needs Node 22.12 or newer.

```shell
npm install
npm run dev
```

- Site: http://127.0.0.1:4321
- Content editor: http://127.0.0.1:4321/keystatic

## Edit content

Open `/keystatic` while `npm run dev` is running. Saving writes YAML files under `src/content/` and images under `src/assets/`. Commit and push those files, and the host rebuilds the live site.

| In the editor | Files |
|---|---|
| Hello page | `src/content/site/home.yaml` |
| Work | `src/content/site/work.yaml` |
| Projects (including case studies) | `src/content/projects/*.yaml` |
| Art | `src/content/art/*.yaml` |

Art shows in **Order** (lowest first). Case studies are built from **Chapters**, each a list of blocks: paragraphs, images, Figma embeds, a colour palette, or a GitHub code browser. Paragraphs and "half" width blocks sit two to a row on wide screens.

The editor only runs locally (`npm run dev`). To edit from anywhere, switch `storage` in `keystatic.config.ts` to GitHub mode and add a server adapter; see https://keystatic.com/docs/github-mode.

## Build and deploy

```shell
npm run build    # outputs dist/
npm run preview  # serve dist/ locally
```

Any static host works. For Cloudflare Pages, Netlify or Vercel:

- Root directory: `web`
- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22 or newer
- Optional: a `GITHUB_TOKEN` environment variable, if builds hit GitHub's rate limit

The GitHub code browser fetches the repository at build time, caches it in `node_modules/.cache/github`, and pre-renders each file, so visitors never call GitHub.

## Pages

| URL | What it is |
|---|---|
| `/` | The hello page with the three pillars |
| `/projects`, `/art`, `/work` | Same page with that pillar open. Opening and closing pillars updates the URL without reloading. |
| `/projects/<slug>` | A project's case study |

Decorative motion follows the visitor's "reduce motion" system setting.

## Importing from the old site

`npm run import-content` pulls content and original images from the old Wagtail API. It overwrites the imported entries, so it's only for the first migration.
