import {
  legacyComponentRedirectSource,
  unknownComponentRoutePattern,
} from './app/components/_docs/route-lists';

import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      {
        source: legacyComponentRedirectSource(),
        destination: '/components/base/:name',
        permanent: true,
      },
    ];
  },
  // Workaround for opennextjs/opennextjs-cloudflare#1518: on workerd, rendering a
  // non-prerendered /components/<base>/<name> with Cache Components hangs the Worker and returns
  // 500. Rewrite unknown pairs to a path that matches no route so Next serves its normal 404.
  // The page's own notFound() checks stay as defence in depth. Remove once OpenNext fixes it.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: `/components/:pair(${unknownComponentRoutePattern()})`,
          destination: '/_not-found-route',
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // The CSP fixture proves label colors need no inline style. Only that route gets the header.
  async headers() {
    return [
      {
        source: '/e2e/label-picker-csp',
        headers: [{ key: 'Content-Security-Policy', value: "style-src 'self'" }],
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
