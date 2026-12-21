import { SITE_URL } from '@/app/_lib/site';
import { generateComponentParams } from '@/app/components/_docs/routes';

import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    '/forms',
    '/components',
    ...generateComponentParams().map(({ base, name }) => `/components/${base}/${name}`),
  ];

  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
