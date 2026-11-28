import { getCollection, getEntry } from 'astro:content';
import { pic } from './images';
import type { ArtPiece, HomeData, ProjectCard, WorkData } from '../components/types';

/** Everything the pillars need, with images already resized. */
export async function loadPillars() {
  const homeEntry = await getEntry('home', 'home');
  const workEntry = await getEntry('work', 'work');
  if (!homeEntry || !workEntry) throw new Error('src/content/site/home.yaml and work.yaml are required');

  const h = homeEntry.data;
  const home: HomeData = {
    name: h.name,
    greeting: h.greeting,
    intro: h.intro,
    portrait: await pic(h.portrait, 344, [172, 344]),
    links: h.links,
  };

  const projects: ProjectCard[] = await Promise.all(
    (await getCollection('projects'))
      .sort((a, b) => (b.data.year ?? 0) - (a.data.year ?? 0))
      .map(async (p) => ({
        slug: p.id,
        title: p.data.title,
        year: p.data.year,
        summary: p.data.summary,
        image: await pic(p.data.listImage, 1200, [600, 900, 1200]),
      })),
  );

  const art: ArtPiece[] = await Promise.all(
    (await getCollection('art'))
      .sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title))
      .map(async (a) => ({
        title: a.data.title,
        image: await pic(a.data.image, 480, [240, 480]),
        full: await pic(a.data.image, 1600, [800, 1200, 1600]),
      })),
  );

  const w = workEntry.data;
  const work: WorkData = {
    intro: w.intro,
    jobs: await Promise.all(
      w.jobs.map(async (job) => ({
        employer: job.employer,
        roles: await Promise.all(
          job.roles.map(async (role) => ({
            ...role,
            clientProjects: await Promise.all(
              role.clientProjects.map(async (cp) => ({ ...cp, image: await pic(cp.image, 240, [120, 240]) })),
            ),
          })),
        ),
      })),
    ),
  };

  return { home, projects, art, work };
}
