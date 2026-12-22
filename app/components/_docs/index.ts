import type { ComponentDocsPage } from './types';

export const componentDocs = {
  'multi-select': () => import('./multi-select').then((module) => module.MultiSelectDocsPage),
  'password-input': () => import('./password-input').then((module) => module.PasswordInputDocsPage),
  'phone-input': () => import('./phone-input').then((module) => module.PhoneInputDocsPage),
  'use-media-query': () =>
    import('./use-media-query').then((module) => module.UseMediaQueryDocsPage),
  'use-hydrated': () => import('./use-hydrated').then((module) => module.UseHydratedDocsPage),
} satisfies Record<string, () => Promise<ComponentDocsPage>>;

export type ComponentName = keyof typeof componentDocs;

export function isComponentName(name: string): name is ComponentName {
  return Object.hasOwn(componentDocs, name);
}
