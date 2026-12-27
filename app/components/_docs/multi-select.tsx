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

import { multiSelectApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/multi-select/default')),
    radix: lazy(() => import('../_examples/radix/multi-select/default')),
    aria: lazy(() => import('../_examples/aria/multi-select/default')),
  },
  trigger: {
    base: lazy(() => import('../_examples/base/multi-select/trigger')),
    radix: lazy(() => import('../_examples/radix/multi-select/trigger')),
    aria: lazy(() => import('../_examples/aria/multi-select/trigger')),
  },
  overflow: {
    base: lazy(() => import('../_examples/base/multi-select/overflow')),
    radix: lazy(() => import('../_examples/radix/multi-select/overflow')),
    aria: lazy(() => import('../_examples/aria/multi-select/overflow')),
  },
  'selected-list': {
    base: lazy(() => import('../_examples/base/multi-select/selected-list')),
    radix: lazy(() => import('../_examples/radix/multi-select/selected-list')),
    aria: lazy(() => import('../_examples/aria/multi-select/selected-list')),
  },
  grouped: {
    base: lazy(() => import('../_examples/base/multi-select/grouped')),
    radix: lazy(() => import('../_examples/radix/multi-select/grouped')),
    aria: lazy(() => import('../_examples/aria/multi-select/grouped')),
  },
  'custom-items': {
    base: lazy(() => import('../_examples/base/multi-select/custom-items')),
    radix: lazy(() => import('../_examples/radix/multi-select/custom-items')),
    aria: lazy(() => import('../_examples/aria/multi-select/custom-items')),
  },
  'with-icons': {
    base: lazy(() => import('../_examples/base/multi-select/with-icons')),
    radix: lazy(() => import('../_examples/radix/multi-select/with-icons')),
    aria: lazy(() => import('../_examples/aria/multi-select/with-icons')),
  },
  creatable: {
    base: lazy(() => import('../_examples/base/multi-select/creatable')),
    radix: lazy(() => import('../_examples/radix/multi-select/creatable')),
    aria: lazy(() => import('../_examples/aria/multi-select/creatable')),
  },
  'custom-create': {
    base: lazy(() => import('../_examples/base/multi-select/custom-create')),
    radix: lazy(() => import('../_examples/radix/multi-select/custom-create')),
    aria: lazy(() => import('../_examples/aria/multi-select/custom-create')),
  },
  'select-all': {
    base: lazy(() => import('../_examples/base/multi-select/select-all')),
    radix: lazy(() => import('../_examples/radix/multi-select/select-all')),
    aria: lazy(() => import('../_examples/aria/multi-select/select-all')),
  },
  'infinite-virtual': {
    base: lazy(() => import('../_examples/base/multi-select/infinite-virtual')),
    radix: lazy(() => import('../_examples/radix/multi-select/infinite-virtual')),
    aria: lazy(() => import('../_examples/aria/multi-select/infinite-virtual')),
  },
  'group-select': {
    base: lazy(() => import('../_examples/base/multi-select/group-select')),
    radix: lazy(() => import('../_examples/radix/multi-select/group-select')),
    aria: lazy(() => import('../_examples/aria/multi-select/group-select')),
  },
  'free-tags': {
    base: lazy(() => import('../_examples/base/multi-select/free-tags')),
    radix: lazy(() => import('../_examples/radix/multi-select/free-tags')),
    aria: lazy(() => import('../_examples/aria/multi-select/free-tags')),
  },
  'spanish-labels': {
    base: lazy(() => import('../_examples/base/multi-select/spanish-labels')),
    radix: lazy(() => import('../_examples/radix/multi-select/spanish-labels')),
    aria: lazy(() => import('../_examples/aria/multi-select/spanish-labels')),
  },
  'async-search': {
    base: lazy(() => import('../_examples/base/multi-select/async-search')),
    radix: lazy(() => import('../_examples/radix/multi-select/async-search')),
    aria: lazy(() => import('../_examples/aria/multi-select/async-search')),
  },
  'composed-async': {
    base: lazy(() => import('../_examples/base/multi-select/composed-async')),
    radix: lazy(() => import('../_examples/radix/multi-select/composed-async')),
    aria: lazy(() => import('../_examples/aria/multi-select/composed-async')),
  },
  'max-selected': {
    base: lazy(() => import('../_examples/base/multi-select/max-selected')),
    radix: lazy(() => import('../_examples/radix/multi-select/max-selected')),
    aria: lazy(() => import('../_examples/aria/multi-select/max-selected')),
  },
  'keep-search': {
    base: lazy(() => import('../_examples/base/multi-select/keep-search')),
    radix: lazy(() => import('../_examples/radix/multi-select/keep-search')),
    aria: lazy(() => import('../_examples/aria/multi-select/keep-search')),
  },
  disabled: {
    base: lazy(() => import('../_examples/base/multi-select/disabled')),
    radix: lazy(() => import('../_examples/radix/multi-select/disabled')),
    aria: lazy(() => import('../_examples/aria/multi-select/disabled')),
  },
  invalid: {
    base: lazy(() => import('../_examples/base/multi-select/invalid')),
    radix: lazy(() => import('../_examples/radix/multi-select/invalid')),
    aria: lazy(() => import('../_examples/aria/multi-select/invalid')),
  },
  'invalid-trigger': {
    base: lazy(() => import('../_examples/base/multi-select/invalid-trigger')),
    radix: lazy(() => import('../_examples/radix/multi-select/invalid-trigger')),
    aria: lazy(() => import('../_examples/aria/multi-select/invalid-trigger')),
  },
};

export function MultiSelectDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description: 'Choose several options with an inline search input.',
      source: readExampleSource(base, 'multi-select', 'default.tsx'),
      preview: renderPreview(previews['default']),
    },
    trigger: {
      title: 'Trigger summary',
      description: 'Use a button to summarize the selection and search in the popup.',
      source: readExampleSource(base, 'multi-select', 'trigger.tsx'),
      preview: renderPreview(previews['trigger']),
    },
    overflow: {
      title: 'Limit displayed chips',
      description: 'Show a count when the selection exceeds the visible chip limit.',
      source: readExampleSource(base, 'multi-select', 'overflow.tsx'),
      preview: renderPreview(previews['overflow']),
    },
    'selected-list': {
      title: 'Selected list',
      description: 'Place removable selected badges below the control.',
      source: readExampleSource(base, 'multi-select', 'selected-list.tsx'),
      preview: renderPreview(previews['selected-list']),
    },
    grouped: {
      title: 'Grouped options',
      description: 'Organize related options into groups and disable unavailable choices.',
      source: readExampleSource(base, 'multi-select', 'grouped.tsx'),
      preview: renderPreview(previews['grouped']),
    },
    'custom-items': {
      title: 'Custom items',
      description: 'Add an avatar and description to each option.',
      source: readExampleSource(base, 'multi-select', 'custom-items.tsx'),
      preview: renderPreview(previews['custom-items']),
    },
    'with-icons': {
      title: 'With icons',
      description: 'Compose icons in options and selected chips. You can use any icon library.',
      source: readExampleSource(base, 'multi-select', 'with-icons.tsx'),
      preview: renderPreview(previews['with-icons']),
    },
    'async-search': {
      title: 'Async search',
      description:
        'You own the options: set filter={false}, control the search text and pass loading while results update. Debouncing is not built in; the example composes a small debounced value and ignores stale responses. While loading, a visible row and a polite announcement say so and Create is unavailable.',
      source: readExampleSource(base, 'multi-select', 'async-search.tsx'),
      preview: renderPreview(previews['async-search']),
    },
    'composed-async': {
      title: 'Composed async search',
      description:
        'Async search works the same way when you compose the parts yourself: the search and selection options (filter, inputValue, onInputValueChange, loading) go on MultiSelectRoot, and MultiSelectEmpty renders the loading row.',
      source: readExampleSource(base, 'multi-select', 'composed-async.tsx'),
      preview: renderPreview(previews['composed-async']),
    },
    creatable: {
      title: 'Creatable',
      description:
        'Pass onCreate to offer a Create option when the search text matches no label. Return the created option, or a Promise of it; its value is selected and its label is shown. The option is a real item of the list, so arrow keys and a pointer reach it. Create is chosen explicitly: it is never highlighted by itself, and it is hidden while loading, at the selection limit, and when an existing label matches. If onCreate rejects, the text is kept and labels.createFailed is announced; returning nothing cancels silently.',
      source: readExampleSource(base, 'multi-select', 'creatable.tsx'),
      preview: renderPreview(previews['creatable']),
    },
    'custom-create': {
      title: 'Custom Create row',
      description:
        'Render your own Create row with MultiSelectList createItem and MultiSelectCreate. The render function receives the raw query, the row label and whether onCreate is running, so you can show a swatch, an icon or extra text without parsing the label.',
      source: readExampleSource(base, 'multi-select', 'custom-create.tsx'),
      preview: renderPreview(previews['custom-create']),
    },
    'select-all': {
      title: 'Select all',
      description:
        'Add hasSelectAll to MultiSelectList for a Select all row on top of the list. It is a real option that acts instead of being selected: Enter or a click selects every visible option (it passes the search, is loaded and is not disabled, up to maxSelected) and the row turns into Deselect all, which deselects those options. A search narrows what "all" means, and the text is kept. One polite message announces the new count, for example "3 selected". MultiSelectClear stays outside the list and clears the whole selection, free and created values included.',
      source: readExampleSource(base, 'multi-select', 'select-all.tsx'),
      preview: renderPreview(previews['select-all']),
    },
    'infinite-virtual': {
      title: 'Infinite scroll and virtualization',
      description:
        'Replace MultiSelectList with MultiSelectVirtualList for very large option sets: only the rows in view are in the DOM (a fixed itemSize, 32px by default), so 10,000 options stay fast. Add MultiSelectLoadMore for paging, with hasMore, loading, error and onLoadMore from your data source; it works with MultiSelectList too. The next page is requested once when the end is near, a slow page is announced politely, and a failed page (the third one fails once here) adds a Retry row that the keyboard reaches. Chips keep their labels for values that are no longer loaded, and valueOptions supplies labels for values restored before their page loads. Select all acts on every loaded option, rendered or not, and says so while more pages exist. Home and End edit the search text as in any combobox; arrows, Enter and the scroll follow the highlighted row, across pages. Keep the row renderer stable for large lists (declare it outside the component or wrap it in useCallback): React Aria builds every loaded row, and a new function renders them all again. Base UI and Radix use their own windowing (no extra dependency); React Aria uses its Virtualizer and ListBoxLoadMoreItem.',
      source: readExampleSource(base, 'multi-select', 'infinite-virtual.tsx'),
      preview: renderPreview(previews['infinite-virtual']),
    },
    'group-select': {
      title: 'Group select',
      description:
        'Add hasGroupToggle to MultiSelectList to turn each group header into a tri-state toggle: none, some or all of the enabled options of the group, within what the search leaves visible. It is the first option of its group, so the group keeps its role and name. Its state is in the accessible name ("Select Creative" / "Deselect Creative", plus "1 of 2 selected" when partial), in data-state and in the box, never in aria-checked. Use it together with hasSelectAll, or on its own.',
      source: readExampleSource(base, 'multi-select', 'group-select.tsx'),
      preview: renderPreview(previews['group-select']),
    },
    'free-tags': {
      title: 'Free tags',
      description:
        'With freeTags on the chips presentation, Enter (and each tagDelimiters key) turns the typed text into a value. Pasting delimited text adds several tags. Tags are deduplicated ignoring case, a typed label that names an option selects that option, and validateTag can reject a tag. Rejections are announced. Enter with no text, or with an active option, keeps its usual behavior, including submitting a form. Delimiters also work on virtual keyboards, where the key event does not identify the character. freeTags needs a value type that accepts any string and is ignored by the trigger presentation; a tags-only input gets no popup.',
      source: readExampleSource(base, 'multi-select', 'free-tags.tsx'),
      preview: renderPreview(previews['free-tags']),
    },
    'spanish-labels': {
      title: 'Spanish labels',
      description: 'Every user-facing and screen reader string can be overridden through labels.',
      source: readExampleSource(base, 'multi-select', 'spanish-labels.tsx'),
      preview: renderPreview(previews['spanish-labels']),
    },
    'max-selected': {
      title: 'Maximum selections',
      description: 'Prevent selecting more than the configured limit.',
      source: readExampleSource(base, 'multi-select', 'max-selected.tsx'),
      preview: renderPreview(previews['max-selected']),
    },
    'keep-search': {
      title: 'Keep search text',
      description:
        'By default the search text is cleared after selecting or deselecting an option, and focus stays in the input. Base UI and Radix chips close the list after selecting from a filtered list, which is the Base UI default (Base UI has no public way to reset the highlight after an external clear while open); ArrowDown reopens it, and selecting with an empty search leaves it open. React Aria and the Base UI and Radix trigger presentation keep the list open. The selection stays perceivable without the text: chips or the trigger summary update, options expose aria-selected, and a polite live region announces the change. Use keepSearchOnSelect to keep the text, for example to pick several matches of the same query. With keepSearchOnSelect, Base UI and Radix chips keep the list open to preserve the text; they reset it when the list closes.',
      source: readExampleSource(base, 'multi-select', 'keep-search.tsx'),
      preview: renderPreview(previews['keep-search']),
    },
    disabled: {
      title: 'Disabled',
      description: 'Disable the control and its selection actions.',
      source: readExampleSource(base, 'multi-select', 'disabled.tsx'),
      preview: renderPreview(previews['disabled']),
    },
    invalid: {
      title: 'Invalid with Field',
      description: 'Associate the control with a label and validation message.',
      source: readExampleSource(base, 'multi-select', 'invalid.tsx'),
      preview: renderPreview(previews['invalid']),
    },
    'invalid-trigger': {
      title: 'Invalid trigger',
      description: 'Show the invalid state on a trigger summary inside a Field.',
      source: readExampleSource(base, 'multi-select', 'invalid-trigger.tsx'),
      preview: renderPreview(previews['invalid-trigger']),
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
      name="multi-select"
      title="Multi Select"
      description="A searchable, composable multi-select with inline chips or a summary trigger."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="multi-select" />
      <UsageSection
        usage={`import { MultiSelect } from '@/components/multi-select';\n\nconst options = [\n  { value: 'design', label: 'Design' },\n  { value: 'engineering', label: 'Engineering' },\n];\n\n<MultiSelect options={options} aria-label="Teams" />`}
      />
      <p className="text-sm text-muted-foreground">
        <code>MultiSelect</code> is <code>MultiSelectRoot</code> with the default composition (chips
        with an input, and a list popup). Both share the search and selection options. The Root
        takes <code>children</code> and supports <code>presentation=&quot;trigger&quot;</code>; the
        preset takes <code>aria-label</code> and composes its own children.
      </p>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Multi Select">
        <p className="text-sm text-muted-foreground">
          When <code>name</code> is set, the selection is submitted through hidden native{' '}
          <code>select multiple</code> controls, one per position. A form reset restores its form
          data to <code>defaultValue</code> immediately, so <code>form.reset()</code> followed by{' '}
          <code>form.requestSubmit()</code> or <code>new FormData(form)</code> reads the defaults.
          The visible selection updates right after the reset event, on the next render. Controls
          that mount during that render (for example when <code>name</code> is added) start from the
          previous selection. For controlled usage, form data keeps following <code>value</code>;
          update it in response to <code>onValueChange</code>.
        </p>
      </FormSection>
      <ApiReference props={multiSelectApi} />
    </ComponentDocPage>
  );
}
