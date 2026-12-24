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

import { numberFieldApi, numberFieldPartsApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/number-field/default')),
    radix: lazy(() => import('../_examples/radix/number-field/default')),
    aria: lazy(() => import('../_examples/aria/number-field/default')),
  },
  'min-max-step': {
    base: lazy(() => import('../_examples/base/number-field/min-max-step')),
    radix: lazy(() => import('../_examples/radix/number-field/min-max-step')),
    aria: lazy(() => import('../_examples/aria/number-field/min-max-step')),
  },
  currency: {
    base: lazy(() => import('../_examples/base/number-field/currency')),
    radix: lazy(() => import('../_examples/radix/number-field/currency')),
    aria: lazy(() => import('../_examples/aria/number-field/currency')),
  },
  'currency-es': {
    base: lazy(() => import('../_examples/base/number-field/currency-es')),
    radix: lazy(() => import('../_examples/radix/number-field/currency-es')),
    aria: lazy(() => import('../_examples/aria/number-field/currency-es')),
  },
  percent: {
    base: lazy(() => import('../_examples/base/number-field/percent')),
    radix: lazy(() => import('../_examples/radix/number-field/percent')),
    aria: lazy(() => import('../_examples/aria/number-field/percent')),
  },
  units: {
    base: lazy(() => import('../_examples/base/number-field/units')),
    radix: lazy(() => import('../_examples/radix/number-field/units')),
    aria: lazy(() => import('../_examples/aria/number-field/units')),
  },
  steppers: {
    base: lazy(() => import('../_examples/base/number-field/steppers')),
    radix: lazy(() => import('../_examples/radix/number-field/steppers')),
    aria: lazy(() => import('../_examples/aria/number-field/steppers')),
  },
  'with-field': {
    base: lazy(() => import('../_examples/base/number-field/with-field')),
    radix: lazy(() => import('../_examples/radix/number-field/with-field')),
    aria: lazy(() => import('../_examples/aria/number-field/with-field')),
  },
};

export function NumberFieldDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description: 'Label the field and let it hold a number or nothing. Empty is null, never NaN.',
      source: readExampleSource(base, 'number-field', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    'min-max-step': {
      title: 'Min, max and step',
      description: 'Bound the value. It is clamped when the field commits.',
      source: readExampleSource(base, 'number-field', 'min-max-step.tsx'),
      preview: renderPreview(previews['min-max-step']),
    },
    currency: {
      title: 'Currency',
      description: 'Use an Intl currency format. The value stays a decimal number in major units.',
      source: readExampleSource(base, 'number-field', 'currency.tsx'),
      preview: renderPreview(previews.currency),
    },
    'currency-es': {
      title: 'Currency in es-ES',
      description:
        'Formatting and parsing follow the locale. Spanish uses a comma decimal and groups from five digits.',
      source: readExampleSource(base, 'number-field', 'currency-es.tsx'),
      preview: renderPreview(previews['currency-es']),
    },
    percent: {
      title: 'Percent',
      description:
        'Percent follows Intl scaling: the value is a fraction, so 0.15 is shown as 15%.',
      source: readExampleSource(base, 'number-field', 'percent.tsx'),
      preview: renderPreview(previews.percent),
    },
    units: {
      title: 'Units',
      description: 'Add a suffix with NumberFieldAddon. The input is described by it.',
      source: readExampleSource(base, 'number-field', 'units.tsx'),
      preview: renderPreview(previews.units),
    },
    steppers: {
      title: 'Steppers',
      description:
        'Add increase and decrease buttons. They are skipped by Tab and name themselves for assistive technology.',
      source: readExampleSource(base, 'number-field', 'steppers.tsx'),
      preview: renderPreview(previews.steppers),
    },
    'with-field': {
      title: 'With Field',
      description:
        'Turn clamping off and report range errors with aria-invalid and a visible message.',
      source: readExampleSource(base, 'number-field', 'with-field.tsx'),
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
      name="number-field"
      title="Number Field"
      description="A locale-aware number input with an empty-safe value, steppers, currency, percent and units."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="number-field" />
      <UsageSection
        usage={`import { Field, FieldLabel } from '@/components/ui/field';
import { NumberField, NumberFieldGroup, NumberFieldInput } from '@/components/number-field';

<Field>
  <FieldLabel htmlFor="quantity">Quantity</FieldLabel>
  <NumberField defaultValue={1} min={0}>
    <NumberFieldGroup>
      <NumberFieldInput id="quantity" />
    </NumberFieldGroup>
  </NumberField>
</Field>`}
      />
      <section id="composition" aria-labelledby="composition-heading" className="min-w-0 space-y-3">
        <h2 id="composition-heading" className="text-xl font-semibold tracking-tight">
          Composition
        </h2>
        <p className="text-sm text-muted-foreground">
          <code>NumberField</code> is the root and only holds number behavior: the value, range,
          step, locale, format and paste handling. <code>NumberFieldInput</code> takes the native
          input attributes, such as <code>id</code>, <code>aria-*</code>, <code>placeholder</code>,{' '}
          <code>className</code>, events and <code>ref</code>. Point <code>FieldLabel htmlFor</code>{' '}
          at the input <code>id</code>. The group, addon and steppers are shadcn InputGroup parts,
          so they combine with any other InputGroup content.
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
        <p className="text-sm text-muted-foreground">
          <code>locale</code> sets the separators, the symbol placement and how pasted text is read.
          It defaults to <code>en-US</code> on the server and to the browser language after
          hydration. A currency comes from <code>formatOptions</code> and is independent of the
          locale. Use Money Field when you want the currency digits and minor units handled for you.
        </p>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Number Field">
        <p className="text-sm text-muted-foreground">
          Bind <code>value</code> and <code>onValueChange</code> to the form library and pass{' '}
          <code>aria-invalid</code> and <code>aria-describedby</code> to{' '}
          <code>NumberFieldInput</code>. Use <code>null</code> for empty and validate it in your
          schema. When <code>name</code> is set, native submission carries the raw number, such as{' '}
          <code>1234.5</code>, and a form reset restores <code>defaultValue</code>. With{' '}
          <code>clampOnBlur</code> off and schema validation, add <code>noValidate</code> to the
          form: Base UI and React Aria set native validity from <code>min</code> and{' '}
          <code>max</code> and would block the native submit, which Radix does not.
        </p>
      </FormSection>
      <ApiReference props={[...numberFieldApi, ...numberFieldPartsApi]} />
    </ComponentDocPage>
  );
}
