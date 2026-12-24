import { lazy, type ComponentType } from 'react';

import { CodeBlock } from '@/app/components/_components/code-block';
import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { truncatedTextApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/truncated-text/default')),
    radix: lazy(() => import('../_examples/radix/truncated-text/default')),
    aria: lazy(() => import('../_examples/aria/truncated-text/default')),
  },
  detect: {
    base: lazy(() => import('../_examples/base/truncated-text/detect')),
    radix: lazy(() => import('../_examples/radix/truncated-text/detect')),
    aria: lazy(() => import('../_examples/aria/truncated-text/detect')),
  },
  'show-more': {
    base: lazy(() => import('../_examples/base/truncated-text/show-more')),
    radix: lazy(() => import('../_examples/radix/truncated-text/show-more')),
    aria: lazy(() => import('../_examples/aria/truncated-text/show-more')),
  },
  'table-cell': {
    base: lazy(() => import('../_examples/base/truncated-text/table-cell')),
    radix: lazy(() => import('../_examples/radix/truncated-text/table-cell')),
    aria: lazy(() => import('../_examples/aria/truncated-text/table-cell')),
  },
  'link-tooltip': {
    base: lazy(() => import('../_examples/base/truncated-text/link-tooltip')),
    radix: lazy(() => import('../_examples/radix/truncated-text/link-tooltip')),
    aria: lazy(() => import('../_examples/aria/truncated-text/link-tooltip')),
  },
};

export function TruncatedTextDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'Cut a line, or a paragraph, off with an ellipsis. TruncatedTextStatic has no root, no hook and no client JavaScript: the clamp is in the server HTML. Cut text alone is only for text that is repeated elsewhere; the Composition examples give access to the rest.',
      source: readExampleSource(base, 'truncated-text', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    detect: {
      title: 'Detect truncation',
      description:
        'Wrap the content in TruncatedText and read useTruncatedText to know whether the text is cut off right now. This measures in the browser, so it needs hydration; the status starts as "not measured yet".',
      source: readExampleSource(base, 'truncated-text', 'detect.tsx'),
      preview: renderPreview(previews.detect),
    },
    'show-more': {
      title: 'Show more',
      description:
        'The recommended way to reach the full text. The example holds the state and switches lines to "none". The button keeps one name, reports the state with aria-expanded, and stays while it has focus even if the text stops overflowing.',
      source: readExampleSource(base, 'truncated-text', 'show-more.tsx'),
      preview: renderPreview(previews['show-more']),
    },
    'table-cell': {
      title: 'Table cell',
      description:
        'When a cell has to stay one line, add a button with a name that says which row it belongs to. It opens a Toggletip with the full text, with the keyboard and on touch.',
      source: readExampleSource(base, 'truncated-text', 'table-cell.tsx'),
      preview: renderPreview(previews['table-cell']),
    },
    'link-tooltip': {
      title: 'Link with a tooltip',
      description:
        'A tooltip is a pointer and keyboard extra, and it does nothing on touch. Put it only on a real link or button that has its own name and action, and describe the destination instead of repeating the text.',
      source: readExampleSource(base, 'truncated-text', 'link-tooltip.tsx'),
      preview: renderPreview(previews['link-tooltip']),
    },
  });
  const detect = examples.filter(({ id }) => id === 'detect');
  const composition = examples.filter(({ id }) => id !== 'detect' && id !== 'default');
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'server-rendering', title: 'Server rendering' },
    { id: 'behavior', title: 'Behavior' },
    { id: 'examples', title: 'Examples' },
    ...detect.map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'composition', title: 'Composition' },
    ...composition.map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="truncated-text"
      title="Truncated Text"
      description="Text that is cut off with an ellipsis after a number of lines. The clamp is plain CSS in the server HTML, so it works in any framework with no JavaScript."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="truncated-text" />
      <UsageSection
        usage={`import { TruncatedTextStatic } from '@/components/truncated-text-static';\n\n<TruncatedTextStatic lines={2}>A long description.</TruncatedTextStatic>`}
      />
      <section
        id="server-rendering"
        aria-labelledby="server-rendering-heading"
        className="min-w-0 space-y-4"
      >
        <h2 id="server-rendering-heading" className="text-xl font-semibold tracking-tight">
          Server rendering
        </h2>
        <h3 className="text-base font-medium tracking-tight">Which to use</h3>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            <code>TruncatedTextStatic</code> by default. It works in a React Server Component, in
            Astro with no <code>client:*</code> directive and in any server rendering setup.
          </li>
          <li>
            <code>truncatedTextVariants</code> outside React: an Astro template, plain HTML or
            another framework.
          </li>
          <li>
            <code>TruncatedText</code>, <code>TruncatedTextContent</code> and{' '}
            <code>useTruncatedText</code> only when something has to know whether the text is cut
            off right now, such as a tooltip or a Show more button.
          </li>
        </ul>
        <h3 className="text-base font-medium tracking-tight">No JavaScript: Static</h3>
        <p className="text-sm text-muted-foreground">
          <code>TruncatedTextStatic</code> renders the clamp classes in the server HTML, so the text
          is cut off from the first paint, with no layout shift. It has no context, no state, no
          effects and no observers, and never sets <code>data-truncated</code>. Its file has no{' '}
          <code>&quot;use client&quot;</code>, so in a Server Component it ships no JavaScript.
        </p>
        <CodeBlock
          language="tsx"
          title="Server Component"
          code={`import { TruncatedTextStatic } from '@/components/truncated-text-static';\n\nexport default function Page() {\n  return <TruncatedTextStatic lines={2}>A long description.</TruncatedTextStatic>;\n}`}
        />
        <h3 className="text-base font-medium tracking-tight">Outside React</h3>
        <p className="text-sm text-muted-foreground">
          <code>truncatedTextVariants</code> is a plain function with no React in it. It returns the
          same classes as a string, so you can use it in an Astro template, in plain HTML or in any
          other framework that uses Tailwind CSS. Keep the file in your Tailwind sources so the
          classes are generated.
        </p>
        <CodeBlock
          language="astro"
          title="Astro template"
          code={`---\nimport { truncatedTextVariants } from '@/lib/truncated-text-variants';\n---\n\n<span class={truncatedTextVariants({ lines: 2, width: 'md' })}>A long description.</span>`}
        />
        <h3 className="text-base font-medium tracking-tight">Measured: root and hook</h3>
        <p className="text-sm text-muted-foreground">
          Wrap <code>TruncatedTextContent</code> in <code>TruncatedText</code> and read{' '}
          <code>useTruncatedText</code>. This measures the layout in the browser, so it needs
          hydration. In Astro, give the React island a directive: use <code>client:load</code> for
          content above the fold, and <code>client:visible</code> only for content further down. The
          server HTML is the same as Static, with the clamp already on, and <code>isTruncated</code>{' '}
          is <code>null</code> until the text has been measured. Outside a root,{' '}
          <code>TruncatedTextContent</code> quietly renders the same as Static.
        </p>
        <CodeBlock
          language="tsx"
          title="Measured"
          code={`import {\n  TruncatedText,\n  TruncatedTextContent,\n  useTruncatedText,\n} from '@/components/truncated-text';\n\n<TruncatedText>\n  <TruncatedTextContent lines={2}>A long description.</TruncatedTextContent>\n  <ShowMore />\n</TruncatedText>`}
        />
      </section>
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            Show the full text when there is room for it. Cut text only when the space really
            requires it, and always give a way to reach the rest, such as a Show more button, a
            button that opens a Toggletip, or a link.
          </li>
          <li>
            The clamp is CSS and is in the server HTML, so the text is cut off from the first paint,
            with or without JavaScript, and the text itself does not change height after hydration.
            The Composition examples keep the height of their button row for the same reason. Print
            shows the full, wrapped text, also with plain CSS.
          </li>
          <li>
            Inside a <code>TruncatedText</code>, <code>useTruncatedText</code> returns{' '}
            <code>isTruncated: null</code> until the text has been measured (and always when
            ResizeObserver is missing), then <code>true</code> or <code>false</code>. Any overflow
            counts, even a single pixel. It measures again when the box, the text, the font or the
            props change.
          </li>
          <li>
            The text stays in the DOM, so it is not shortened for assistive technology, search or
            copy. The component adds no tab stop, no ARIA attributes and no <code>title</code>; put
            the control that opens the text next to it.
          </li>
          <li>
            Put plain text, or inline markup without controls, in the content, and put padding and
            layout on a wrapper. Do not set <code>display</code>, <code>white-space</code> or{' '}
            <code>overflow</code> on it. Long words wrap with <code>wrap-anywhere</code>.
          </li>
          <li>
            Showing and hiding the text has no animation. Keep one content per root when you use
            one, and use <code>dir=&quot;auto&quot;</code> for text in a mixed or unknown direction.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={detect} />
      <ExamplesSection
        id="composition"
        title="Composition"
        description="Advanced, opt-in patterns that give access to the full text. Show more and Table cell wrap the content in a TruncatedText and read useTruncatedText, so they need hydration; until then the rest of the text is only in the DOM, not behind a button. In Astro, use client:load for content above the fold. Link with a tooltip needs no root. Reach for them only when the text is not repeated elsewhere."
        examples={composition}
      />
      <ApiReference props={truncatedTextApi} />
    </ComponentDocPage>
  );
}
