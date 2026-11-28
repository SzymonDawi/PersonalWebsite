// One-off import of the content from the old Wagtail site into Keystatic files.
// Usage: npm run import-content
// Reads the public GraphQL API with the same queries the old frontend used,
// downloads the original images, and writes YAML entries under src/content.
// Running it again overwrites the imported entries, so only use it before you
// start editing content in Keystatic.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, extname } from 'node:path';
import { stringify } from 'yaml';

const API = 'https://personalwebsitewagtailprod.onrender.com/api/graphql/';
const MEDIA = 'https://wagtail-media-szymon.s3.amazonaws.com/media';
const root = new URL('../', import.meta.url);

const QUERY = `{
  home { greeting description links { label url icon_slug } image { rendition(max: "500x500") { url } } }
  art { slug title image { rendition(max: "400x400") { url } } }
  projects { slug title year list_view_image { rendition(max: "1217x783") { url } } }
  about_me { jobs { employer roles { job_title work_period achievements
    projects { label link image { rendition(max: "200x200") { url } } } } } }
}`;

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

async function exists(url) {
  try { await access(url); return true; } catch { return false; }
}

// Wagtail renditions look like media/images/<stem>.<filter>.<ext>; the
// untouched upload lives at media/original_images/<stem>.<ext>.
async function download(renditionUrl, destNoExt) {
  const file = renditionUrl.split('/').pop();
  const ext = extname(file);
  const stem = file.split('.')[0];
  const candidates = [`${MEDIA}/original_images/${stem}${ext}`, renditionUrl];
  for (const url of candidates) {
    const res = await fetch(url);
    if (!res.ok) continue;
    const dest = new URL(`${destNoExt}${ext.toLowerCase()}`, root);
    if (!(await exists(dest))) {
      await mkdir(dirname(dest.pathname), { recursive: true });
      await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    }
    return `${destNoExt}${ext.toLowerCase()}`;
  }
  throw new Error(`Could not download ${renditionUrl}`);
}

async function writeYaml(path, data) {
  const dest = new URL(path, root);
  await mkdir(dirname(dest.pathname), { recursive: true });
  await writeFile(dest, stringify(data, { lineWidth: 0 }));
}

// Paths stored in YAML are relative to the YAML file, which is how both
// Keystatic and Astro's image() schema expect them.
const rel = (fromYaml, assetPath) => {
  const depth = fromYaml.split('/').length - 1;
  return '../'.repeat(depth - 1) + assetPath.replace(/^src\//, '');
};

const res = await fetch(API, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: QUERY }),
});
const { data, errors } = await res.json();
if (errors) throw new Error(JSON.stringify(errors));

// Home
{
  const y = 'src/content/site/home.yaml';
  const portrait = await download(data.home.image.rendition.url, 'src/assets/site/portrait');
  await writeYaml(y, {
    name: 'Szymon Dawidowski',
    greeting: data.home.greeting,
    intro: 'I am a software and hardware engineer. This is where I keep my engineering projects and my art.',
    portrait: rel(y, portrait),
    links: data.home.links.map((l) => ({ label: l.label, url: l.url, icon: l.icon_slug.toLowerCase() })),
  });
}

// Art, in the order the old site showed it
for (const [i, a] of data.art.entries()) {
  const slug = slugify(a.title);
  const y = `src/content/art/${slug}.yaml`;
  // Keystatic keeps each collection item's images in a folder named after it.
  const img = await download(a.image.rendition.url, `src/assets/art/${slug}/image`);
  await writeYaml(y, { title: a.title, order: (i + 1) * 10, image: rel(y, img) });
  console.log('art', slug);
}

// Work
{
  const y = 'src/content/site/work.yaml';
  const jobs = [];
  for (const job of data.about_me.jobs) {
    const roles = [];
    for (const r of job.roles) {
      const clientProjects = [];
      for (const p of r.projects ?? []) {
        const img = await download(p.image.rendition.url, `src/assets/work/${slugify(p.label)}`);
        clientProjects.push({ label: p.label, link: p.link, image: rel(y, img) });
      }
      roles.push({ title: r.job_title, period: r.work_period, achievements: r.achievements, clientProjects });
    }
    jobs.push({ employer: job.employer, roles });
  }
  await writeYaml(y, {
    intro: 'I graduated in computer systems engineering from the University of Auckland in 2022, and have been building backends at Phantom since 2020.',
    jobs,
  });
}

// Projects: only the list fields. Case study bodies are written by hand.
for (const p of data.projects) {
  const y = `src/content/projects/${p.slug}.yaml`;
  if (await exists(new URL(y, root))) { console.log('project kept', p.slug); continue; }
  const img = await download(p.list_view_image.rendition.url, `src/assets/projects/${p.slug}/list`);
  await writeYaml(y, { title: p.title, year: Number(p.year), listImage: rel(y, img), summary: '', chapters: [] });
  console.log('project', p.slug);
}
console.log('done');
