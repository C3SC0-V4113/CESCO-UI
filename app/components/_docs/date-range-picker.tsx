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

import { dateRangePickerApi, dateRangePickerPartsApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/date-range-picker/default')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/default')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/default')),
  },
  'with-field': {
    base: lazy(() => import('../_examples/base/date-range-picker/with-field')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/with-field')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/with-field')),
  },
  presets: {
    base: lazy(() => import('../_examples/base/date-range-picker/presets')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/presets')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/presets')),
  },
  'min-max': {
    base: lazy(() => import('../_examples/base/date-range-picker/min-max')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/min-max')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/min-max')),
  },
  'locale-es': {
    base: lazy(() => import('../_examples/base/date-range-picker/locale-es')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/locale-es')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/locale-es')),
  },
  'two-months': {
    base: lazy(() => import('../_examples/base/date-range-picker/two-months')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/two-months')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/two-months')),
  },
  form: {
    base: lazy(() => import('../_examples/base/date-range-picker/form')),
    radix: lazy(() => import('../_examples/radix/date-range-picker/form')),
    aria: lazy(() => import('../_examples/aria/date-range-picker/form')),
  },
};

export function DateRangePickerDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'Two text inputs in the locale format and a button that opens a range calendar. The value is { start, end } with ISO dates, or null for an empty end.',
      source: readExampleSource(base, 'date-range-picker', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    'with-field': {
      title: 'With Field',
      description:
        'Name the pair with FieldLegend and each input with its own aria-label, describe the format in plain sight with FieldDescription, and report errors with aria-invalid and aria-describedby on both inputs. The schema is yours: this one asks for both dates and an end that is not before the start.',
      source: readExampleSource(base, 'date-range-picker', 'with-field.tsx'),
      preview: renderPreview(previews['with-field']),
    },
    presets: {
      title: 'Presets',
      description:
        'Add shortcuts before the calendar. A preset is a label and a function of today, the locale and the first day of the week that returns an ISO range. Mix the built-in presets with your own. Without a presets prop the group lists the eight built-in ones.',
      source: readExampleSource(base, 'date-range-picker', 'presets.tsx'),
      preview: renderPreview(previews.presets),
    },
    'min-max': {
      title: 'Min, max and unavailable dates',
      description:
        'Bound the calendar with min and max, and block dates with isDateDisabled. The calendar disables them, a range cannot cross an unavailable day, and presets that do are disabled. A date typed outside the limits is still committed, so your schema can explain it.',
      source: readExampleSource(base, 'date-range-picker', 'min-max.tsx'),
      preview: renderPreview(previews['min-max']),
    },
    'locale-es': {
      title: 'Locale es-ES',
      description:
        'The typed format, the digits, the month and weekday names, the first day of the week and "This week" follow the locale. Override the English strings with labels and the aria-label props.',
      source: readExampleSource(base, 'date-range-picker', 'locale-es.tsx'),
      preview: renderPreview(previews['locale-es']),
    },
    'two-months': {
      title: 'Two months',
      description:
        'The calendar shows two months from the md breakpoint and one below it. Pass numberOfMonths to choose, and showWeekNumber to add week numbers.',
      source: readExampleSource(base, 'date-range-picker', 'two-months.tsx'),
      preview: renderPreview(previews['two-months']),
    },
    form: {
      title: 'Native form',
      description:
        'Set startName and endName to submit the ISO dates through two hidden inputs, and submit, reset or read them with FormData. The visible texts have no name.',
      source: readExampleSource(base, 'date-range-picker', 'form.tsx'),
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
      name="date-range-picker"
      title="Date Range Picker"
      description="A pair of date inputs you can type in or fill from a range calendar, with presets and an ISO { start, end } value that never depends on the time zone."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="date-range-picker" />
      <UsageSection
        usage={`import {\n  DateRangePicker,\n  DateRangePickerCalendar,\n  DateRangePickerContent,\n  DateRangePickerEndInput,\n  DateRangePickerGroup,\n  DateRangePickerSeparator,\n  DateRangePickerStartInput,\n  DateRangePickerTrigger,\n} from '@/components/date-range-picker';\n\n<DateRangePicker value={value} onValueChange={setValue}>\n  <DateRangePickerGroup>\n    <DateRangePickerStartInput />\n    <DateRangePickerSeparator />\n    <DateRangePickerEndInput />\n    <DateRangePickerTrigger />\n  </DateRangePickerGroup>\n  <DateRangePickerContent>\n    <DateRangePickerCalendar />\n  </DateRangePickerContent>\n</DateRangePicker>`}
      />
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            The value is <code>{'{ start, end }'}</code>, each an ISO <code>YYYY-MM-DD</code> string
            or <code>null</code>, the same on every base. Empty is{' '}
            <code>{'{ start: null, end: null }'}</code>, never a top-level <code>null</code>. Dates
            are converted to a <code>Date</code> only at local noon, so they never shift a day. The
            calendar is always Gregorian.
          </li>
          <li>
            Each input accepts the locale&apos;s numeric order (<code>12/31/2026</code> in en-US,{' '}
            <code>31/12/2026</code> in es-ES) with any separator, and ISO in every locale. A date
            reaches your form as soon as the text is complete, and blur or Enter reformats it, so
            Submit works on the first click.
          </li>
          <li>
            Text that is not a date is restored to the previous value and announced; use{' '}
            <code>onTextReject</code> for a visible message. A real date outside <code>min</code>{' '}
            and <code>max</code>, an unavailable one, a start with no end, or a start after the end
            is committed as typed. The picker never clears or swaps the other end for you.{' '}
            <code>useDateRangePicker().invalidReason</code> says why (<code>out-of-range</code>,{' '}
            <code>unavailable</code> or <code>order</code>) and your schema reports it.
          </li>
          <li>
            In the calendar the first click starts a range and is not emitted. The second click
            commits both ends and closes. A click before the first swaps them. With a complete range
            open, a click starts a new one instead of extending it. Escape or an outside click
            discards an unfinished click. A range cannot cross an unavailable day: while a start is
            chosen, the days past one are disabled, and React Aria also refuses a range picked
            across months with an announcement. A committed range with one end shows that day, and
            the next click starts a new range.
          </li>
          <li>
            If the typed end is before the start, the calendar shows the two in order while the
            value stays as typed.
          </li>
          <li>
            The calendar is a modal dialog. Focus lands on the start day, else today, else the first
            allowed day, never on a preset. Escape, a chosen range, a preset or Close return focus
            to the trigger. Outside content is inert while it is open.
          </li>
          <li>
            Today, the presets and the focus target are read from the clock when the calendar opens,
            never on the server. The text follows <code>en-US</code> on the server and the browser
            locale after hydration, like Number Field.
          </li>
          <li>
            The dialog opens and closes with the popover&apos;s short fade and zoom, and
            reduced-motion users get no animation. Month changes, days, the range highlight and
            presets do not animate.
          </li>
          <li>
            On every base the picker tracks the first click as <code>draft</code>. On Base UI and
            Radix it announces the first click and the chosen range through a polite live region.
            React Aria&apos;s calendar announces both itself, so on that base the region speaks for
            presets, clear, rejected text and a refused range only. React Aria also localizes the
            calendar names from the locale and ignores those entries of <code>labels</code>, and it
            marks today from the real clock, not from <code>today</code> or <code>timeZone</code>.
          </li>
          <li>
            Known limitation: the middle of a selected range is painted by the shipped calendar with{' '}
            <code>bg-muted</code>, which is about 1.09:1 against the popover in the light theme and
            1.18:1 in the dark one, below the 3:1 that WCAG 1.4.11 asks for the state of a control.
            The ends are a filled primary (above 3:1) and the middle text keeps 4.5:1, and every day
            in the range has <code>aria-selected</code>, so the range is also exposed to assistive
            technology and bounded by its strong ends. The picker does not restyle the vendored
            calendar. The upstream issue is drafted, and the e2e will assert 3:1 once the calendar
            styling is corrected.
          </li>
          <li>
            Always show the format in text next to the field, as in With Field. The placeholders
            disappear while typing, and the hidden hint is for assistive technology. Name the pair
            with a legend and each input with an <code>aria-label</code>. A page with several
            pickers should also name each trigger and dialog.
          </li>
        </ul>
      </section>
      <section id="keyboard" aria-labelledby="keyboard-heading" className="min-w-0 space-y-4">
        <h2 id="keyboard-heading" className="text-xl font-semibold tracking-tight">
          Keyboard
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            In either input: <kbd>Enter</kbd> commits, <kbd>Alt</kbd>+<kbd>↓</kbd> opens the
            calendar.
          </li>
          <li>
            In the grid: arrows move by day and week, <kbd>Home</kbd> and <kbd>End</kbd> go to the
            start and end of the week, <kbd>PageUp</kbd> and <kbd>PageDown</kbd> move a month,{' '}
            <kbd>Shift</kbd>+<kbd>PageUp</kbd> and <kbd>Shift</kbd>+<kbd>PageDown</kbd> move a year,{' '}
            <kbd>Enter</kbd> or <kbd>Space</kbd> choose the start, then the end, and <kbd>Esc</kbd>{' '}
            closes.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Date Range Picker">
        <p className="text-sm text-muted-foreground">
          Bind <code>value</code> and <code>onValueChange</code> to the form library as one object
          field, so <code>onValueChange</code> always sets the whole <code>{'{ start, end }'}</code>
          . Pass <code>aria-invalid</code> and <code>aria-describedby</code> to both inputs, and
          with React Hook Form give the start input the field <code>ref</code> so focus on error
          works. Validate each end as an ISO string and the order in your schema (<code>end</code>{' '}
          not before <code>start</code>), plus <code>min</code> and <code>max</code>. With{' '}
          <code>startName</code> and <code>endName</code> set, two hidden inputs submit the ISO
          dates and a form reset restores <code>defaultValue</code>. Native <code>required</code>{' '}
          cannot validate a hidden input, so add <code>noValidate</code> to the form and use your
          schema. Pressing Enter in an input commits the typed date before the form submits.
        </p>
      </FormSection>
      <ApiReference props={[...dateRangePickerApi, ...dateRangePickerPartsApi]} />
    </ComponentDocPage>
  );
}
