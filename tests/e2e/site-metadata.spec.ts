import { expect, test } from '@playwright/test';

import { componentBases, componentNames } from '../../app/components/_docs/route-lists';

test('home and forms display branded titles', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Component Registry · Cesco UI');
  await page.goto('/forms');
  await expect(page).toHaveTitle('Forms · Cesco UI');
});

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
  expect(locations).toHaveLength(3 + componentBases.length * componentNames.length);
  expect(locations).toContain('https://ui.cescovalle.com/components/base/use-hydrated');
  for (const location of locations) {
    const url = new URL(location);
    expect(url.origin).toBe('https://ui.cescovalle.com');
    const page = await request.get(url.pathname);
    expect(page.status(), url.pathname).toBe(200);
  }
});
