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
  'whole-amounts': {
    base: lazy(() => import('../_examples/base/money-field/whole-amounts')),
    radix: lazy(() => import('../_examples/radix/money-field/whole-amounts')),
    aria: lazy(() => import('../_examples/aria/money-field/whole-amounts')),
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
    'whole-amounts': {
      title: 'Whole amounts',
      description:
        'Set allowDecimals to false for amounts without cents. The field shows no fraction digits and rejects a typed decimal separator.',
      source: readExampleSource(base, 'money-field', 'whole-amounts.tsx'),
      preview: renderPreview(previews['whole-amounts']),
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
    { id: 'composition', title: 'Composition' },
    { id: 'locale-and-currency', title: 'Locale and currency' },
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
        usage={`import { Field, FieldLabel } from '@/components/ui/field';
import { MoneyField } from '@/components/money-field';
import { NumberFieldGroup, NumberFieldInput } from '@/components/number-field';

<Field>
  <FieldLabel htmlFor="amount">Amount</FieldLabel>
  <MoneyField currency="USD" valueUnit="minor" defaultValue={1999}>
    <NumberFieldGroup>
      <NumberFieldInput id="amount" />
    </NumberFieldGroup>
  </MoneyField>
</Field>`}
      />
      <section id="composition" aria-labelledby="composition-heading" className="min-w-0 space-y-3">
        <h2 id="composition-heading" className="text-xl font-semibold tracking-tight">
          Composition
        </h2>
        <p className="text-sm text-muted-foreground">
          <code>MoneyField</code> is the root and only holds number and money behavior: the value,
          range, locale, <code>currency</code>, <code>valueUnit</code> and{' '}
          <code>allowDecimals</code>. Compose it with the Number Field parts.{' '}
          <code>NumberFieldInput</code> takes the native input attributes, such as <code>id</code>,{' '}
          <code>aria-*</code>, <code>placeholder</code>, <code>className</code>, events and{' '}
          <code>ref</code>. Point <code>FieldLabel htmlFor</code> at the input <code>id</code>. The
          group, addon and steppers are shadcn InputGroup parts, so they combine with any other
          InputGroup content.
        </p>
      </section>
      <section
        id="locale-and-currency"
        aria-labelledby="locale-and-currency-heading"
        className="min-w-0 space-y-3"
      >
        <h2 id="locale-and-currency-heading" className="text-xl font-semibold tracking-tight">
          Locale and currency
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            <code>locale</code> sets the separators, the symbol placement and how pasted text is
            read. It defaults to <code>en-US</code> on the server and to the browser language after
            hydration.
          </li>
          <li>
            <code>currency</code> sets the symbol and the currency fraction digits. It is
            independent of the locale: <code>es-ES</code> with <code>USD</code> shows{' '}
            <code>1.234,50 US$</code>.
          </li>
          <li>
            <code>valueUnit</code> sets what is stored: <code>major</code> is a decimal amount
            (12.34) and <code>minor</code> is an integer count of cents (1234).
          </li>
          <li>
            <code>allowDecimals</code> sets whole amounts or cents. With <code>false</code> the
            field shows no fraction digits, rejects a typed decimal separator and rejects decimal
            pastes.
          </li>
        </ul>
      </section>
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
