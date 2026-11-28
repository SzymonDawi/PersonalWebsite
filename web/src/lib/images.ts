import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

export interface Pic {
  src: string;
  srcset: string;
  width: number;
  height: number;
}

/** Responsive WebP versions of an image, for use inside Svelte components. */
export async function pic(image: ImageMetadata, width: number, widths?: number[]): Promise<Pic> {
  const w = Math.min(width, image.width);
  const out = await getImage({
    src: image,
    width: w,
    format: 'webp',
    widths: (widths ?? [Math.round(w / 2), w]).filter((x) => x <= image.width),
  });
  return { src: out.src, srcset: out.srcSet.attribute, width: w, height: Math.round((image.height / image.width) * w) };
}
