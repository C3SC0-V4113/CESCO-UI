import { lazy, type ComponentType } from 'react';

import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { confirmDialogApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  basic: {
    base: lazy(() => import('../_examples/base/confirm-dialog/basic')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/basic')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/basic')),
  },
  destructive: {
    base: lazy(() => import('../_examples/base/confirm-dialog/destructive')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/destructive')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/destructive')),
  },
  'async-error': {
    base: lazy(() => import('../_examples/base/confirm-dialog/async-error')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/async-error')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/async-error')),
  },
  'use-confirm': {
    base: lazy(() => import('../_examples/base/confirm-dialog/use-confirm')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/use-confirm')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/use-confirm')),
  },
  provider: {
    base: lazy(() => import('../_examples/base/confirm-dialog/provider')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/provider')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/provider')),
  },
  reason: {
    base: lazy(() => import('../_examples/base/confirm-dialog/reason')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/reason')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/reason')),
  },
  spanish: {
    base: lazy(() => import('../_examples/base/confirm-dialog/spanish')),
    radix: lazy(() => import('../_examples/radix/confirm-dialog/spanish')),
    aria: lazy(() => import('../_examples/aria/confirm-dialog/spanish')),
  },
};

export function ConfirmDialogDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    basic: {
      title: 'Basic',
      description:
        'Compose the trigger, content, and buttons. Without onConfirm the action simply closes the dialog.',
      source: readExampleSource(base, 'confirm-dialog', 'basic.tsx'),
      preview: renderPreview(previews['basic']),
    },
    destructive: {
      title: 'Destructive',
      description:
        'Use variant="destructive" on the action, and optionally on the trigger, for irreversible operations.',
      source: readExampleSource(base, 'confirm-dialog', 'destructive.tsx'),
      preview: renderPreview(previews['destructive']),
    },
    'async-error': {
      title: 'Async with error',
      description:
        'Return a promise from onConfirm. While it runs the dialog is locked and the action shows a spinner without losing focus. A rejection shows ConfirmDialogError and keeps the dialog open.',
      source: readExampleSource(base, 'confirm-dialog', 'async-error.tsx'),
      preview: renderPreview(previews['async-error']),
    },
    'use-confirm': {
      title: 'useConfirm',
      description:
        'Await confirm() from an event handler and render the returned dialog once. It resolves true after a successful confirmation and false otherwise.',
      source: readExampleSource(base, 'confirm-dialog', 'use-confirm.tsx'),
      preview: renderPreview(previews['use-confirm']),
    },
    provider: {
      title: 'Provider',
      description:
        'Mount ConfirmProvider once and call confirm() from anywhere with useConfirmContext().',
      source: readExampleSource(base, 'confirm-dialog', 'provider.tsx'),
      preview: renderPreview(previews['provider']),
    },
    reason: {
      title: 'Reason field',
      description:
        'Put a field in ConfirmDialogBody and validate it in onConfirm. Return false to keep the dialog open without an error.',
      source: readExampleSource(base, 'confirm-dialog', 'reason.tsx'),
      preview: renderPreview(previews['reason']),
    },
    spanish: {
      title: 'Spanish labels',
      description: 'Every string is a prop or a child, so the dialog can be fully localized.',
      source: readExampleSource(base, 'confirm-dialog', 'spanish.tsx'),
      preview: renderPreview(previews['spanish']),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="confirm-dialog"
      title="Confirm Dialog"
      description="An accessible confirmation dialog with an async action that locks the dialog while pending, plus a promise-based useConfirm hook."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="confirm-dialog" />
      <UsageSection
        usage={`import {
  ConfirmDialog,
  ConfirmDialogAction,
  ConfirmDialogCancel,
  ConfirmDialogContent,
  ConfirmDialogDescription,
  ConfirmDialogError,
  ConfirmDialogFooter,
  ConfirmDialogHeader,
  ConfirmDialogTitle,
  ConfirmDialogTrigger,
  useConfirm,
} from '@/components/confirm-dialog';

<ConfirmDialog>
  <ConfirmDialogTrigger>Delete</ConfirmDialogTrigger>
  <ConfirmDialogContent>
    <ConfirmDialogHeader>
      <ConfirmDialogTitle>Delete this item?</ConfirmDialogTitle>
      <ConfirmDialogDescription>This cannot be undone.</ConfirmDialogDescription>
    </ConfirmDialogHeader>
    <ConfirmDialogError />
    <ConfirmDialogFooter>
      <ConfirmDialogCancel>Cancel</ConfirmDialogCancel>
      <ConfirmDialogAction variant="destructive" onConfirm={deleteItem}>
        Delete
      </ConfirmDialogAction>
    </ConfirmDialogFooter>
  </ConfirmDialogContent>
</ConfirmDialog>

// Or, without markup:
const { confirm, dialog } = useConfirm();
const confirmed = await confirm({ title: 'Delete this item?', variant: 'destructive' });`}
      />
      <ExamplesSection examples={examples.slice(1)} />
      <ApiReference props={confirmDialogApi} />
    </ComponentDocPage>
  );
}
