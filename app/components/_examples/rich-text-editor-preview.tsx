'use client';

import { lazy } from 'react';

import type { ComponentBase } from '@/app/components/_components/types';

// The editor weighs about 100 KB gzipped, so each example is its own chunk. The imports sit in a
// Client Component on purpose: from a Server Component they would join the docs route's entry.
const previews = {
  default: {
    base: lazy(() => import('./base/rich-text-editor/default')),
    radix: lazy(() => import('./radix/rich-text-editor/default')),
    aria: lazy(() => import('./aria/rich-text-editor/default')),
  },
  blocks: {
    base: lazy(() => import('./base/rich-text-editor/blocks')),
    radix: lazy(() => import('./radix/rich-text-editor/blocks')),
    aria: lazy(() => import('./aria/rich-text-editor/blocks')),
  },
  bubble: {
    base: lazy(() => import('./base/rich-text-editor/bubble')),
    radix: lazy(() => import('./radix/rich-text-editor/bubble')),
    aria: lazy(() => import('./aria/rich-text-editor/bubble')),
  },
  count: {
    base: lazy(() => import('./base/rich-text-editor/count')),
    radix: lazy(() => import('./radix/rich-text-editor/count')),
    aria: lazy(() => import('./aria/rich-text-editor/count')),
  },
  form: {
    base: lazy(() => import('./base/rich-text-editor/form')),
    radix: lazy(() => import('./radix/rich-text-editor/form')),
    aria: lazy(() => import('./aria/rich-text-editor/form')),
  },
};

export function RichTextEditorPreview({
  base,
  example,
}: {
  base: ComponentBase;
  example: keyof typeof previews;
}) {
  const Preview = previews[example][base];
  // ExamplePreview supplies the Suspense boundary and its skeleton while the chunk loads.
  return <Preview />;
}
