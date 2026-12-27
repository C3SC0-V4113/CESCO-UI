import { lazy, type ComponentType } from 'react';

import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { marqueeApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/marquee/default')),
    radix: lazy(() => import('../_examples/radix/marquee/default')),
    aria: lazy(() => import('../_examples/aria/marquee/default')),
  },
  vertical: {
    base: lazy(() => import('../_examples/base/marquee/vertical')),
    radix: lazy(() => import('../_examples/radix/marquee/vertical')),
    aria: lazy(() => import('../_examples/aria/marquee/vertical')),
  },
};

export function MarqueeDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'A row of short text items that loops, with the pause button beside it. Always render MarqueeToggle: a moving row that starts by itself needs a way to stop it.',
      source: readExampleSource(base, 'marquee', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    vertical: {
      title: 'Vertical',
      description:
        'The content moves along the block axis and the viewport is clipped to its size. direction="end" moves it down.',
      source: readExampleSource(base, 'marquee', 'vertical.tsx'),
      preview: renderPreview(previews.vertical),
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
      name="marquee"
      title="Marquee"
      description="A looping row or column of short text items, moved with CSS only, with a pause button and a hook for the pause state."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="marquee" />
      <UsageSection
        usage={`import {\n  MarqueeContent,\n  MarqueeRoot,\n  MarqueeToggle,\n  MarqueeViewport,\n  useMarquee,\n} from '@/components/marquee';\n\n<MarqueeRoot>\n  <MarqueeViewport>\n    <MarqueeContent items={['One', 'Two', 'Three']} />\n  </MarqueeViewport>\n  <MarqueeToggle />\n</MarqueeRoot>`}
      />
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            Moving content that starts by itself and lasts more than five seconds needs a way to
            pause it (WCAG 2.2.2). <code>MarqueeToggle</code> is that control, and it is a visible
            sibling of the viewport. Hovering the viewport is only a courtesy, and the marquee never
            moves without a mounted toggle. Leaving the toggle out is your compliance decision.
          </li>
          <li>
            Without JavaScript, before hydration, in print, with reduced motion, and when the
            content does not fit, the items are one static wrapped list with no clones, no mask and
            no button. The motion switches on from the client, so the layout can change once after
            hydration.
          </li>
          <li>
            The motion is CSS only: one track, translated by one tile, linear and infinite, over 40
            seconds. It runs on the compositor and pauses in place. The gap is padding after each
            tile, so the loop has no seam at any width. A short list moves slower than a long one,
            because the loop always takes 40 seconds.
          </li>
          <li>
            Reduced motion is read in CSS, before hydration and without props: the static list is
            shown and the button is removed. If it turns on while the button has focus, the button
            stays, marked unavailable, until focus leaves.
          </li>
          <li>
            Only the two keyframes are global CSS. Every other rule is a Tailwind class on the part,
            and the tile count is set through the CSSOM from JavaScript. The component adds no{' '}
            <code>style</code> attribute of its own on the server (a <code>style</code> prop you
            pass is still rendered), and a strict <code>style-src</code> policy without{' '}
            <code>&apos;unsafe-inline&apos;</code> still allows the motion. After hydration the
            browser shows the CSSOM write as a <code>style</code> attribute on the content.
          </li>
          <li>
            The classes sit in the <code>utilities</code> layer, as in every shadcn component. Pass{' '}
            <code>className</code> to a part to override them: it is merged last, but it replaces a
            built-in class only when it sets the same utility in the same variant chain. A plain{' '}
            <code>block</code> leaves the enhanced <code>flex</code> in place, so repeat the
            variants (for example <code>data-[enhanced]:block</code> inside the same media variant).
            An unlayered rule of your own wins over them regardless of specificity.
          </li>
          <li>
            The real list is the only one in the accessibility tree. Every copy has{' '}
            <code>aria-hidden</code> and <code>inert</code>, so it is not read and has no tab stop.
            Items are plain text for that reason: links and anything people must read while paused
            belong in the page, not in the marquee.
          </li>
          <li>
            Up to 20 items and eight copies. A wider viewport or a longer list shows the static
            list, never a truncated one. In a vertical marquee set <code>size</code> on the
            viewport; it is the height while moving and is ignored in the static list.
          </li>
          <li>
            The marquee only starts when the toggle is mounted outside the viewport and, if the
            state is controlled, when <code>onPausedChange</code> is wired. Otherwise a toggle
            clipped with the content, or a Pause that does nothing, would break WCAG 2.2.2, so the
            list stays static.
          </li>
          <li>
            The direction is read from the row itself, so <code>dir</code>,{' '}
            <code>dir=&quot;auto&quot;</code> and CSS <code>direction</code> all work, including a
            change made to <code>dir</code>, <code>class</code>, <code>style</code> or{' '}
            <code>lang</code> while it runs. A flip that comes only from a stylesheet or a media
            query is picked up at the next resize.
          </li>
          <li>
            The marquee fills the width of its container, so the container needs a definite width,
            for example <code>w-full</code> on a block or <code>flex-1 min-w-0</code> on a flex
            item. In a container that shrinks to fit its content (an auto-width flex item,{' '}
            <code>inline-block</code> or <code>w-fit</code>) there is no width to move through, so
            the list stays static. If the container becomes narrower than one item, the list turns
            static too, and it moves again once the container changes size.
          </li>
          <li>
            Resizing adds or removes copies without restarting the motion. Changing the items, the
            direction or the orientation may restart it.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <ApiReference props={marqueeApi} />
    </ComponentDocPage>
  );
}
