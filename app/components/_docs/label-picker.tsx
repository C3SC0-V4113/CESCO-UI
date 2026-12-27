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

import { labelPickerApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/label-picker/default')),
    radix: lazy(() => import('../_examples/radix/label-picker/default')),
    aria: lazy(() => import('../_examples/aria/label-picker/default')),
  },
  creatable: {
    base: lazy(() => import('../_examples/base/label-picker/creatable')),
    radix: lazy(() => import('../_examples/radix/label-picker/creatable')),
    aria: lazy(() => import('../_examples/aria/label-picker/creatable')),
  },
  createDialog: {
    base: lazy(() => import('../_examples/base/label-picker/create-dialog')),
    radix: lazy(() => import('../_examples/radix/label-picker/create-dialog')),
    aria: lazy(() => import('../_examples/aria/label-picker/create-dialog')),
  },
  colorPicker: {
    base: lazy(() => import('../_examples/base/label-picker/color-picker')),
    radix: lazy(() => import('../_examples/radix/label-picker/color-picker')),
    aria: lazy(() => import('../_examples/aria/label-picker/color-picker')),
  },
};

export function LabelPickerDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'Select only. You own the labels and the value is an array of label ids. Each chip and row has a decorative swatch; the name is always text.',
      source: readExampleSource(base, 'label-picker', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    creatable: {
      title: 'Creatable',
      description:
        'Pass onCreate to offer a Create row. The draft carries the typed name and the next palette color (the first one no label uses, then round-robin), and the row previews that color. You assign the id and store the label.',
      source: readExampleSource(base, 'label-picker', 'creatable.tsx'),
      preview: renderPreview(previews.creatable),
    },
    createDialog: {
      title: 'Create dialog',
      description:
        'Mount LabelPickerCreateDialog to pick a name and a color before creating. The Create row opens it with the typed text, and LabelPickerCreateTrigger (or useLabelPicker().createDialog.openDialog()) opens it from your own button. onCreate may be async: the dialog shows a pending state and stays open with an error if it rejects.',
      source: readExampleSource(base, 'label-picker', 'create-dialog.tsx'),
      preview: renderPreview(previews.createDialog),
    },
    colorPicker: {
      title: 'Color picker',
      description:
        'LabelColorPicker is a radio group of named swatches. Arrow keys move between swatches, the checked one has a solid border and a check, and its name is also shown as text. Mount LabelColorCustom inside it to accept a hex color.',
      source: readExampleSource(base, 'label-picker', 'color-picker.tsx'),
      preview: renderPreview(previews.colorPicker),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'composition', title: 'Composition' },
    { id: 'server-rendering', title: 'Server rendering' },
    { id: 'csp', title: 'Content Security Policy' },
    { id: 'colors', title: 'Colors' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'form', title: 'Form' },
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="label-picker"
      title="Label Picker"
      description="A composable picker for your own labels, with color swatches, built on Multi Select."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="label-picker" />
      <p className="text-sm text-muted-foreground">
        Label Picker depends on <code>@cesco/multi-select</code>, so the <code>@cesco</code>{' '}
        registry must be configured in <code>components.json</code> even when you install by URL. It
        adds no CSS: the default palette only uses the semantic tokens of your theme.
      </p>
      <UsageSection
        usage={`import {
  LabelPickerChipList,
  LabelPickerChips,
  LabelPickerContent,
  LabelPickerEmpty,
  LabelPickerInput,
  LabelPickerList,
  LabelPickerRoot,
} from '@/components/label-picker';

<LabelPickerRoot options={labels} value={ids} onValueChange={setIds}>
  <LabelPickerChips>
    <LabelPickerChipList />
    <LabelPickerInput aria-label="Labels" />
  </LabelPickerChips>
  <LabelPickerContent>
    <LabelPickerEmpty />
    <LabelPickerList />
  </LabelPickerContent>
</LabelPickerRoot>`}
      />
      <section id="composition" aria-labelledby="composition-heading" className="min-w-0 space-y-3">
        <h2 id="composition-heading" className="text-xl font-semibold tracking-tight">
          Composition
        </h2>
        <p className="text-sm text-muted-foreground">
          The parts you mount decide what the picker can do. Select-only is the usage above;{' '}
          <code>onCreate</code> on the root adds Create. Your labels live in <code>options</code> (
          <code>labels</code> is the UI strings), the picker keeps no copy, and the value is an
          array of ids. The parts wrap the Multi Select parts, so search, async options, limits and
          the form <code>name</code> behave the same, and <code>useMultiSelect</code> still works.
          <code>LabelPickerCreateDialog</code> is an opt-in part for a create with a name and a
          color (see Create dialog below). Editing and deleting labels will arrive as further opt-in
          parts that read the same state.
        </p>
      </section>
      <section
        id="server-rendering"
        aria-labelledby="server-rendering-heading"
        className="min-w-0 space-y-3"
      >
        <h2 id="server-rendering-heading" className="text-xl font-semibold tracking-tight">
          Server rendering
        </h2>
        <p className="text-sm text-muted-foreground">
          The picker itself is interactive, so <code>LabelPickerRoot</code> and its parts must be
          hydrated (in Astro, give the island a <code>client:*</code> directive). To show labels
          without JavaScript, import <code>LabelBadge</code> or <code>LabelSwatch</code> from{' '}
          <code>@/components/label-picker/label-badge</code>. That file is a server component: it
          has no <code>&apos;use client&apos;</code>, no hooks and no Multi Select import, so a page
          that only shows labels does not ship the picker. Pass <code>palette</code> if your labels
          use a custom palette. The helpers <code>resolveLabelColor</code> and{' '}
          <code>nextLabelColor</code> (in <code>@/lib/label-palette</code>) are plain functions.
        </p>
      </section>
      <section id="csp" aria-labelledby="csp-heading" className="min-w-0 space-y-3">
        <h2 id="csp-heading" className="text-xl font-semibold tracking-tight">
          Content Security Policy
        </h2>
        <p className="text-sm text-muted-foreground">
          Label colors work with <code>style-src &apos;self&apos;</code> (no{' '}
          <code>&apos;unsafe-inline&apos;</code>). A palette color is a static class, such as{' '}
          <code>bg-chart-1</code>, so the swatch needs no inline style. Give your own palette
          entries a <code>className</code> too, written as a literal so Tailwind sees it. A hex
          color, and a palette entry without a <code>className</code>, is applied to the swatch from
          JavaScript with the CSSOM (<code>style.setProperty</code>), which a strict policy allows,
          so it shows after hydration (the picker&apos;s <code>LabelSwatch</code> removes it again
          when the color changes). The server <code>LabelBadge</code> cannot do that: for a valid
          hex color, or a custom token without a <code>className</code>, it still writes an inline
          style, which a strict policy blocks, so the dot stays transparent until your policy allows
          it. Under a strict policy, render labels on the server only with palette tokens whose
          entries have a static fill class. An unknown token or an invalid hex falls back to a
          neutral class (<code>bg-muted-foreground</code>) with no inline style, so it stays visible
          under any policy.
        </p>
      </section>
      <section id="colors" aria-labelledby="colors-heading" className="min-w-0 space-y-3">
        <h2 id="colors-heading" className="text-xl font-semibold tracking-tight">
          Colors
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            A color is <code>{'{ token }'}</code> (one of chart-1 to chart-5, primary, destructive)
            or <code>{'{ hex }'}</code> from your own data. Pass <code>palette</code> to the root to
            offer other entries.
          </li>
          <li>
            The default palette follows your theme. It reads <code>--chart-1</code> to{' '}
            <code>--chart-5</code>, <code>--primary</code> and <code>--destructive</code>, so a
            colorful theme gives colorful swatches and a grayscale theme (like this site) gives
            shades. Nothing is added to your CSS.
          </li>
          <li>
            The swatch is decorative and the name is always text, so color is never the only signal.
            Chips stay neutral; only the dot carries the color.
          </li>
          <li>
            A hex color gets a derived black or white foreground. Palette entries have a foreground
            only where the theme tokens guarantee 4.5:1 in light and dark (only primary, paired with
            primary-foreground).
          </li>
          <li>New labels get the first palette color that no label uses, then go round-robin.</li>
          <li>
            The default swatch names are neutral (<code>Color 1</code> to <code>Color 7</code>)
            because the theme decides the hue: a hue name like Red would be wrong on a grayscale
            theme. Give your own entries real names, or rename the defaults with{' '}
            <code>labels.colorName</code>.
          </li>
          <li>
            In the color picker a swatch has a border of <code>foreground/40</code> that reads on
            grayscale tokens, and the checked one has a solid border and a check. Under reduced
            motion the check appears without scaling. The dialog animation comes from the vendored
            dialog: hide <code>[data-slot=&apos;dialog-content&apos;]</code> animations under{' '}
            <code>prefers-reduced-motion</code> in your CSS, as this site does.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Label Picker">
        <p className="text-sm text-muted-foreground">
          The form value is the array of label ids. Pass <code>value</code> and{' '}
          <code>onValueChange</code> from your form library, and <code>invalid</code> for the error
          state. With <code>name</code> the ids are also submitted natively.
        </p>
      </FormSection>
      <ApiReference props={labelPickerApi} />
    </ComponentDocPage>
  );
}
