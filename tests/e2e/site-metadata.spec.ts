import { expect, test } from '@playwright/test';

test('robots.txt allows crawling and advertises the sitemap', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  const body = await response.text();
  expect(body).toContain('User-Agent: *');
  expect(body).toContain('Allow: /');
  expect(body).toContain('Sitemap: https://ui.cescovalle.com/sitemap.xml');
});

test('sitemap.xml lists only pages that respond successfully', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('xml');
  const body = await response.text();
  const locations = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(locations).toHaveLength(15);
  expect(locations).toContain('https://ui.cescovalle.com/components/base/use-hydrated');
  for (const location of locations) {
    const url = new URL(location);
    expect(url.origin).toBe('https://ui.cescovalle.com');
    const page = await request.get(url.pathname);
    expect(page.status(), url.pathname).toBe(200);
  }
});
