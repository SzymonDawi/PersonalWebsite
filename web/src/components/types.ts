import type { Pic } from '../lib/images';

export type PillarId = 'projects' | 'art' | 'work';

export interface HomeData {
  name: string;
  greeting: string;
  intro: string;
  portrait: Pic;
  links: { label: string; url: string; icon: 'github' | 'linkedin' | 'instagram' }[];
}

export interface ProjectCard {
  slug: string;
  title: string;
  year?: number | null;
  summary: string;
  image: Pic;
}

export interface ArtPiece {
  title: string;
  image: Pic;
  /** Large version for the full-screen viewer. */
  full: Pic;
}

export interface WorkData {
  intro: string;
  jobs: {
    employer: string;
    roles: {
      title: string;
      period: string;
      achievements: string[];
      clientProjects: { label: string; link: string; image: Pic }[];
    }[];
  }[];
}
