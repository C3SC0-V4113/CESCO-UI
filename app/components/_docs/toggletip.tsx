import { lazy, type ComponentType } from 'react';

import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { toggletipApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/toggletip/default')),
    radix: lazy(() => import('../_examples/radix/toggletip/default')),
    aria: lazy(() => import('../_examples/aria/toggletip/default')),
  },
  'custom-label': {
    base: lazy(() => import('../_examples/base/toggletip/custom-label')),
    radix: lazy(() => import('../_examples/radix/toggletip/custom-label')),
    aria: lazy(() => import('../_examples/aria/toggletip/custom-label')),
  },
  'in-dialog': {
    base: lazy(() => import('../_examples/base/toggletip/in-dialog')),
    radix: lazy(() => import('../_examples/radix/toggletip/in-dialog')),
    aria: lazy(() => import('../_examples/aria/toggletip/in-dialog')),
  },
  'with-field': {
    base: lazy(() => import('../_examples/base/toggletip/with-field')),
    radix: lazy(() => import('../_examples/radix/toggletip/with-field')),
    aria: lazy(() => import('../_examples/aria/toggletip/with-field')),
  },
  'rich-content': {
    base: lazy(() => import('../_examples/base/toggletip/rich-content')),
    radix: lazy(() => import('../_examples/radix/toggletip/rich-content')),
    aria: lazy(() => import('../_examples/aria/toggletip/rich-content')),
  },
  controlled: {
    base: lazy(() => import('../_examples/base/toggletip/controlled')),
    radix: lazy(() => import('../_examples/radix/toggletip/controlled')),
    aria: lazy(() => import('../_examples/aria/toggletip/controlled')),
  },
};

export function ToggletipDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'Hover with a mouse, or press the button with a click, tap, Enter or Space, to show the text. Press Escape to dismiss it.',
      source: readExampleSource(base, 'toggletip', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    'custom-label': {
      title: 'Custom label and placement',
      description:
        'Override the accessible name, the hover timings and the side of the panel. Every string is a prop, so it can be translated.',
      source: readExampleSource(base, 'toggletip', 'custom-label.tsx'),
      preview: renderPreview(previews['custom-label']),
    },
    'with-field': {
      title: 'With Field',
      description:
        'Place the button next to a label. It is a type="button", so it never submits the form. Add Field and Input first with `npx shadcn@latest add field input`.',
      source: readExampleSource(base, 'toggletip', 'with-field.tsx'),
      preview: renderPreview(previews['with-field']),
    },
    'in-dialog': {
      title: 'In a dialog',
      description:
        'Inside a Dialog, Escape closes the toggletip first and the dialog on the next press.',
      source: readExampleSource(base, 'toggletip', 'in-dialog.tsx'),
      preview: renderPreview(previews['in-dialog']),
    },
    'rich-content': {
      title: 'Rich content',
      description:
        'Pass `announcement` when the content is more than plain text, so screen readers get a clean sentence instead of its text content.',
      source: readExampleSource(base, 'toggletip', 'rich-content.tsx'),
      preview: renderPreview(previews['rich-content']),
    },
    controlled: {
      title: 'Controlled',
      description:
        'Set `open` and `onOpenChange` to control it. An open controlled toggletip stays open like a pinned one.',
      source: readExampleSource(base, 'toggletip', 'controlled.tsx'),
      preview: renderPreview(previews.controlled),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'behavior', title: 'Behavior' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="toggletip"
      title="Toggletip"
      description="A labelled info button that opens a short text panel on click, tap, Enter, Space or mouse hover."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="toggletip" />
      <UsageSection
        usage={`import {\n  Toggletip,\n  ToggletipContent,\n  ToggletipTrigger,\n} from '@/components/toggletip';\n\n<Toggletip>\n  <ToggletipTrigger label="About this field" />\n  <ToggletipContent>Short, plain text.</ToggletipContent>\n</Toggletip>`}
      />
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            Text only. For links, buttons or form controls use the Popover or Dialog, which manage
            focus for you.
          </li>
          <li>
            Click, tap, Enter or Space pins the panel; the same gesture again closes it. Pressing
            while a mouse hover has opened it pins it. Only a mouse opens it on hover, after a short
            rest, and it closes when the pointer leaves the button, the panel and the area between
            them.
          </li>
          <li>
            Escape and a press outside close it, unless another overlay such as a Dialog or Select
            is open above it, which gets Escape first. After Escape it does not reopen until the
            pointer leaves the button and enters it again.
          </li>
          <li>
            Focus never moves when it opens or closes, and a pinned panel stays open while you Tab
            away.
          </li>
          <li>
            The text is announced once through a live region (<code>role=&quot;status&quot;</code>)
            after an explicit activation, including a click after a hover, and not on incidental
            hover. The button has no <code>aria-expanded</code> and no <code>aria-describedby</code>
            .
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <ApiReference props={toggletipApi} />
    </ComponentDocPage>
  );
}
