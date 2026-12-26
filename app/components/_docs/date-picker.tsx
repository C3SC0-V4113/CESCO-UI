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

import { datePickerApi, datePickerPartsApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/date-picker/default')),
    radix: lazy(() => import('../_examples/radix/date-picker/default')),
    aria: lazy(() => import('../_examples/aria/date-picker/default')),
  },
  'with-field': {
    base: lazy(() => import('../_examples/base/date-picker/with-field')),
    radix: lazy(() => import('../_examples/radix/date-picker/with-field')),
    aria: lazy(() => import('../_examples/aria/date-picker/with-field')),
  },
  presets: {
    base: lazy(() => import('../_examples/base/date-picker/presets')),
    radix: lazy(() => import('../_examples/radix/date-picker/presets')),
    aria: lazy(() => import('../_examples/aria/date-picker/presets')),
  },
  'min-max': {
    base: lazy(() => import('../_examples/base/date-picker/min-max')),
    radix: lazy(() => import('../_examples/radix/date-picker/min-max')),
    aria: lazy(() => import('../_examples/aria/date-picker/min-max')),
  },
  'locale-es': {
    base: lazy(() => import('../_examples/base/date-picker/locale-es')),
    radix: lazy(() => import('../_examples/radix/date-picker/locale-es')),
    aria: lazy(() => import('../_examples/aria/date-picker/locale-es')),
  },
  form: {
    base: lazy(() => import('../_examples/base/date-picker/form')),
    radix: lazy(() => import('../_examples/radix/date-picker/form')),
    aria: lazy(() => import('../_examples/aria/date-picker/form')),
  },
};

export function DatePickerDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'A text input in the locale format and a button that opens the calendar. The value is an ISO date string, or null when empty.',
      source: readExampleSource(base, 'date-picker', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    'with-field': {
      title: 'With Field',
      description:
        'Label the input with FieldLabel, describe the format in plain sight with FieldDescription, and report errors with aria-invalid and FieldError. Pass aria-invalid and aria-describedby to DatePickerInput. When your own description names the format, the hidden hint drops it so it is not read twice.',
      source: readExampleSource(base, 'date-picker', 'with-field.tsx'),
      preview: renderPreview(previews['with-field']),
    },
    presets: {
      title: 'Presets',
      description:
        'Add shortcuts before the calendar. A preset is a label and a function of today, the locale and the first day of the week that returns an ISO date. Presets are plain buttons in a labelled group.',
      source: readExampleSource(base, 'date-picker', 'presets.tsx'),
      preview: renderPreview(previews.presets),
    },
    'min-max': {
      title: 'Min, max and unavailable dates',
      description:
        'Bound the calendar with min and max, and block dates with isDateDisabled. The calendar and the presets disable them. A date typed outside the limits is still committed, so your schema can explain it.',
      source: readExampleSource(base, 'date-picker', 'min-max.tsx'),
      preview: renderPreview(previews['min-max']),
    },
    'locale-es': {
      title: 'Locale es-ES',
      description:
        'The typed format, the digits, the month and weekday names and the first day of the week follow the locale. Override the English strings with labels and the aria-label props.',
      source: readExampleSource(base, 'date-picker', 'locale-es.tsx'),
      preview: renderPreview(previews['locale-es']),
    },
    form: {
      title: 'Native form',
      description:
        'Set name to submit the ISO value through a hidden input, and submit, reset or read it with FormData. The visible text has no name.',
      source: readExampleSource(base, 'date-picker', 'form.tsx'),
      preview: renderPreview(previews.form),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'behavior', title: 'Behavior' },
    { id: 'keyboard', title: 'Keyboard' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'form', title: 'Form' },
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="date-picker"
      title="Date Picker"
      description="A date field you can type in or pick from a calendar, with presets and an ISO value that never depends on the time zone."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="date-picker" />
      <UsageSection
        usage={`import { Field, FieldLabel } from '@/components/ui/field';\nimport {\n  DatePicker,\n  DatePickerCalendar,\n  DatePickerContent,\n  DatePickerGroup,\n  DatePickerInput,\n  DatePickerTrigger,\n} from '@/components/date-picker';\n\n<Field>\n  <FieldLabel htmlFor="due">Due date</FieldLabel>\n  <DatePicker value={value} onValueChange={setValue}>\n    <DatePickerGroup>\n      <DatePickerInput id="due" />\n      <DatePickerTrigger />\n    </DatePickerGroup>\n    <DatePickerContent>\n      <DatePickerCalendar />\n    </DatePickerContent>\n  </DatePicker>\n</Field>`}
      />
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            The value is an ISO <code>YYYY-MM-DD</code> string or <code>null</code>, a calendar date
            with no time and no time zone. It is converted to a <code>Date</code> only at local
            noon, so it never shifts a day. The calendar is always Gregorian.
          </li>
          <li>
            The input accepts the locale&apos;s numeric order (<code>12/31/2026</code> in en-US,{' '}
            <code>31/12/2026</code> in es-ES) with any separator, and ISO in every locale. Day and
            month take one or two digits, the year four, and eight bare digits are read in the
            locale order. It commits on blur and Enter, never on a keystroke.
          </li>
          <li>
            Text that is not a date is restored to the previous value and announced; use{' '}
            <code>onTextReject</code> for a visible message. A real date outside <code>min</code>{' '}
            and <code>max</code>, or one that <code>isDateDisabled</code> blocks, is committed as
            typed, like a native date input. <code>useDatePicker().invalidReason</code> tells your
            schema why.
          </li>
          <li>
            The calendar is a modal dialog. Focus lands on the selected day, else today, else the
            first allowed day, never on a preset. Escape, a chosen day, a preset or Close return
            focus to the trigger. Outside content is inert while it is open.
          </li>
          <li>
            Today, the presets and the focus target are read from the clock when the calendar opens,
            never on the server. The text follows <code>en-US</code> on the server and the browser
            locale after hydration, like Number Field.
          </li>
          <li>
            The calendar opening and closing uses the popover&apos;s short fade and zoom, and
            reduced-motion users get no animation. Month changes, days and presets do not animate.
          </li>
          <li>
            Selection is announced once through a polite live region. React Aria&apos;s calendar
            announces the chosen day itself, so on that base the region speaks for presets, clear
            and rejected text only.
          </li>
          <li>
            Always show the format in text next to the field, as in With Field. The placeholder
            disappears while typing, and the hidden hint is for assistive technology.
          </li>
          <li>
            A page with several pickers should name each trigger and dialog, for example{' '}
            <code>aria-label=&quot;Choose due date&quot;</code>. The range picker is a separate
            item.
          </li>
        </ul>
      </section>
      <section id="keyboard" aria-labelledby="keyboard-heading" className="min-w-0 space-y-4">
        <h2 id="keyboard-heading" className="text-xl font-semibold tracking-tight">
          Keyboard
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            In the input: <kbd>Enter</kbd> commits, <kbd>Alt</kbd>+<kbd>↓</kbd> opens the calendar.
          </li>
          <li>
            In the grid: arrows move by day and week, <kbd>Home</kbd> and <kbd>End</kbd> go to the
            start and end of the week, <kbd>PageUp</kbd> and <kbd>PageDown</kbd> move a month,{' '}
            <kbd>Shift</kbd>+<kbd>PageUp</kbd> and <kbd>Shift</kbd>+<kbd>PageDown</kbd> move a year,{' '}
            <kbd>Enter</kbd> or <kbd>Space</kbd> choose, <kbd>Esc</kbd> closes.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Date Picker">
        <p className="text-sm text-muted-foreground">
          Bind <code>value</code> and <code>onValueChange</code> to the form library and pass{' '}
          <code>aria-invalid</code> and <code>aria-describedby</code> to{' '}
          <code>DatePickerInput</code>. With React Hook Form give the input the field{' '}
          <code>ref</code> so focus on error works. Use <code>null</code> for empty and validate the
          ISO string in your schema, including <code>min</code> and <code>max</code>. With{' '}
          <code>name</code> set, a hidden input submits the ISO value and a form reset restores{' '}
          <code>defaultValue</code>. Native <code>required</code> cannot validate a hidden input, so
          add <code>noValidate</code> to the form and use your schema. Pressing Enter in the input
          commits the typed date before the form submits.
        </p>
      </FormSection>
      <ApiReference props={[...datePickerApi, ...datePickerPartsApi]} />
    </ComponentDocPage>
  );
}
