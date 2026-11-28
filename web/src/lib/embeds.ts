// Claude artifact embeds. Keystatic stores whatever was pasted: either the
// iframe code from the artifact's "Get embed code" button, or just its link.

const CLAUDE_HOSTS = ['claude.ai', 'claude.site'];

/** The iframe address from pasted embed code or a plain link. Fails the build on anything else. */
export function claudeEmbedSrc(pasted: string): string {
  const text = pasted.trim();
  const fromIframe = /<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i.exec(text)?.[1];
  const raw = (fromIframe ?? text).replaceAll('&amp;', '&');
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`Claude artifact block: couldn't find a link in "${text.slice(0, 80)}"`);
  }
  const host = url.hostname.replace(/^www\./, '');
  if (url.protocol !== 'https:' || !CLAUDE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
    throw new Error(`Claude artifact block: ${url.href} isn't a Claude artifact link`);
  }
  return url.href;
}

/**
 * Only published artifacts can be shown inside another site. A link copied from
 * the address bar of your own claude.ai (e.g. claude.ai/artifact/…) opens the
 * app, which Claude refuses to load in a frame, so those become a plain link.
 */
export function claudeCanEmbed(src: string): boolean {
  const { hostname, pathname } = new URL(src);
  return hostname.endsWith('claude.site') || pathname.includes('/public/') || /\/embed\/?$/.test(pathname);
}

/** The normal page for an embedded artifact, for the "Open in Claude" link. */
export const claudePageUrl = (src: string) => src.replace(/\/embed\/?(\?.*)?$/, '');
