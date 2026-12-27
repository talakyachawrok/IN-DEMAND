import { MetadataRoute } from 'next';
import { DEFAULT_CATEGORIES } from '@/lib/constants';
import { getSiteUrl } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const staticRoutes = [
    '',
    '/shop',
    '/trending',
    '/best-sellers',
    '/new-arrivals',
    '/track-order',
    '/about',
    '/contact',
    '/faq',
    '/shipping-policy',
    '/refund-policy',
    '/privacy-policy',
    '/terms',
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: route === '' ? 1 : 0.7,
    })),
    ...DEFAULT_CATEGORIES.map((cat) => ({
      url: `${baseUrl}/category/${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
