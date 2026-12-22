import { lazy } from 'react';

import { CodeBlock } from '@/app/components/_components/code-block';
import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { readSourceFile } from './code';

import type { ApiProp, ComponentExample } from './types';
import type { PageSectionLink } from '@/app/components/_components/on-this-page';

const DefaultExample = lazy(() => import('../_examples/hooks/use-media-query/default'));

const hookSource = 'registry/shared/hooks/use-media-query.ts';
const exampleSource = readSourceFile(
  'app/components/_examples/hooks/use-media-query/default.tsx'
).replaceAll('@/registry/shared/hooks/use-media-query', '@/hooks/use-media-query');

const preview: ComponentExample = {
  id: 'default',
  title: 'Default',
  description: 'Live values for a breakpoint, reduced motion and a coarse pointer.',
  source: exampleSource,
  preview: <DefaultExample />,
};

const options: ApiProp[] = [
  {
    name: 'query',
    type: 'string',
    defaultValue: '—',
    description: 'Any CSS media query, for example "(min-width: 768px)".',
  },
  {
    name: 'options.defaultValue',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Value returned while server rendering and during the hydration render. The real value replaces it right after hydration.',
  },
  {
    name: 'returns',
    type: 'boolean',
    defaultValue: '—',
    description:
      'True while the query matches. Equals defaultValue on the server and during hydration.',
  },
];

const sections: PageSectionLink[] = [
  { id: 'preview', title: 'Preview' },
  { id: 'installation', title: 'Installation' },
  { id: 'usage', title: 'Usage' },
  { id: 'examples', title: 'Examples' },
  { id: 'why-not-use-mobile', title: 'Why not use-mobile' },
  { id: 'api-reference', title: 'API reference' },
];

const examples = [
  {
    title: 'Breakpoint',
    code: `const isDesktop = useMediaQuery('(min-width: 1024px)');\n\nreturn isDesktop ? <Sidebar /> : <MobileNav />;`,
  },
  {
    title: 'Reduced motion',
    code: `const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');\n\nconst transition = reduceMotion ? { duration: 0 } : { duration: 0.2 };`,
  },
  {
    title: 'Coarse pointer',
    code: `const hasCoarsePointer = useMediaQuery('(pointer: coarse)');\n\nconst size = hasCoarsePointer ? 'lg' : 'default';`,
  },
  {
    title: 'A useIsMobile one-liner',
    code: `export const useIsMobile = () => useMediaQuery('(max-width: 767px)');`,
  },
];

export function UseMediaQueryDocsPage() {
  return (
    <ComponentDocPage
      name="use-media-query"
      title="Use Media Query"
      description="A hook that tracks whether a CSS media query matches, safe for server rendering."
      kind="Hook"
      sections={sections}
    >
      <ComponentPreview example={preview} />
      <InstallationSection
        name="use-media-query"
        manual={{
          target: 'hooks/use-media-query.ts',
          code: readSourceFile(hookSource),
        }}
      />
      <UsageSection
        usage={`'use client';\n\nimport { useMediaQuery } from '@/hooks/use-media-query';\n\nexport function Layout() {\n  const isWide = useMediaQuery('(min-width: 768px)');\n\n  return isWide ? <WideLayout /> : <NarrowLayout />;\n}`}
      />
      <section id="examples" aria-labelledby="examples-heading" className="min-w-0 space-y-6">
        <h2 id="examples-heading" className="text-xl font-semibold tracking-tight">
          Examples
        </h2>
        {examples.map(({ title, code }) => (
          <div key={title} className="min-w-0 space-y-3">
            <h3 className="text-lg font-medium tracking-tight">{title}</h3>
            <CodeBlock code={code} language="tsx" title={`${title} example`} />
          </div>
        ))}
      </section>
      <section
        id="why-not-use-mobile"
        aria-labelledby="why-not-use-mobile-heading"
        className="min-w-0 space-y-3"
      >
        <h2 id="why-not-use-mobile-heading" className="text-xl font-semibold tracking-tight">
          Why not use-mobile
        </h2>
        <p className="text-muted-foreground">
          The original shadcn/ui <code>use-mobile</code> hook is fixed at 768px, stores the result
          in <code>useState</code>, reads <code>window.innerWidth</code> in an effect and returns
          false on the first render. The version in this app&apos;s own{' '}
          <code>hooks/use-mobile.ts</code> is better: it uses <code>matchMedia</code> and{' '}
          <code>useSyncExternalStore</code>, but it is still fixed at one query.{' '}
          <code>useMediaQuery</code> accepts any query, including preferences and input
          capabilities, and lets you choose the server value with <code>defaultValue</code>.
        </p>
        <p className="text-muted-foreground">
          Both hooks can change your layout after hydration when the initial value differs from the
          real one. The server cannot detect the viewport, so <code>defaultValue</code> is only a
          guess: pick the layout you want users to see first. On a client without{' '}
          <code>window.matchMedia</code> the hook never subscribes and keeps returning{' '}
          <code>defaultValue</code>.
        </p>
      </section>
      <ApiReference props={options} />
    </ComponentDocPage>
  );
}
