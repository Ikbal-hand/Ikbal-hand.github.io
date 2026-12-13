import type { APIRoute } from 'astro';
import { getSiteSettings } from '../lib/cms';

export const GET: APIRoute = async ({ site }) => {
  const settings = await getSiteSettings();
  const baseUrl = (
    settings.siteUrl ||
    site?.toString() ||
    'https://ikbalhandini.vercel.app'
  ).replace(/\/$/, '');

  const body = `User-agent: *
Allow: /
Disallow: /keystatic
Disallow: /api/keystatic

Sitemap: ${baseUrl}/sitemap.xml
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
