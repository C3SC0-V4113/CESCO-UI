import type { ComponentDocsPage } from './types';

export const componentDocs = {
  'money-field': () => import('./money-field').then((module) => module.MoneyFieldDocsPage),
  'multi-select': () => import('./multi-select').then((module) => module.MultiSelectDocsPage),
  'number-field': () => import('./number-field').then((module) => module.NumberFieldDocsPage),
  'password-input': () => import('./password-input').then((module) => module.PasswordInputDocsPage),
  'phone-input': () => import('./phone-input').then((module) => module.PhoneInputDocsPage),
  'use-hydrated': () => import('./use-hydrated').then((module) => module.UseHydratedDocsPage),
} satisfies Record<string, () => Promise<ComponentDocsPage>>;

export type ComponentName = keyof typeof componentDocs;

export function isComponentName(name: string): name is ComponentName {
  return Object.hasOwn(componentDocs, name);
}
