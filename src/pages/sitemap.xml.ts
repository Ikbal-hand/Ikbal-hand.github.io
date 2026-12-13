import type { APIRoute } from 'astro';
import { getProjects, getResearchList, getPosts, getSiteSettings, getCatalogItems } from '../lib/cms';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const [settings, projects, researchList, posts, catalogItems] = await Promise.all([
    getSiteSettings(),
    getProjects(),
    getResearchList(),
    getPosts(),
    getCatalogItems(),
  ]);

  const baseUrl = (
    settings.siteUrl ||
    site?.toString() ||
    'https://ikbalhandini.vercel.app'
  ).replace(/\/$/, '');

  const today = new Date().toISOString().split('T')[0];

  const entries: Array<{ loc: string; lastmod: string; priority: string }> = [
    { loc: `${baseUrl}/`, lastmod: today, priority: '1.0' },
    { loc: `${baseUrl}/projects`, lastmod: today, priority: '0.8' },
    { loc: `${baseUrl}/store`, lastmod: today, priority: '0.9' },
    { loc: `${baseUrl}/writing`, lastmod: today, priority: '0.8' },
    ...projects.map((p) => ({
      loc: `${baseUrl}/projects/${p.slug}`,
      lastmod: today,
      priority: '0.8',
    })),
    ...catalogItems.map((c) => ({
      loc: `${baseUrl}/store/${c.slug}`,
      lastmod: today,
      priority: '0.8',
    })),
    ...researchList.map((r) => ({
      loc: `${baseUrl}/research/${r.slug}`,
      lastmod: today,
      priority: '0.8',
    })),
    ...posts.map((post) => ({
      loc: `${baseUrl}/writing/${post.slug}`,
      lastmod: post.publishedDate || today,
      priority: '0.7',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
