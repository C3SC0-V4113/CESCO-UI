import { lazy, type ComponentType } from 'react';

import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  FormSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { moneyFieldApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/money-field/default')),
    radix: lazy(() => import('../_examples/radix/money-field/default')),
    aria: lazy(() => import('../_examples/aria/money-field/default')),
  },
  'minor-units': {
    base: lazy(() => import('../_examples/base/money-field/minor-units')),
    radix: lazy(() => import('../_examples/radix/money-field/minor-units')),
    aria: lazy(() => import('../_examples/aria/money-field/minor-units')),
  },
  'with-field': {
    base: lazy(() => import('../_examples/base/money-field/with-field')),
    radix: lazy(() => import('../_examples/radix/money-field/with-field')),
    aria: lazy(() => import('../_examples/aria/money-field/with-field')),
  },
};

export function MoneyFieldDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description: 'A currency amount in major units: 1234.5 is shown as $1,234.50.',
      source: readExampleSource(base, 'money-field', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    'minor-units': {
      title: 'Minor units',
      description:
        'Store integer cents by setting valueUnit to minor. Conversion is explicit, never float math.',
      source: readExampleSource(base, 'money-field', 'minor-units.tsx'),
      preview: renderPreview(previews['minor-units']),
    },
    'with-field': {
      title: 'With Field',
      description:
        'Keep the typed amount, flag it with aria-invalid and explain the limit. Currency EUR in es-ES.',
      source: readExampleSource(base, 'money-field', 'with-field.tsx'),
      preview: renderPreview(previews['with-field']),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'form', title: 'Form' },
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="money-field"
      title="Money Field"
      description="A currency amount field with explicit major or minor (cents) values."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="money-field" />
      <p className="text-sm text-muted-foreground">
        Money Field depends on <code>@cesco/number-field</code>, so the <code>@cesco</code> registry
        must be configured in <code>components.json</code> even when you install by URL:
      </p>
      <pre className="overflow-x-auto rounded-lg border bg-muted p-3 text-xs">
        <code>{`{
  "registries": {
    "@cesco": "https://ui.cescovalle.com/r/{style}/{name}.json"
  }
}`}</code>
      </pre>
      <UsageSection
        usage={`import { MoneyField } from '@/components/money-field';

<MoneyField id="amount" currency="USD" valueUnit="minor" defaultValue={1999} />`}
      />
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Money Field">
        <p className="text-sm text-muted-foreground">
          The form value is the number in <code>valueUnit</code>. With <code>minor</code> it is an
          integer, ready to store. Native submission with <code>name</code> carries the major
          amount, such as <code>1234.5</code>.
        </p>
      </FormSection>
      <ApiReference props={moneyFieldApi} />
    </ComponentDocPage>
  );
}
