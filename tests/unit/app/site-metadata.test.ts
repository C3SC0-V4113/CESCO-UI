import { describe, expect, it, vi } from 'vitest';

import { componentDocs } from '@/app/components/_docs';
import { generateComponentParams } from '@/app/components/_docs/routes';
import { metadata } from '@/app/layout';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'geist' }),
  Geist_Mono: () => ({ variable: 'geist-mono' }),
}));

describe('site metadata', () => {
  it('sets the canonical base and title template', () => {
    expect(metadata.metadataBase).toEqual(new URL('https://ui.cescovalle.com/'));
    expect(metadata.title).toEqual({ default: 'Cesco UI', template: '%s · Cesco UI' });
    expect(metadata.description).toBe(
      'Accessible shadcn components for Base UI, Radix and React Aria.'
    );
  });

  it('allows crawlers and points them to the canonical sitemap', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://ui.cescovalle.com/sitemap.xml',
    });
  });

  it('lists each public page and generated docs route exactly once', () => {
    const urls = sitemap().map(({ url }) => url);
    const expectedDocs = ['base', 'radix', 'aria'].flatMap((base) =>
      [
        'money-field',
        'multi-select',
        'number-field',
        'password-input',
        'phone-input',
        'use-hydrated',
      ].map((name) => `https://ui.cescovalle.com/components/${base}/${name}`)
    );
    expect(urls).toHaveLength(21);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.sort()).toEqual(
      [
        'https://ui.cescovalle.com/',
        'https://ui.cescovalle.com/forms',
        'https://ui.cescovalle.com/components',
        ...expectedDocs,
      ].sort()
    );
    expect(generateComponentParams().every(({ name }) => Object.hasOwn(componentDocs, name))).toBe(
      true
    );
  });
});
