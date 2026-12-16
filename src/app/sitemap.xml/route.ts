import { NextResponse } from 'next/server';

/**
 * Dynamic sitemap for Google Search Engine optimization.
 * Helps Abhishek's app rank higher on Google.
 */
export async function GET() {
  const baseUrl = 'https://asnap.vercel.app';
  
  const content = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/login</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${baseUrl}/signup</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>`.trim();

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'application/xml',
    },
  });
}
