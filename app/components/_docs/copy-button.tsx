import { lazy, type ComponentType } from 'react';

import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { copyButtonApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/copy-button/default')),
    radix: lazy(() => import('../_examples/radix/copy-button/default')),
    aria: lazy(() => import('../_examples/aria/copy-button/default')),
  },
  'icon-only': {
    base: lazy(() => import('../_examples/base/copy-button/icon-only')),
    radix: lazy(() => import('../_examples/radix/copy-button/icon-only')),
    aria: lazy(() => import('../_examples/aria/copy-button/icon-only')),
  },
  'with-text': {
    base: lazy(() => import('../_examples/base/copy-button/with-text')),
    radix: lazy(() => import('../_examples/radix/copy-button/with-text')),
    aria: lazy(() => import('../_examples/aria/copy-button/with-text')),
  },
  'custom-labels': {
    base: lazy(() => import('../_examples/base/copy-button/custom-labels')),
    radix: lazy(() => import('../_examples/radix/copy-button/custom-labels')),
    aria: lazy(() => import('../_examples/aria/copy-button/custom-labels')),
  },
  'native-props': {
    base: lazy(() => import('../_examples/base/copy-button/native-props')),
    radix: lazy(() => import('../_examples/radix/copy-button/native-props')),
    aria: lazy(() => import('../_examples/aria/copy-button/native-props')),
  },
  animation: {
    base: lazy(() => import('../_examples/base/copy-button/animation')),
    radix: lazy(() => import('../_examples/radix/copy-button/animation')),
    aria: lazy(() => import('../_examples/aria/copy-button/animation')),
  },
};

export function CopyButtonDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description: 'An icon-only button that copies a string and swaps the copy icon for a check.',
      source: readExampleSource(base, 'copy-button', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    'icon-only': {
      title: 'Icon only',
      description:
        'Use a compact variant and size next to the value, and name the button with labels.copy.',
      source: readExampleSource(base, 'copy-button', 'icon-only.tsx'),
      preview: renderPreview(previews['icon-only']),
    },
    'with-text': {
      title: 'With text',
      description:
        'Pass children for a visible label. The button keeps its accessible name from the text.',
      source: readExampleSource(base, 'copy-button', 'with-text.tsx'),
      preview: renderPreview(previews['with-text']),
    },
    'custom-labels': {
      title: 'Custom labels',
      description:
        'Override the accessible name and both announcements, for example for another language.',
      source: readExampleSource(base, 'copy-button', 'custom-labels.tsx'),
      preview: renderPreview(previews['custom-labels']),
    },
    'native-props': {
      title: 'Native button props',
      description:
        'CopyButton is a button: pass variant, size, type, disabled and aria-* props, or a press handler. Your handler runs first and the copy still happens. The button already announces the result in its own live region, so this example only toasts the press; customize labels.copied and labels.failed to change what it says. If you announce the result yourself in onCopy and onError (so a success message never follows a failed copy), pass labels={{ copied: "", failed: "" }} to silence the button\'s own result messages. The toast comes from the shadcn Base UI toast, which only this site uses, not the registry item.',
      source: readExampleSource(base, 'copy-button', 'native-props.tsx'),
      preview: renderPreview(previews['native-props']),
    },
    animation: {
      title: 'Animation',
      description:
        'Choose how the icon swap behaves with reduced motion. Compare auto, always and none.',
      source: readExampleSource(base, 'copy-button', 'animation.tsx'),
      preview: renderPreview(previews.animation),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'animation', title: 'Animation' },
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="copy-button"
      title="Copy Button"
      description="A button that copies text to the clipboard, swaps its icon and announces the result."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="copy-button" />
      <UsageSection
        usage={`import { CopyButton } from '@/components/copy-button';\n\n<CopyButton value="npx shadcn@latest add @cesco/copy-button" />`}
      />
      <ExamplesSection examples={examples.slice(1)} />
      <section id="animation" aria-labelledby="animation-heading" className="min-w-0 space-y-3">
        <h2 id="animation-heading" className="text-xl font-semibold tracking-tight">
          Animation
        </h2>
        <p className="text-sm text-muted-foreground">
          The icons share one grid cell, so the button never changes size. A swap changes only
          opacity, scale and blur. Opacity and scale are compositor-friendly; the blur may paint on
          some browsers, which is acceptable for a 16px icon over 300ms. The hidden icon rests at
          0.25 scale with a 4px blur: the blur hides the overlap while both icons are partly
          visible, so they read as one shape turning into another. It uses the ease-out token, which
          reacts to the press at once and then settles, and every press can interrupt it because
          transitions retarget from the current value.
        </p>
        <p className="text-sm text-muted-foreground">
          With animation set to auto, users who prefer reduced motion get an instant swap. The icon
          still changes and the result is announced, so motion is never the only cue. Use always to
          ignore that preference and none to turn the animation off. The same variants power the
          password input toggle through <code>lib/icon-swap.ts</code>, which is installed with the
          component.
        </p>
      </section>
      <ApiReference props={copyButtonApi} />
    </ComponentDocPage>
  );
}
