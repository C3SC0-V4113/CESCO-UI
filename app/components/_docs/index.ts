import type { ComponentDocsPage } from './types';

export const componentDocs = {
  'money-field': () => import('./money-field').then((module) => module.MoneyFieldDocsPage),
  'confirm-dialog': () => import('./confirm-dialog').then((module) => module.ConfirmDialogDocsPage),
  'copy-button': () => import('./copy-button').then((module) => module.CopyButtonDocsPage),
  'file-dropzone': () => import('./file-dropzone').then((module) => module.FileDropzoneDocsPage),
  'label-picker': () => import('./label-picker').then((module) => module.LabelPickerDocsPage),
  'multi-select': () => import('./multi-select').then((module) => module.MultiSelectDocsPage),
  'number-field': () => import('./number-field').then((module) => module.NumberFieldDocsPage),
  'date-picker': () => import('./date-picker').then((module) => module.DatePickerDocsPage),
  'rich-text-editor': () =>
    import('./rich-text-editor').then((module) => module.RichTextEditorDocsPage),
  'date-range-picker': () =>
    import('./date-range-picker').then((module) => module.DateRangePickerDocsPage),
  'password-input': () => import('./password-input').then((module) => module.PasswordInputDocsPage),
  'phone-input': () => import('./phone-input').then((module) => module.PhoneInputDocsPage),
  toggletip: () => import('./toggletip').then((module) => module.ToggletipDocsPage),
  'truncated-text': () => import('./truncated-text').then((module) => module.TruncatedTextDocsPage),
  'use-media-query': () =>
    import('./use-media-query').then((module) => module.UseMediaQueryDocsPage),
  'use-hydrated': () => import('./use-hydrated').then((module) => module.UseHydratedDocsPage),
} satisfies Record<string, () => Promise<ComponentDocsPage>>;

export type ComponentName = keyof typeof componentDocs;

export function isComponentName(name: string): name is ComponentName {
  return Object.hasOwn(componentDocs, name);
}
