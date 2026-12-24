import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://dhikrly.com';
  const lastModified = new Date();

  const publicRoutes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
    { path: '', priority: 1.0, changeFrequency: 'daily' },
    { path: '/today', priority: 0.9, changeFrequency: 'daily' },
    { path: '/salah', priority: 0.9, changeFrequency: 'daily' },
    { path: '/quran', priority: 0.9, changeFrequency: 'daily' },
    { path: '/adhkar', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/tasbeeh', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/qibla', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/zakat', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/halal', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/qada', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/ramadan', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/masjids', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/ambient', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/insights', priority: 0.7, changeFrequency: 'weekly' },
    { path: '/names', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/tadabbur', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/sunnah', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/books', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/umrah', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/pro', priority: 0.7, changeFrequency: 'weekly' },
    { path: '/download', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/changelog', priority: 0.5, changeFrequency: 'weekly' },
    { path: '/privacy-policy', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/contact', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/careers', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/tech', priority: 0.5, changeFrequency: 'monthly' },
  ];

  return publicRoutes.map(({ path, priority, changeFrequency }) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}

