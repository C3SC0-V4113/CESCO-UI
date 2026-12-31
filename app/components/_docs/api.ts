import type { ApiProp } from './types';

export const passwordInputApi: ApiProp[] = [
  {
    name: 'showLabel',
    type: 'string',
    defaultValue: '"Show password"',
    description: 'Accessible name of the visibility control while the value is hidden.',
  },
  {
    name: 'hideLabel',
    type: 'string',
    defaultValue: '"Hide password"',
    description: 'Accessible name of the visibility control while the value is visible.',
  },
  {
    name: 'animation',
    type: "'auto' | 'always' | 'none'",
    defaultValue: '"auto"',
    description:
      'Icon swap animation. auto respects reduced motion, always ignores it, none disables it.',
  },
  {
    name: 'InputGroupInput attributes',
    type: 'InputGroupInput props (except type)',
    defaultValue: '—',
    description:
      'Accepts the underlying input props, including id, name, value, disabled, className, and ARIA attributes.',
  },
];

export const phoneInputApi: ApiProp[] = [
  {
    name: 'value',
    type: 'string',
    defaultValue: 'undefined',
    description: 'Controlled E.164 phone number.',
  },
  {
    name: 'onChange',
    type: '(value: string) => void',
    defaultValue: 'undefined',
    description: 'Called with the formatted E.164 value.',
  },
  {
    name: 'defaultCountry',
    type: 'CountryCode',
    defaultValue: '"US"',
    description: 'Initial country used to format national digits.',
  },
  {
    name: 'countries',
    type: 'CountryCode[]',
    defaultValue: 'all countries',
    description: 'Countries available in the picker.',
  },
  {
    name: 'pinnedCountries',
    type: 'CountryCode[]',
    defaultValue: '[]',
    description: 'Countries shown in the suggested group.',
  },
  {
    name: 'locale',
    type: 'string',
    defaultValue: '"en"',
    description: 'Locale used for country names and default picker labels.',
  },
  {
    name: 'countryLabel',
    type: 'string',
    defaultValue: '"Country"',
    description: 'Accessible name of the country picker.',
  },
  {
    name: 'searchPlaceholder',
    type: 'string',
    defaultValue: '"Search country"',
    description: 'Placeholder for the country search field.',
  },
  {
    name: 'emptyMessage',
    type: 'string',
    defaultValue: '"No results"',
    description: 'Message shown when country search has no matches.',
  },
  {
    name: 'pinnedGroupLabel',
    type: 'string',
    defaultValue: '"Suggested"',
    description: 'Heading for pinned countries.',
  },
  {
    name: 'allGroupLabel',
    type: 'string',
    defaultValue: '"All countries"',
    description: 'Heading for the complete country list.',
  },
  {
    name: 'placeholder',
    type: 'string',
    defaultValue: '"Phone number"',
    description: 'Placeholder for the phone number input.',
  },
  {
    name: 'ref',
    type: 'Ref<HTMLInputElement>',
    defaultValue: 'undefined',
    description: 'Ref forwarded to the phone number input.',
  },
  {
    name: 'InputHTMLAttributes',
    type: 'InputHTMLAttributes<HTMLInputElement> (except value, onChange, defaultValue)',
    defaultValue: '—',
    description:
      'Accepts standard input props such as id, disabled, className, and ARIA attributes.',
  },
];

export const phoneInputPartsApi: ApiProp[] = [
  {
    name: 'PhoneInputRoot',
    type: 'children, value, onChange, defaultCountry, country, onCountryChange, disabled, aria-invalid, locale, countryLabel, searchPlaceholder, emptyMessage, pinnedGroupLabel, allGroupLabel',
    defaultValue: 'defaultCountry="US"; locale="en"',
    description:
      'Provides shared state and overridable picker strings. value/onChange use E.164. Without PhoneInputCountry, foreign +codes stay international and the root country remains fixed; with an uncontrolled PhoneInputCountry mounted, international values select their country and pasted +codes switch the picker. country/onCountryChange optionally control the selected country.',
  },
  {
    name: 'PhoneInputCountry',
    type: 'pinnedCountries, countries, locale, countryLabel, searchPlaceholder, emptyMessage, pinnedGroupLabel, allGroupLabel',
    defaultValue: 'inherits picker options from PhoneInputRoot',
    description:
      'Renders the base-specific country picker. Picker options passed here override matching root options.',
  },
  {
    name: 'PhoneInputNumber',
    type: 'InputHTMLAttributes<HTMLInputElement> (except value, onChange, defaultValue)',
    defaultValue: 'placeholder="Phone number"',
    description:
      'Renders the formatted national number for the root calling code or keeps a foreign +code internationally formatted. Forwards input props and ref, including id and ARIA attributes.',
  },
  {
    name: 'PhoneInputNumber ref',
    type: 'Ref<HTMLInputElement>',
    defaultValue: 'undefined',
    description: 'Ref forwarded to the underlying number input.',
  },
];

export const multiSelectApi: ApiProp[] = [
  {
    name: 'options',
    type: 'readonly MultiSelectOption<T>[]',
    defaultValue: 'required',
    description:
      'Options have a string or number value, a label, and optional group and disabled fields.',
  },
  {
    name: 'value / defaultValue',
    type: 'readonly T[]',
    defaultValue: '[]',
    description:
      'Controlled or initial selected values. Native form reset restores defaultValue when uncontrolled; in controlled mode it calls onValueChange(defaultValue), and the owner must update value.',
  },
  {
    name: 'onValueChange',
    type: '(value: T[]) => void',
    defaultValue: 'undefined',
    description: 'Called when selection changes.',
  },
  {
    name: 'name',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Submits the selected values through hidden native multiple selects (one per position) with this name.',
  },
  {
    name: 'disabled / invalid',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Disable selection or expose its invalid state. The chips input sets aria-invalid in every base. In trigger mode, Base UI and Radix render a combobox with aria-invalid. React Aria renders a button, which does not support aria-invalid, so it sets data-invalid and relies on aria-describedby pointing to the error message; always pass aria-describedby when invalid.',
  },
  {
    name: 'maxSelected',
    type: 'number',
    defaultValue: 'unlimited',
    description: 'Maximum number of selected values.',
  },
  {
    name: 'inputValue / onInputValueChange',
    type: 'string / (value: string) => void',
    defaultValue: 'uncontrolled',
    description: 'Control search text, for example when loading results asynchronously.',
  },
  {
    name: 'keepSearchOnSelect',
    type: 'boolean',
    defaultValue: 'false',
    description:
      "Keep the typed search text after selecting or deselecting an option from the list. By default the text is cleared and focus stays in the input. Base UI and Radix chips close the list after selecting from a filtered list, which is the Base UI default (Base UI has no public way to reset the highlight after an external clear while open); ArrowDown reopens it. React Aria and the Base UI and Radix trigger presentation keep the list open. With keepSearchOnSelect, Base UI and Radix chips keep the list open to preserve the search text. The component does not clear the search when removing a chip, using Backspace or the clear button; on Base UI and Radix, moving focus to a chip removal button can close the list and reset the text. In controlled mode the text is cleared with onInputValueChange(''). Closing the list with Escape or by leaving the control resets text on Base UI and Radix.",
  },
  {
    name: 'loading',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Show a visible loading row (decorative spinner plus labels.loading) and announce it once when loading starts. Create is unavailable while loading, so a stale result is never taken as proof that nothing matches.',
  },
  {
    name: 'filter',
    type: 'boolean',
    defaultValue: 'true',
    description:
      'Filter options by the search text inside the component. Set false when you own the options (server search); the list then shows exactly what you pass. Debounce in your own code, as in the async search example.',
  },
  {
    name: 'onCreate',
    type: '(query: string) => MultiSelectOption<T> | null | undefined | Promise<...>',
    defaultValue: 'undefined',
    description:
      'Enables the Create option. It is offered when the trimmed search text matches no option or chip label (ignoring case), the list is not loading and maxSelected is not reached. Return the created option (a stable value and its label) to select it. Returning null or undefined cancels silently (for example a dismissed dialog); a rejection is a failure that keeps the text and announces labels.createFailed. A pending create is dropped when the selection is replaced from outside (a form library reset, a parent changing the value); the created option is then not added and labels.createDiscarded is announced. The result is applied against the state at that time: a reset, unmount or removed chip during the wait is respected, a controlled parent that rejects the value gets no success announcement, the search is cleared only if it was not edited meanwhile, and a second create is ignored while one is pending. With keepSearchOnSelect the same text does not offer Create again until it changes.',
  },
  {
    name: 'freeTags / tagDelimiters / validateTag',
    type: 'boolean / readonly string[] / (tag: string) => boolean',
    defaultValue: 'false / [] / undefined',
    description:
      'Chips presentation only, and only when T accepts any string (the types reject it otherwise; the trigger ignores it). Enter, or a delimiter key, adds the typed text as a value. Enter first activates an enabled active option; with none, it selects an exact enabled option match or adds a tag, and with no text it does nothing special (a form can still submit). A disabled exact match is never turned into a tag. Pasted text split by delimiters or line breaks adds several tags; rejected ones are dropped and counted in one message. IME composition and modifier keys are ignored.',
  },
  {
    name: 'labels',
    type: 'Partial<MultiSelectLabels>',
    defaultValue: 'English labels',
    description:
      'Override placeholder, searchPlaceholder, empty, loading, clear, remove, overflow, selectedCount, optionSelected, optionRemoved, create, created, createFailed, createDiscarded, actions, tagDuplicate, tagInvalid, tagsAdded, selectAll, deselectAll, selectGroup, deselectGroup, groupProgress, bulkActions, loadingMore, loadedMore, loadMoreFailed, retry, selectAllLoaded and deselectAllLoaded. The function labels (optionSelected, optionRemoved, create, created, createFailed, createDiscarded, tagDuplicate, tagInvalid, tagsAdded, overflow, selectedCount, remove) build the Create row text and the polite status messages, for example "Design selected, 2 selected".',
  },
  {
    name: 'presentation',
    type: '\"chips\" | \"trigger\"',
    defaultValue: '\"chips\"',
    description:
      'On MultiSelectRoot, choose the trigger presentation when composing a summary button.',
  },
  {
    name: 'MultiSelectChips / MultiSelectChipList / MultiSelectInput',
    type: 'composition',
    defaultValue: '—',
    description:
      'Compose the inline search control. ChipList max limits visible chips and displays an overflow count.',
  },
  {
    name: 'MultiSelectChipList / MultiSelectValue / MultiSelectSelectedList children',
    type: '(option: MultiSelectOption) => ReactNode',
    defaultValue: 'undefined',
    description:
      'Render custom content for each selected option. Value defaults to the selection count; lists default to labels.',
  },
  {
    name: 'MultiSelectTrigger / MultiSelectValue / MultiSelectSearch',
    type: 'composition',
    defaultValue: '—',
    description: 'Compose a summary trigger and a search field inside the popup.',
  },
  {
    name: 'MultiSelectContent / MultiSelectList / MultiSelectItem',
    type: 'composition',
    defaultValue: '—',
    description:
      'Render the popup. MultiSelectList accepts a function that receives an option; items accept custom children.',
  },
  {
    name: 'MultiSelectCreate / MultiSelectList createItem',
    type: '({ item, children }) / (item: Option) => ReactNode',
    defaultValue: 'plus icon and labels.create(query)',
    description:
      'The Create row is a real option of the list. MultiSelectList renders it for you; pass createItem to render your own with MultiSelectCreate. Its children can be a function that receives { query, label, pending }: the raw trimmed search text, the formatted row text, and whether onCreate is running. The row has data-slot="multi-select-create". The loading row that every MultiSelectContent shows while loading (below the search field in trigger mode) has data-slot="multi-select-loading", and a separate polite status region announces it so it never replaces a selection message.',
  },
  {
    name: 'MultiSelectList hasSelectAll / hasGroupToggle',
    type: 'boolean / boolean',
    defaultValue: 'false / false',
    description:
      'Opt-in bulk rows. hasSelectAll adds a Select all / Deselect all row on top; hasGroupToggle turns each group header into a tri-state toggle (the first option of its group). They are real options that act instead of being selected, like Create, because a listbox may only contain options: the state is in the accessible name ("Select all", "Deselect Fruit", sr-only "1 of 2 selected") and in data-state (all, some, none), never in aria-checked. "All" means the options that pass the search, are loaded (the rows hide while loading) and are not disabled, up to maxSelected; the search text is kept. Pressing a partial or empty row selects the rest, pressing a full row deselects those options. At the selection limit a row that has selected options becomes a deselect, and one with none is disabled. A row is also disabled when nothing is eligible. One message announces the count ("12 selected"). Rows have data-slot="multi-select-select-all" or "multi-select-group-toggle".',
  },
  {
    name: 'MultiSelectSelectAll / MultiSelectGroupToggle / MultiSelectList selectAllItem, groupToggleItem',
    type: '({ item, children }) / (item: Option) => ReactNode',
    defaultValue: 'tri-state box and labels.selectAll / selectGroup',
    description:
      'Render your own bulk rows, like createItem and MultiSelectCreate: pass selectAllItem or groupToggleItem to MultiSelectList and return MultiSelectSelectAll or MultiSelectGroupToggle with the item. Their children can be a function that receives { kind, group, state, selected, total, label }.',
  },
  {
    name: 'MultiSelectVirtualList',
    type: '{ children, itemSize?, maxHeight?, hasSelectAll?, createItem?, selectAllItem? }',
    defaultValue: 'itemSize 32, maxHeight 252',
    description:
      'Replaces MultiSelectList for very large option sets. Only the rows in view are rendered (a fixed itemSize and maxHeight in px at the default 16px text size; both grow with a larger default text size), so the DOM stays small whatever the number of options. Base UI and Radix use their own fixed-height windowing, with no extra dependency; groups are not supported there (a group is ignored). React Aria uses its Virtualizer, which also lays out groups; while virtual, its Select all and Create rows are top-level options so no hidden section header takes a row. aria-activedescendant always points at a rendered option: the highlighted row is scrolled into view from the keyboard. Base UI and Radix set aria-posinset and aria-setsize on every rendered row (the MultiSelectLoadMore total, plus the action rows; -1 while the total is unknown and more pages exist). React Aria derives aria-setsize from the loaded rows. Home and End edit the search text, as in any combobox. Select all acts on every loaded option, rendered or not. Rows keep data-slot="multi-select-item"; the Base UI and Radix scroller is data-slot="multi-select-virtual-scroller".',
  },
  {
    name: 'MultiSelectLoadMore',
    type: '{ hasMore, loading?, error?, total?, onLoadMore }',
    defaultValue: '—',
    description:
      'Infinite loading for MultiSelectList and MultiSelectVirtualList, placed in MultiSelectContent next to the list. hasMore says more pages exist. onLoadMore is called once per loaded page when the end of the list is near (a sentinel at the end of the list, or the rendered range of the virtual list), never again for the same page and search text, never while loading or after an error. Set hasMore to false when the data runs out: a page that adds no options does not ask again. loading shows a loading row; a page that takes more than a second is announced politely ("Loading more…") and the end of every page is announced ("100 options loaded"). error shows the message and adds a Retry option row to the list (an action row like Create, reachable with the arrow keys, never selected) that calls onLoadMore again. total is the number of options on the server when known; it feeds aria-setsize on Base UI and Radix. While more pages exist, Select all reads "Select all 50 loaded", because it acts on the loaded options only. Labels: loadingMore, loadedMore, loadMoreFailed, retry, selectAllLoaded, deselectAllLoaded. Status region: data-slot="multi-select-load-status"; Retry row: data-slot="multi-select-retry".',
  },
  {
    name: 'valueOptions',
    type: 'MultiSelectOption<T>[]',
    defaultValue: '[]',
    description:
      'Labels for selected values that are not in options, for example values restored from a form or a server when only the first page is loaded. The chips use them instead of the raw value. A value that was loaded once keeps its label while it stays selected, even after a new search or page replaced options, so you only need valueOptions for values that never were in options.',
  },
  {
    name: 'useMultiSelect() selectAll / clearAll / toggleGroup / getGroupState',
    type: '(items?) => boolean / () => boolean / (items) => boolean / (items) => { state, selected, total }',
    defaultValue: '—',
    description:
      'Bulk helpers for custom UIs, usable without the rows. selectAll() selects the enabled options the search leaves visible (or the items you pass), up to maxSelected. clearAll() clears the whole selection, free and created values included. toggleGroup(items) selects the enabled options of items that are not selected, or deselects them when all are selected, or when the limit is full and some are. getGroupState(items) returns state "all" | "some" | "none" with the counts of enabled options. Each change announces the new count once (labels.selectedCount) and returns true when the selection changed. The value stays a plain array.',
  },
  {
    name: 'useMultiSelect().cancelCreate',
    type: '() => void',
    defaultValue: '—',
    description:
      'Drops a pending onCreate, so its result is ignored. For an explicit form library reset, call cancelCreate whenever the pending operation must be invalidated, so the result is dropped silently. The automatic detection of a replaced value is only a safety net: it announces labels.createDiscarded, and it cannot see a reset that leaves the value unchanged (for example, a TanStack Form reset with nothing selected). Exported from each base as useMultiSelect and must be called inside the root.',
  },
  {
    name: 'MultiSelectGroup / MultiSelectLabel / MultiSelectEmpty',
    type: 'composition',
    defaultValue: '—',
    description: 'Group options, label groups, and show an empty or loading message.',
  },
  {
    name: 'MultiSelectSelectedList / MultiSelectClear',
    type: 'composition',
    defaultValue: '—',
    description: 'Place removable selected badges or a clear action inside the root.',
  },
];

export const confirmDialogApi: ApiProp[] = [
  {
    name: 'ConfirmDialog: open / defaultOpen',
    type: 'boolean',
    defaultValue: 'false',
    description: 'Controlled or initial open state.',
  },
  {
    name: 'ConfirmDialog: onOpenChange',
    type: '(open: boolean) => void',
    defaultValue: 'undefined',
    description:
      'Called when the open state changes. Escape, outside presses, and Cancel cannot close the dialog while onConfirm is pending, so they never reach this callback.',
  },
  {
    name: 'ConfirmDialog: errorMessage',
    type: 'string | ((error: unknown) => string)',
    defaultValue: 'error.message, then "Something went wrong. Please try again."',
    description: 'Text of the inline error shown by ConfirmDialogError after a rejection.',
  },
  {
    name: 'ConfirmDialog: pendingLabel',
    type: 'string',
    defaultValue: '"Working…"',
    description: 'Screen reader announcement while onConfirm is pending.',
  },
  {
    name: 'ConfirmDialogTrigger',
    type: 'Button props',
    defaultValue: 'variant="outline"',
    description:
      'A button that opens the dialog. Accepts the same variant and size props as Button.',
  },
  {
    name: 'ConfirmDialogAction: variant',
    type: '"default" | "destructive"',
    defaultValue: '"default"',
    description: 'Button variant of the action.',
  },
  {
    name: 'ConfirmDialogAction: onConfirm',
    type: '() => void | boolean | Promise<void | boolean>',
    defaultValue: 'undefined',
    description:
      'Runs on press. While a returned promise is pending the dialog is locked and the action shows a spinner, staying focusable (aria-busy on Base UI and Radix, the React Aria pending state with data-pending and aria-disabled on React Aria). A synchronous or missing onConfirm never shows the busy state. Resolve to close, reject to show the error and stay open, or return false to stay open silently.',
  },
  {
    name: 'ConfirmDialogCancel',
    type: 'Button props',
    defaultValue: '—',
    description: 'Closes the dialog. It is inert while onConfirm is pending.',
  },
  {
    name: 'ConfirmDialogBody',
    type: 'fieldset props and children, or (state: { pending: boolean }) => ReactNode',
    defaultValue: '—',
    description:
      'Slot for extra content such as a reason field. Its native controls are disabled while pending.',
  },
  {
    name: 'ConfirmDialogError',
    type: 'Alert props',
    defaultValue: '—',
    description:
      'Destructive alert with the message of the last rejection. Renders nothing otherwise. Place it above the footer.',
  },
  {
    name: 'ConfirmDialogContent, Header, Title, Description, Footer',
    type: 'AlertDialog parts',
    defaultValue: '—',
    description: 'Layout parts from the shadcn alert-dialog, forwarded with their own props.',
  },
  {
    name: 'useConfirm(defaults?)',
    type: '{ confirm: (options: ConfirmOptions) => Promise<boolean>; dialog: ReactNode }',
    defaultValue: '—',
    description:
      'Imperative API without a provider. Render dialog once. confirm resolves true after a successful confirmation and false on cancel, Escape, or unmount. Calls made before the dialog mounts, such as from a child effect, wait in the queue. Calls made after unmount resolve false immediately. In development a warning is logged once if confirm is called but no dialog is rendered. Concurrent calls are queued and shown one at a time, in call order.',
  },
  {
    name: 'ConfirmOptions',
    type: '{ title, description?, confirmLabel?, cancelLabel?, variant?, onConfirm?, body?, errorMessage?, pendingLabel? }',
    defaultValue: 'confirmLabel "Confirm", cancelLabel "Cancel"',
    description:
      'Options of confirm(). body is a node or a function receiving { pending }. defaults of useConfirm and ConfirmProvider fill the missing labels, variant, errorMessage, and pendingLabel.',
  },
  {
    name: 'ConfirmProvider',
    type: 'defaults and children',
    defaultValue: '—',
    description: 'Renders the dialog and provides confirm to descendants.',
  },
  {
    name: 'useConfirmContext()',
    type: '{ confirm: (options: ConfirmOptions) => Promise<boolean> }',
    defaultValue: '—',
    description: 'Returns confirm from the closest ConfirmProvider and throws without one.',
  },
];

export const copyButtonApi: ApiProp[] = [
  {
    name: 'value',
    type: 'string | (() => string | Promise<string>)',
    defaultValue: 'required',
    description:
      'Text to copy, or a function that returns it (optionally asynchronously) on press.',
  },
  {
    name: 'children',
    type: 'ReactNode',
    defaultValue: 'undefined',
    description: 'Visible content next to the icon. Without it the button is icon-only.',
  },
  {
    name: 'timeout',
    type: 'number',
    defaultValue: '2000',
    description: 'Milliseconds before the copied or failed state returns to idle.',
  },
  {
    name: 'labels',
    type: 'Partial<CopyButtonLabels>',
    defaultValue: '{ copy: "Copy", copied: "Copied", failed: "Copy failed" }',
    description:
      'Accessible name of an icon-only button (copy) and the live region announcements (copied, failed).',
  },
  {
    name: 'icon',
    type: 'ReactNode',
    defaultValue: 'undefined',
    description: 'Icon shown while idle. Defaults to the copy icon of your icon library.',
  },
  {
    name: 'copiedIcon',
    type: 'ReactNode',
    defaultValue: 'undefined',
    description: 'Icon shown after a successful copy. Defaults to a check.',
  },
  {
    name: 'failedIcon',
    type: 'ReactNode',
    defaultValue: 'undefined',
    description: 'Icon shown after a failed copy. Defaults to an X.',
  },
  {
    name: 'animation',
    type: "'auto' | 'always' | 'none'",
    defaultValue: '"auto"',
    description:
      'Icon swap animation. auto respects reduced motion, always ignores it, none disables it.',
  },
  {
    name: 'onCopy',
    type: '(value: string) => void',
    defaultValue: 'undefined',
    description: 'Called with the copied text after it reached the clipboard.',
  },
  {
    name: 'onError',
    type: '(error: unknown) => void',
    defaultValue: 'undefined',
    description: 'Called when resolving the value or writing to the clipboard fails.',
  },
  {
    name: 'Button attributes',
    type: 'Button props (except children)',
    defaultValue: '—',
    description:
      'Accepts the underlying Button props, including variant (default "outline"), size (default "icon", or "default" with children), disabled, className, and ARIA attributes. Its own value prop is the text to copy, not the native button value attribute. A click handler (onPress on React Aria) runs before the copy and cannot cancel it; use onCopy and onError for the result.',
  },
];

export const toggletipApi: ApiProp[] = [
  {
    name: 'open',
    type: 'boolean',
    defaultValue: 'undefined',
    description: 'Controlled open state. While true the panel stays open like a pinned one.',
  },
  {
    name: 'defaultOpen',
    type: 'boolean',
    defaultValue: 'false',
    description: 'Initial open state when uncontrolled. The panel starts pinned.',
  },
  {
    name: 'onOpenChange',
    type: '(open: boolean) => void',
    defaultValue: 'undefined',
    description:
      'Called when the panel should open or close. A controlled consumer may reject the change.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Disables hover and activation and closes an open panel without calling onOpenChange. Controlled users should also set open to false.',
  },
  {
    name: 'delay',
    type: 'number',
    defaultValue: '200',
    description: 'Milliseconds the mouse rests on the button before the panel opens.',
  },
  {
    name: 'closeDelay',
    type: 'number',
    defaultValue: '150',
    description:
      'Milliseconds before a hover-opened panel closes after the pointer leaves the button, the panel and the area between them.',
  },
  {
    name: 'ToggletipTrigger label',
    type: 'string',
    defaultValue: '"More information"',
    description:
      'Accessible name of the button. Custom children, such as another icon, replace the default info icon.',
  },
  {
    name: 'ToggletipTrigger attributes',
    type: 'Button props',
    defaultValue: '—',
    description:
      'Accepts the Button props, including variant, size, className and ARIA attributes.',
  },
  {
    name: 'ToggletipContent announcement',
    type: 'string',
    defaultValue: 'text content of the panel',
    description:
      'Plain-text sentence sent to the live region. Set it when the content is rich or visually structured.',
  },
  {
    name: 'ToggletipContent attributes',
    type: 'Popover content props',
    defaultValue: '—',
    description:
      'Accepts the Popover content props: side, align, sideOffset, alignOffset and className. Defaults to side "top" with an 8px offset.',
  },
  {
    name: 'useToggletip',
    type: '() => { open: boolean; setOpen: (open: boolean) => void }',
    defaultValue: '—',
    description:
      'Reads the state inside a Toggletip. setOpen(true) pins the panel and setOpen(false) closes it.',
  },
];

export const truncatedTextApi: ApiProp[] = [
  {
    name: 'TruncatedTextStatic',
    type: 'span props (except title)',
    defaultValue: '—',
    description:
      'The default. The text that is cut off, with the clamp as CSS in the server HTML and no context, state or effects. It lives in a file without "use client": import it from components/truncated-text-static in a Server Component to ship no JavaScript. Accepts the native span props, including id, dir, className and ref. It adds no tab stop, no ARIA attributes and no title.',
  },
  {
    name: 'lines',
    type: "1 | 2 | 3 | 4 | 5 | 6 | 'none'",
    defaultValue: '1',
    description:
      "Lines to show before the text is cut off with an ellipsis. 'none' shows all of it. The clamp is in the server HTML. Print shows the full text.",
  },
  {
    name: 'width',
    type: "'none' | 'full' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'",
    defaultValue: '"full"',
    description:
      'Maximum width of the text, from the theme max-width scale. "none" sets no maximum. Use className for any other layout.',
  },
  {
    name: 'TruncatedTextContent',
    type: 'span props (except title)',
    defaultValue: '—',
    description:
      'The measured part. Inside a TruncatedText it renders the same clamped text and also measures the overflow. Outside a root it falls back to TruncatedTextStatic. Takes the same lines, width and span props.',
  },
  {
    name: 'truncatedTextVariants',
    type: '({ lines?, width?, className? }) => string',
    defaultValue: '—',
    description:
      'Returns the clamp and width classes as a string. A plain function from lib/truncated-text-variants with no React, so it works in an Astro template, plain HTML or any other framework that uses Tailwind CSS.',
  },
  {
    name: 'TruncatedText',
    type: '{ children?: ReactNode }',
    defaultValue: '—',
    description:
      'Optional root that turns on measuring. Provides the state to one TruncatedTextContent and to useTruncatedText, and renders no DOM. Needs hydration. Use one Content per Root.',
  },
  {
    name: 'data-truncated',
    type: 'attribute',
    defaultValue: '—',
    description:
      'Set on TruncatedTextContent inside a TruncatedText while the text is cut off right now. Never set without a root.',
  },
  {
    name: 'useTruncatedText',
    type: '() => { isTruncated: boolean | null }',
    defaultValue: '—',
    description:
      'Reads the state inside a TruncatedText and throws outside one. null means not measured yet (server, first client render, or no ResizeObserver); false means the text fits or has no clamp.',
  },
];

export const numberFieldApi: ApiProp[] = [
  {
    name: 'value',
    type: 'number | null',
    defaultValue: 'undefined',
    description: 'Controlled value. null is the empty field. The value is never NaN.',
  },
  {
    name: 'defaultValue',
    type: 'number | null',
    defaultValue: 'null',
    description: 'Initial value of an uncontrolled field. A form reset restores it.',
  },
  {
    name: 'onValueChange',
    type: '(value: number | null) => void',
    defaultValue: 'undefined',
    description:
      'Called with the new value. It is reliable after a commit (blur, Enter, step, paste, clear, reset). While typing, Base emits on every readable keystroke, Radix emits when the text parses, and Aria emits on commit only.',
  },
  {
    name: 'min',
    type: 'number',
    defaultValue: 'undefined',
    description: 'Lowest value. When it is 0 or more, the minus sign cannot be typed.',
  },
  {
    name: 'max',
    type: 'number',
    defaultValue: 'undefined',
    description: 'Highest value.',
  },
  {
    name: 'step',
    type: 'number',
    defaultValue: 'undefined',
    description:
      'Granularity. Left unset it means "any": arrows move by 1 (0.01 for percent) and the value never snaps. Set it for step validation: Aria snaps to it on blur and Base validates it on submit when min is set. Page keys step ten times as far on every base, and so does Shift with the arrow keys on Base UI and Radix (React Aria ignores Shift).',
  },
  {
    name: 'locale',
    type: 'string',
    defaultValue: 'runtime locale',
    description:
      'BCP 47 locale for formatting and parsing. Server rendering uses en-US, so pass it explicitly when the initial value is rendered on the server.',
  },
  {
    name: 'formatOptions',
    type: 'Intl.NumberFormatOptions',
    defaultValue: 'undefined',
    description:
      'Intl.NumberFormat options: currency, percent, units, fraction digits. The resolved fraction digits are applied to the committed value, so what is stored matches what is shown.',
  },
  {
    name: 'clampOnBlur',
    type: 'boolean',
    defaultValue: 'true',
    description:
      'Clamp to min and max when the field commits, and announce the change. Turn it off to keep the typed value and report the error through your form.',
  },
  {
    name: 'allowWheel',
    type: 'boolean',
    defaultValue: 'false',
    description: 'Let the mouse wheel step the focused field.',
  },
  {
    name: 'pasteErrorMessage',
    type: 'string',
    defaultValue: '"Couldn\'t read pasted number"',
    description:
      'Announced when pasted text cannot be read as a number. Typed input follows the locale separators; only paste reads the swapped convention. Pasted text in the other convention is accepted when both separators appear (es-ES "1,234.50" is 1234.5) and rejected when it is ambiguous or misplaces the group separators. The previous value is kept.',
  },
  {
    name: 'onPasteReject',
    type: '(text: string) => void',
    defaultValue: 'undefined',
    description:
      'Called with the pasted text when it is rejected, so the app can show visible feedback next to the screen reader announcement.',
  },
  {
    name: 'roleDescription',
    type: 'string',
    defaultValue: '"Number field"',
    description:
      'Accessible role description of the input. Aria localizes its own text when this is not set.',
  },
  {
    name: 'children',
    type: 'ReactNode',
    defaultValue: 'required',
    description: 'The parts of the field: a group holding the input, plus any addons or steppers.',
  },
  {
    name: 'name, form, disabled, readOnly, required',
    type: 'string | boolean',
    defaultValue: 'undefined',
    description:
      'When name is set, the field submits the raw number (1234.5), or an empty string for null. The id of the field lives on NumberFieldInput.',
  },
];

export const numberFieldPartsApi: ApiProp[] = [
  {
    name: 'NumberField',
    type: 'component',
    defaultValue: '—',
    description: 'Root. Owns the value, locale and live region.',
  },
  {
    name: 'NumberFieldGroup',
    type: 'InputGroup',
    defaultValue: '—',
    description: 'Border, focus ring and invalid styling around the input, addons and steppers.',
  },
  {
    name: 'NumberFieldInput',
    type: 'input props',
    defaultValue: '—',
    description:
      'The text input. It accepts the native input attributes: id (match FieldLabel htmlFor), aria-*, placeholder, className, events and ref. The field owns type, value, defaultValue, inputMode, min, max, step and name, so those are not accepted. The input is a text input with aria-roledescription, not a spinbutton.',
  },
  {
    name: 'NumberFieldIncrement, NumberFieldDecrement',
    type: 'button props',
    defaultValue: '"Increase", "Decrease"',
    description:
      'Optional stepper buttons. Override the accessible name with aria-label. They are skipped by Tab and disabled at the bounds. Aria keeps its localized names when aria-label is not set.',
  },
  {
    name: 'NumberFieldAddon',
    type: 'InputGroupAddon props',
    defaultValue: '—',
    description: 'Prefix or suffix, such as a unit. The input is described by it.',
  },
];

export const moneyFieldApi: ApiProp[] = [
  {
    name: 'currency',
    type: 'string',
    defaultValue: 'required',
    description: 'ISO 4217 currency code.',
  },
  {
    name: 'valueUnit',
    type: '"major" | "minor"',
    defaultValue: '"major"',
    description:
      'What value, defaultValue, onValueChange, min, max and step hold. Major is a decimal amount (12.34). Minor is an integer count of the smallest unit (1234). Native form submission with name still posts the major amount, so use a form library when you store minor units.',
  },
  {
    name: 'minorUnitDigits',
    type: 'number',
    defaultValue: 'currency digits',
    description:
      'Digits of the minor unit. The default comes from Intl (CLDR): USD 2, JPY 0, KWD 3. Some currencies differ from ISO 4217 (HUF, IDR, COP), so set it when your backend or payment provider disagrees.',
  },
  {
    name: 'formatOptions',
    type: 'MoneyFormatOptions',
    defaultValue: 'undefined',
    description:
      'Display options only: currencyDisplay, currencySign, signDisplay (except "never", which would drop the sign of a negative amount), useGrouping and minimumIntegerDigits, plus minimumFractionDigits and maximumFractionDigits when allowDecimals is true (never above the minor unit digits in minor mode). Options that change the number or its precision, such as notation, roundingIncrement and significant digits, are not accepted and are ignored.',
  },
  {
    name: 'allowDecimals',
    type: 'boolean',
    defaultValue: 'true',
    description:
      'Whether the field takes cents. With false it shows and accepts whole amounts only: the fraction digits are 0, a typed decimal separator is rejected like any invalid character, and a pasted decimal amount is rejected with the paste error. Incoming values round to whole major units (half away from zero), min rounds up, max rounds down and step is a whole number of at least 1, so the text, onValueChange and the form value agree. It wins over formatOptions fraction digits. If no whole amount fits min and max, both collapse to the whole amount nearest their midpoint, a value takes that amount too, and development logs an error. In minor mode $12 is 1200.',
  },
  {
    name: 'children',
    type: 'ReactNode',
    defaultValue: 'required',
    description:
      'The parts of the field, the same as Number Field: a group holding the input, plus any addons or steppers. The input id lives on the input part.',
  },
  {
    name: 'NumberField props',
    type: 'NumberField props (except formatOptions)',
    defaultValue: '—',
    description:
      'Accepts locale, min, max, step, clampOnBlur, disabled, name and the rest of the number field root props.',
  },
];

export const datePickerApi: ApiProp[] = [
  {
    name: 'value',
    type: 'string | null',
    defaultValue: 'undefined',
    description:
      'Controlled value: an ISO date such as "2026-12-31", or null when empty. Anything that is not a real calendar date (2026-02-30) is read as null. The value is never an empty string and never a Date.',
  },
  {
    name: 'defaultValue',
    type: 'string | null',
    defaultValue: 'null',
    description: 'Initial value of an uncontrolled picker. A form reset restores it.',
  },
  {
    name: 'onValueChange',
    type: '(value: string | null) => void',
    defaultValue: 'undefined',
    description:
      'Called after a commit: blur or Enter in the input, a chosen day, a preset, clear or reset. Not called on every keystroke, so a half-typed date never reaches your form state.',
  },
  {
    name: 'min',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Earliest ISO date. Earlier days and presets are disabled. A typed date before it is still committed, so your schema can report it; read useDatePicker().invalidReason.',
  },
  {
    name: 'max',
    type: 'string',
    defaultValue: 'undefined',
    description: 'Latest ISO date. Same rules as min.',
  },
  {
    name: 'isDateDisabled',
    type: '(iso: string) => boolean',
    defaultValue: 'undefined',
    description:
      'Marks a date as unavailable. It is disabled in the calendar and in the presets. A typed unavailable date is committed and reported as "unavailable".',
  },
  {
    name: 'locale',
    type: 'string',
    defaultValue: 'runtime locale (en-US on the server)',
    description:
      'BCP 47 locale. It sets the order of the typed text, the digits, every name in the calendar and the first day of the week. The calendar is always Gregorian, even in locales such as th-TH and ar-SA.',
  },
  {
    name: 'timeZone',
    type: 'string',
    defaultValue: 'runtime time zone',
    description:
      'IANA time zone used to compute today for the presets and the default month. It does not shift the value. React Aria marks today in the grid with the real clock and the local time zone.',
  },
  {
    name: 'today',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'ISO date to use as today, for tests and fixed previews. It drives the presets and the default month. React Aria marks today in the grid with the real clock instead.',
  },
  {
    name: 'open, defaultOpen, onOpenChange',
    type: 'boolean, boolean, (open: boolean) => void',
    defaultValue: 'undefined, false',
    description:
      'Control the calendar dialog. Today, the presets and the focus target are read after hydration, so defaultOpen renders the dialog empty on the server.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    defaultValue: 'false',
    description: 'Disables the input, the trigger, the clear button and the hidden input.',
  },
  {
    name: 'readOnly',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'The text is selectable but not editable, the trigger and the presets are inert, and the hidden input still submits.',
  },
  {
    name: 'required',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Sets aria-required on the input. Native validation cannot read the hidden input, so validate with a schema and add noValidate to the form.',
  },
  {
    name: 'name',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Name of the hidden input that submits the ISO value ("" when empty). The visible input has no name, because its text is formatted for the locale.',
  },
  {
    name: 'form',
    type: 'string',
    defaultValue: 'undefined',
    description: 'The form the hidden input belongs to.',
  },
  {
    name: 'dir',
    type: "'ltr' | 'rtl'",
    defaultValue: 'page direction',
    description:
      'Direction of the calendar. The input is always left to right, because dates are digits.',
  },
  {
    name: 'labels',
    type: 'Partial<DatePickerLabels>',
    defaultValue: 'English strings',
    description:
      'Strings that no part renders: announcements (selectedDate, cleared, rejectUnparseable), the hidden hint, the close button, the default preset names (today, yesterday, tomorrow, inSevenDays) and the calendar names (todayPrefix, selectedSuffix, previousMonth, nextMonth, navigation, monthDropdown, yearDropdown, weekNumber, weekNumberHeader). todayPrefix starts the name of today in the grid and today names the Today preset, so each has its own key. On React Aria the calendar names are ignored, because React Aria localizes them from the locale. Names of parts you render are aria-label props instead.',
  },
  {
    name: 'onTextReject',
    type: "(text: string, reason: 'unparseable') => void",
    defaultValue: 'undefined',
    description:
      'Called when typed text is not a date. The previous value is restored and announced; use this to show a visible message.',
  },
];

export const datePickerPartsApi: ApiProp[] = [
  {
    name: 'DatePicker',
    type: 'component',
    defaultValue: '—',
    description:
      'Root. Owns the value, the text, the open state, the hidden input and the live region. It renders no calendar itself.',
  },
  {
    name: 'DatePickerGroup',
    type: 'InputGroup',
    defaultValue: '—',
    description: 'Border, focus ring and invalid styling around the input, clear and trigger.',
  },
  {
    name: 'DatePickerInput',
    type: 'input props',
    defaultValue: '—',
    description:
      'The text input. It accepts the native input attributes: id (match FieldLabel htmlFor), aria-* (pass aria-invalid and aria-describedby here), placeholder (defaults to an example date such as 12/31/2026), autoComplete (off; use "bday" for a birthday), className, events and ref. The picker owns type, value, inputMode, name, min, max and dir. It commits on blur and Enter, accepts the locale order and ISO in every locale, and opens the calendar with Alt+Down.',
  },
  {
    name: 'DatePickerClear',
    type: 'button props',
    defaultValue: 'aria-label "Clear date"',
    description:
      'Optional. Empties the field, announces it and moves focus to the input. It is not rendered while the field is empty.',
  },
  {
    name: 'DatePickerTrigger',
    type: 'button props',
    defaultValue: 'aria-label "Choose date"',
    description:
      'The button that opens the calendar, 24px square inside the group. Give it a specific aria-label when a page has several pickers.',
  },
  {
    name: 'DatePickerContent',
    type: 'div props',
    defaultValue: 'aria-label "Choose date"',
    description:
      'The modal dialog under the trigger, with a Close button. aria-label names the dialog; every other attribute goes to the layout element inside it. Focus lands on the selected day (else today, else the first allowed day) and returns to the trigger.',
  },
  {
    name: 'DatePickerPresets',
    type: '{ presets?: DatePreset[] } & div props',
    defaultValue: 'aria-label "Presets"',
    description:
      'A group of buttons, before the calendar in the tab order. They are actions, not a selection. Without presets it lists Today, Yesterday, Tomorrow and In 7 days. Pass children to compose DatePickerPreset buttons yourself. A preset outside min and max is disabled.',
  },
  {
    name: 'DatePickerPreset',
    type: '{ preset: DatePreset } & button props',
    defaultValue: '—',
    description: 'One preset button. Its label comes from the preset.',
  },
  {
    name: 'DatePickerCalendar',
    type: "{ captionLayout?: 'label' | 'dropdown'; numberOfMonths?: number; showWeekNumber?: boolean; className?: string }",
    defaultValue: '—',
    description:
      'The shadcn calendar for your base, wired to the picker. The picker owns the selection, limits, locale, week start, names and today, so those are not accepted.',
  },
  {
    name: 'DatePreset',
    type: '{ id: string; label: string; value: (context) => string }',
    defaultValue: '—',
    description:
      'context is { today, locale, weekStartsOn } and value returns an ISO date. Use addDays, startOfWeek and the other helpers of lib/date-iso. Presets are computed with ISO arithmetic, so there is no daylight saving drift.',
  },
  {
    name: 'useDatePicker',
    type: '() => DatePickerState',
    defaultValue: '—',
    description:
      'For custom parts: value, setValue, clear, open, setOpen, text, locale, weekStartsOn, today(), min, max, isDisabled(iso), format(iso), formatExample, invalidReason (null, "out-of-range" or "unavailable"), disabled and readOnly.',
  },
];

export const dateRangePickerApi: ApiProp[] = [
  {
    name: 'value',
    type: '{ start: string | null; end: string | null }',
    defaultValue: 'undefined',
    description:
      'Controlled range of ISO dates such as "2026-12-31". The same shape on every base. Empty is { start: null, end: null }, never a top-level null, and the picker never emits a bare null or an empty string. A date that is not real (2026-02-30) is read as null.',
  },
  {
    name: 'defaultValue',
    type: '{ start: string | null; end: string | null }',
    defaultValue: '{ start: null, end: null }',
    description: 'Initial range of an uncontrolled picker. A form reset restores it.',
  },
  {
    name: 'onValueChange',
    type: '(value: { start: string | null; end: string | null }) => void',
    defaultValue: 'undefined',
    description:
      'Called with the whole range, never a partial update. A date typed in either input reaches it as soon as the text is a complete date (or empty), so a blur never moves the form under a pointer click. In the calendar the first click is a draft that is not emitted. The range is emitted when the second click, a preset, clear or a form reset commits it. A range with one end, or an end before the start, is a valid value your schema can report on.',
  },
  {
    name: 'min',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Earliest ISO date. Earlier days are disabled, and so are presets with an end before it. A typed date before it is still committed, so your schema can report it; read useDateRangePicker().invalidReason.',
  },
  {
    name: 'max',
    type: 'string',
    defaultValue: 'undefined',
    description: 'Latest ISO date. Same rules as min.',
  },
  {
    name: 'isDateDisabled',
    type: '(iso: string) => boolean',
    defaultValue: 'undefined',
    description:
      'Marks a date as unavailable. It is disabled in the calendar, and a range that would cross it cannot be picked there (the days past it are disabled while the first click is open, and React Aria also refuses a range picked across months with an announcement). Presets with an unavailable end, or an unavailable day inside (up to 3660 days with both ends counted, longer ones are refused), are disabled. The identity of the function is the cache key: the days are checked again only when you pass a different function. Keep it pure for a given identity, and when the availability data changes, pass a new function (a useCallback whose dependencies include that data). A stable function that reads a mutable ref is not checked again. Memoizing is optional for speed, but replacing the function on a rule change is required. A typed unavailable end is committed and reported as "unavailable".',
  },
  {
    name: 'locale',
    type: 'string',
    defaultValue: 'runtime locale (en-US on the server)',
    description:
      'BCP 47 locale. It sets the order of the typed text, the digits, every name in the calendar, the first day of the week and what "This week" means. The calendar is always Gregorian, even in locales such as th-TH and ar-SA.',
  },
  {
    name: 'timeZone',
    type: 'string',
    defaultValue: 'runtime time zone',
    description: 'IANA time zone used to compute today. It does not shift the value.',
  },
  {
    name: 'today',
    type: 'string',
    defaultValue: 'undefined',
    description: 'ISO date to use as today, for tests and fixed previews.',
  },
  {
    name: 'open, defaultOpen, onOpenChange',
    type: 'boolean, boolean, (open: boolean) => void',
    defaultValue: 'undefined, false',
    description:
      'Control the calendar dialog. Today, the presets and the focus target are read after hydration, so defaultOpen renders the dialog empty on the server.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    defaultValue: 'false',
    description: 'Disables both inputs, the trigger, the clear button and the hidden inputs.',
  },
  {
    name: 'readOnly',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'The texts are selectable but not editable, the trigger and the presets are inert, and the hidden inputs still submit.',
  },
  {
    name: 'required',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Sets aria-required on both inputs. Native validation cannot read the hidden inputs, so validate with a schema and add noValidate to the form.',
  },
  {
    name: 'startName',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Name of the hidden input that submits the start date ("" when empty). The visible inputs have no name, because their text is formatted for the locale.',
  },
  {
    name: 'endName',
    type: 'string',
    defaultValue: 'undefined',
    description: 'Name of the hidden input that submits the end date ("" when empty).',
  },
  {
    name: 'form',
    type: 'string',
    defaultValue: 'undefined',
    description: 'The form the hidden inputs belong to.',
  },
  {
    name: 'dir',
    type: "'ltr' | 'rtl'",
    defaultValue: 'page direction',
    description:
      'Direction of the calendar. The inputs are always left to right, because dates are digits.',
  },
  {
    name: 'labels',
    type: 'Partial<DateRangePickerLabels>',
    defaultValue: 'English strings',
    description:
      'Strings that no part renders: announcements (selectedRange, draftStart, rangeUnavailable, cleared, rejectUnparseable), the hidden hint, the close button, the default preset names (today, yesterday, last7Days, last30Days, thisWeek, thisMonth, lastMonth, yearToDate) and the calendar names (todayPrefix, selectedSuffix, previousMonth, nextMonth, navigation, monthDropdown, yearDropdown, weekNumber, weekNumberHeader). Names of parts you render are aria-label props instead. On React Aria the calendar names are ignored: its calendar localizes them from the locale, and it announces the chosen range and the first click itself, so draftStart is not used there. rangeUnavailable is spoken on React Aria only, when a range picked across months holds an unavailable day.',
  },
  {
    name: 'onTextReject',
    type: "(text: string, reason: 'unparseable', field: 'start' | 'end') => void",
    defaultValue: 'undefined',
    description:
      'Called when text typed in an input is not a date. The previous value is restored and announced; use this to show a visible message.',
  },
];

export const dateRangePickerPartsApi: ApiProp[] = [
  {
    name: 'DateRangePicker',
    type: 'component',
    defaultValue: '—',
    description:
      'Root. Owns the range, both texts, the open state, the hidden inputs and the live region. It renders no calendar itself.',
  },
  {
    name: 'DateRangePickerGroup',
    type: 'InputGroup',
    defaultValue: '—',
    description:
      'Border, focus ring and invalid styling around the inputs, the separator, clear and trigger. The border turns destructive when either input has aria-invalid.',
  },
  {
    name: 'DateRangePickerStartInput, DateRangePickerEndInput',
    type: 'input props',
    defaultValue: 'aria-label "Start date", "End date"',
    description:
      'The two text inputs. Each accepts the native input attributes: id, aria-* (pass aria-invalid and aria-describedby to both), placeholder (defaults to an example date such as 12/31/2026), autoComplete, className, events and ref. The default aria-label is dropped when you pass aria-labelledby. The picker owns type, value, inputMode, name, min, max and dir. Each commits on blur and Enter, accepts the locale order and ISO in every locale, and opens the calendar with Alt+Down. With React Hook Form give the start input the field ref so focus on error works.',
  },
  {
    name: 'DateRangePickerSeparator',
    type: 'span props',
    defaultValue: 'children "–"',
    description: 'A decorative separator between the inputs. It is aria-hidden.',
  },
  {
    name: 'DateRangePickerClear',
    type: 'button props',
    defaultValue: 'aria-label "Clear dates"',
    description:
      'Optional. Empties both dates, announces it and moves focus to the start input. It is not rendered while the range is empty.',
  },
  {
    name: 'DateRangePickerTrigger',
    type: 'button props',
    defaultValue: 'aria-label "Choose dates"',
    description:
      'The button that opens the calendar, 24px square inside the group. Give it a specific aria-label when a page has several pickers.',
  },
  {
    name: 'DateRangePickerContent',
    type: 'div props',
    defaultValue: 'aria-label "Choose dates"',
    description:
      'The modal dialog under the trigger, with a Close button. aria-label names the dialog; every other attribute goes to the layout element inside it. Focus lands on the selected start (else today, else the first allowed day) and returns to the trigger.',
  },
  {
    name: 'DateRangePickerPresets',
    type: '{ presets?: DateRangePreset[] } & div props',
    defaultValue: 'aria-label "Presets"',
    description:
      'A group of buttons, before the calendar in the tab order. They are actions, not a selection. They are a column beside the calendar from the md breakpoint and a wrapping row above it below that. Without presets it lists Today, Yesterday, Last 7 days, Last 30 days, This week, This month, Last month and Year to date. Pass children to compose DateRangePickerPreset buttons yourself.',
  },
  {
    name: 'DateRangePickerPreset',
    type: '{ preset: DateRangePreset } & button props',
    defaultValue: '—',
    description: 'One preset button. Its label comes from the preset.',
  },
  {
    name: 'DateRangePickerCalendar',
    type: "{ captionLayout?: 'label' | 'dropdown'; numberOfMonths?: number; showWeekNumber?: boolean; className?: string }",
    defaultValue: 'numberOfMonths: 2 from md, 1 below',
    description:
      'The shadcn range calendar for your base, wired to the picker. The picker owns the selection, limits, locale, week start, names and today, so those are not accepted. A click with a complete range open starts a new range, and a click before the first swaps the two. Arrow keys, PageUp, PageDown, Home and End work as in the single picker. When only one end is set, React Aria shows nothing selected, while Base UI and Radix show that day.',
  },
  {
    name: 'DateRangePreset',
    type: '{ id: string; label: string; value: (context) => { start: string; end: string } }',
    defaultValue: '—',
    description:
      'context is { today, locale, weekStartsOn } and value returns an ISO range. Use addDays, startOfWeek, startOfMonth and the other helpers of lib/date-iso, or getDefaultDateRangePresets(labels) for the built-in ones. "Last 7 days" is today and the six days before it. Presets are computed with ISO arithmetic, so there is no daylight saving drift.',
  },
  {
    name: 'useDateRangePicker',
    type: '() => DateRangePickerState',
    defaultValue: '—',
    description:
      'For custom parts: value, setValue, clear, open, setOpen, startText, endText, locale, weekStartsOn, today(), min, max, isDisabled(iso), format(iso), formatExample, invalidReason (null, "out-of-range", "unavailable" or "order"), draft (the start of an unfinished click, on every base), disabled and readOnly.',
  },
];

export const labelPickerApi: ApiProp[] = [
  {
    name: 'options',
    type: 'readonly Label<Id>[]',
    defaultValue: 'required',
    description:
      'Your labels: { id, name, color, description?, disabled? }. The picker never stores them. Create, rename or delete by changing this array. Note that labels is the UI strings, options is your data.',
  },
  {
    name: 'value / defaultValue',
    type: 'readonly Id[]',
    defaultValue: '[]',
    description:
      'Controlled or initial selection, as label ids. A selected id that is not in options is kept and shown with its last known name, or the id.',
  },
  {
    name: 'onValueChange',
    type: '(value: Id[]) => void',
    defaultValue: 'undefined',
    description: 'Called with the selected ids when the selection changes.',
  },
  {
    name: 'onCreate',
    type: '(draft: LabelDraft) => Label<Id> | null | void | Promise<...>',
    defaultValue: 'undefined',
    description:
      'Adds a Create row when the search text matches no label. The draft has the typed name and the next palette color. Return the created label with your id, or nothing to cancel. A rejection keeps the text and announces labels.createFailed.',
  },
  {
    name: 'palette',
    type: 'readonly PaletteEntry[]',
    defaultValue: 'chart-1 to chart-5, primary, destructive (named Color 1 to Color 7)',
    description:
      'The colors a token resolves to, and the colors new labels cycle through: the first one no label uses, then round-robin. Each entry is { token, name, color, className?, foreground? }.',
  },
  {
    name: 'PaletteEntry className',
    type: 'string | undefined',
    defaultValue: 'bg-chart-1 to bg-chart-5, bg-primary, bg-destructive on the default entries',
    description:
      'A literal Tailwind fill class (write it as a whole string so Tailwind sees it). With it the swatch needs no inline style, in the client picker and in the server LabelBadge, so it works under a strict CSP. An empty or blank value counts as no class: the swatch then uses the color through --label-color.',
  },
  {
    name: 'labels',
    type: 'Partial<LabelPickerLabels>',
    defaultValue: 'English strings',
    description:
      'Every user-facing and screen reader string, the multi-select strings with label wording. Pass only the ones you change.',
  },
  {
    name: 'name',
    type: 'string',
    defaultValue: 'undefined',
    description: 'Submits the selected ids through hidden native selects, as multi-select does.',
  },
  {
    name: 'disabled / invalid / maxSelected',
    type: 'boolean / boolean / number',
    defaultValue: 'false / false / undefined',
    description: 'Same as multi-select.',
  },
  {
    name: 'loading / filter / inputValue / onInputValueChange',
    type: 'boolean / boolean / string / (value: string) => void',
    defaultValue: 'false / true / undefined / undefined',
    description: 'Search and async options, same as multi-select.',
  },
  {
    name: 'presentation',
    type: '"chips" | "trigger"',
    defaultValue: '"chips"',
    description: 'Inline chips with a search input, or a summary button that opens the popup.',
  },
  {
    name: 'LabelPickerChipList max',
    type: 'number',
    defaultValue: 'undefined',
    description: 'Shows at most this many chips, then a +N badge.',
  },
  {
    name: 'LabelPickerList children / hasSelectAll',
    type: '(label: Label) => ReactNode / boolean',
    defaultValue: 'LabelPickerItem / false',
    description:
      'The render function is optional: rows default to a swatch, the name and a muted description. Give custom rows a key.',
  },
  {
    name: 'LabelPickerItem label / children',
    type: 'Label / ReactNode',
    defaultValue: 'required / undefined',
    description: 'One row. Children replace the text next to the swatch.',
  },
  {
    name: 'LabelBadge label',
    type: '{ name: string; color: LabelColor }',
    defaultValue: 'required',
    description:
      'A read-only swatch and name, from components/label-picker/label-badge. A server component: no root, context or JavaScript. Takes an optional palette. Under a strict CSP it is colored only for entries with a static fill class; a valid hex or a classless custom token also writes an inline style, which that policy blocks. An unknown token or invalid hex gets a neutral class and no inline style.',
  },
  {
    name: 'LabelSwatch color',
    type: 'LabelColor',
    defaultValue: 'required',
    description:
      'A decorative dot (aria-hidden) for { token } or { hex }. The client swatch (from the picker module) uses a static class for a palette entry with a className, and sets --label-color from JavaScript otherwise, removing it again when the color changes. It forwards ref. The server swatch (from label-badge) writes an inline style for a valid hex or classless entry; an unknown token or invalid hex gets a neutral class.',
  },
  {
    name: 'LabelPickerCreateDialog onOpenChange',
    type: '(open: boolean) => void',
    defaultValue: 'undefined',
    description:
      'A dialog to create a label with a name and a color. Mount it inside the root; it needs onCreate. With it mounted the Create row opens the dialog (name prefilled) instead of creating right away. Validates an empty name and a name already in the options (with server search the options hold only the matches, so let onCreate reject a taken name as well), shows a pending state, and stays open with an error if onCreate rejects. It cannot be dismissed while pending. Calls onOpenChange after it opened or closed.',
  },
  {
    name: 'LabelPickerCreateTrigger children',
    type: 'ReactNode (and className)',
    defaultValue: 'labels.createTrigger',
    description:
      'A button that opens the Create dialog. It accepts children and className only, and is disabled with the root. Focus returns to it when the dialog closes.',
  },
  {
    name: 'LabelColorPicker value / defaultValue / onValueChange / labels / palette',
    type: 'LabelColor / LabelColor / (color: LabelColor) => void / Partial<labels> / PaletteEntry[]',
    defaultValue: 'the next palette color, the root labels and palette',
    description:
      'A radio group of the palette swatches, named with labels.colorName. Controlled or uncontrolled. Outside a root, pass labels and palette here; inside one they layer over the root. Children (LabelColorCustom) render under the swatches.',
  },
  {
    name: 'LabelColorCustom',
    type: '-',
    defaultValue: '-',
    description:
      'Mount it inside LabelColorPicker for a hex field. A valid #rgb or #rrggbb becomes the color and unchecks the swatches; an invalid one shows labels.invalidHex after the field loses focus. The color reaches the preview through a CSS custom property, no inline color.',
  },
  {
    name: 'labels (Create dialog and color picker)',
    type: 'createTrigger, createTitle, createDescription, nameLabel, colorLabel, colorName(entry), customColorLabel, customColorHint, customColorPlaceholder, invalidHex, createCancel, createSubmit, createPending, nameRequired, nameTaken(name), createError(name)',
    defaultValue: 'English strings',
    description:
      'Every string of the dialog and the color picker. Pass them in the root labels. The default colorName is the palette entry name.',
  },
  {
    name: 'useLabelPicker()',
    type: '{ options, byId, selected, palette, resolveColor, manage, createDialog }',
    defaultValue: '-',
    description:
      'State for custom parts. resolveColor(label) returns the CSS color and a foreground. createDialog.openDialog(name?) opens the Create dialog from anywhere. useMultiSelect() stays available for search and selection state.',
  },
];

export const richTextEditorApi: ApiProp[] = [
  {
    name: 'value',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Controlled HTML. A new value that differs from the document replaces it. The editor does not roll back an edit the owner ignores, so update it in the same event as onValueChange; the hidden input and the hook report the document. An empty document is the empty string, never "<p></p>". Treat the HTML as untrusted.',
  },
  {
    name: 'defaultValue',
    type: 'string',
    defaultValue: '""',
    description: 'Initial HTML of an uncontrolled editor. A form reset restores it.',
  },
  {
    name: 'onValueChange',
    type: '(value: string) => void',
    defaultValue: 'undefined',
    description:
      'Called with the canonical HTML after every edit and after a reset that changes it. An external value you pass in is not reported back.',
  },
  {
    name: 'features',
    type: "('bold' | 'italic' | 'underline' | 'strike' | 'code' | 'history' | 'bulletList' | 'orderedList' | 'blockquote' | 'heading' | 'link' | 'characterCount')[]",
    defaultValue: 'all features',
    description:
      "The formats and blocks the document supports, and whether it keeps an undo history. Every feature is on by default, like a starter kit, and the toolbar parts only choose which buttons show. Pass a list to restrict the schema, for example a comments field with bold and italic only. They are fixed when the editor is created, because Tiptap builds the schema and the shortcuts once. A new array with the same features, in any order, changes nothing; a different set remounts the editor and resets the selection and the history. With a list, a format that is off is dropped from pasted and loaded HTML, and its toolbar button renders nothing (a warning is logged in development). heading allows levels 1 to 3. Lists do not nest and a link must use http, https or mailto. characterCount creates Tiptap's character count extension, which RichTextEditorCharacterCount needs to enforce its limit. The bubble menu needs no feature: it is registered when its part mounts.",
  },
  {
    name: 'disabled',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Removes editing, the editor from the Tab order and the value from a native submit. The toolbar is disabled. Disabling it while the link dialog is open closes the dialog and moves focus to the text through a temporary tab stop.',
  },
  {
    name: 'readOnly',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'The text stays readable, selectable and submittable, and every action that changes it is blocked.',
  },
  {
    name: 'invalid',
    type: 'boolean',
    defaultValue: 'false',
    description: 'Sets aria-invalid on the editable area and the destructive border.',
  },
  {
    name: 'required',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Sets aria-required on the editable area. The hidden input has no native validation, so validate required in your schema, with an empty string as empty.',
  },
  {
    name: 'labels',
    type: 'Partial<RichTextEditorLabels>',
    defaultValue: 'English',
    description:
      'Strings no part renders from its children: toolbar, editor (the fallback name of the editable area), loading, bold, italic, underline, strike, code, undo, redo, bulletList, orderedList, blockquote, heading1 to heading3, link, linkUrl, linkApply, linkRemove and linkInvalid, bubbleMenu (the name of the bubble menu), bubbleMenuHint (the description of the text while a bubble menu is mounted) and three functions that receive { count, limit, remaining, mode } and return text: count (the visible text, for example "12 / 100 characters"), countNearLimit and countAtLimit (the two announcements). A part can also take its own aria-label.',
  },
  {
    name: 'onReadyChange',
    type: '(ready: boolean) => void',
    defaultValue: 'undefined',
    description:
      'Called with true once the editor exists in the browser. Hold back a form submit until then.',
  },
  {
    name: 'onBlur',
    type: '(event: FocusEvent<HTMLDivElement>) => void',
    defaultValue: 'undefined',
    description:
      'Called when focus leaves the whole widget, the toolbar included. It does not fire when focus moves between the toolbar and the text. Use it as the touched signal of a form library.',
  },
];

export const richTextEditorPartsApi: ApiProp[] = [
  {
    name: 'RichTextEditorRoot',
    type: 'component',
    defaultValue: '—',
    description:
      'Owns the editor, the value and the state, and renders the frame with the border, the focus ring and the invalid and disabled states.',
  },
  {
    name: 'RichTextEditorToolbar',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description:
      'The base toolbar. It has one tab stop and the left and right arrows move between its buttons. Escape moves focus to the text. Give it three or more buttons.',
  },
  {
    name: 'RichTextEditorToolbarGroup',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description: 'A named group of buttons. It is not a tab stop.',
  },
  {
    name: 'RichTextEditorSeparator',
    type: 'className',
    defaultValue: '—',
    description: 'A vertical divider between groups. It is not a tab stop.',
  },
  {
    name: 'RichTextEditorBold, RichTextEditorItalic, RichTextEditorUnderline, RichTextEditorStrike, RichTextEditorCode',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description:
      'Toggle buttons with aria-pressed. Their name is the label, never the state. Children replace the icon. A button whose feature is off renders nothing and warns in development.',
  },
  {
    name: 'RichTextEditorUndo, RichTextEditorRedo',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description:
      'Plain buttons that need the history feature. They are disabled while there is nothing to undo or redo.',
  },
  {
    name: 'RichTextEditorBulletList, RichTextEditorOrderedList, RichTextEditorBlockquote',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description:
      'Toggle buttons with aria-pressed that need the bulletList, orderedList or blockquote feature. A list holds one paragraph per item and does not nest, so Tab always leaves the editor; Enter on an empty item leaves the list.',
  },
  {
    name: 'RichTextEditorHeading',
    type: 'level, aria-label, className, children',
    defaultValue: '—',
    description:
      'A toggle button with aria-pressed for one heading level, 1, 2 or 3, that needs the heading feature. Render one per level you offer. A pressed level turns back into a paragraph when pressed again.',
  },
  {
    name: 'RichTextEditorLink',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description:
      'A button that needs the link feature and opens a popover with an address field. Enter or Apply sets the link on the selection, or inserts the address as a new link when nothing is selected; Remove appears inside a link. A plain domain gets https://. Only http, https and mailto are accepted, in the field and in loaded and pasted HTML; anything else, including javascript: and data:, is refused or stripped. Escape and Apply return focus to the text. Links never open when clicked in the editor while it is editable. Mod+K opens it from the text.',
  },
  {
    name: 'RichTextEditorBubbleMenu',
    type: 'aria-label, className, children',
    defaultValue: '—',
    description:
      'A toolbar (role="toolbar", named by labels.bubbleMenu or aria-label) that floats over a non-empty text selection and repeats actions the main toolbar already has. Children are the same parts as the toolbar: Bold, Italic, Link and so on. It never takes focus on its own, so typing and selecting are never interrupted. Alt+F10 moves focus to its first button while it is shown, the arrows move between buttons, and Escape returns to the text with the selection kept. Tab leaves the widget. It is positioned by script (the plugin writes left and top through the CSSOM, never a style attribute), is not in the server HTML, and is part of the widget, so the root onBlur does not fire between the text, the menu and its link popover. It is removed from the page when nothing is selected and only mounts its children while shown.',
  },
  {
    name: 'RichTextEditorCharacterCount',
    type: 'limit, mode, children, className',
    defaultValue: '—',
    description:
      'The count of characters (default) or words, rendered inside the root. limit is enforced when typing and pasting through Tiptap\'s character count extension: input over it is refused, and pasted text is cut at the limit in characters mode, between whole characters, and refused whole in words mode. Undo and redo entries that a lowered limit would refuse are not offered. A value you set is never cut and can only be shortened. Characters are UTF-16 code units, like maxlength. mode is "characters" or "words". children is a function that receives { count, limit, remaining, mode, characters, words, level } and returns the visible text. The visible text is plain; a separate role="status" region announces once when the count reaches 90% of the limit and once at the limit, after a half-second pause, never per keystroke, and is emptied below 90%. What is already over a threshold at start is not announced. The strings come from labels. The server renders an empty slot; the count appears when the editor is ready. Use one per root.',
  },
  {
    name: 'RichTextEditorContent',
    type: 'id, placeholder, aria-label, aria-labelledby, aria-describedby, ref, className',
    defaultValue: '—',
    description:
      'The editable area. The element with role="textbox" carries the id, the name, the description, aria-multiline, aria-invalid, aria-required, aria-readonly and aria-disabled, and receives the ref. A label with htmlFor does not name a contenteditable element, so use aria-labelledby. The placeholder is a visual hint, not a name. Until the editor is ready it shows a shell of the same height.',
  },
  {
    name: 'RichTextEditorInput',
    type: 'name, form',
    defaultValue: '—',
    description:
      'A hidden input that submits the HTML under name and restores defaultValue when its form is reset, as a history boundary. The form is the closest ancestor or the one named by form, read when the event arrives. It does not exist until the editor is ready.',
  },
  {
    name: 'useRichTextEditor',
    type: '() => RichTextEditorState',
    defaultValue: '—',
    description:
      'ready, value, isEmpty, isFocused, disabled, readOnly, invalid, required, features, isActive(action), canRun(action), run(action), focus() and getText(). Actions are the marks, undo, redo, bulletList, orderedList, blockquote and heading1 to heading3; the link is set through its part. It never returns the Tiptap editor, and run is a no-op while disabled, read-only or when the feature is off.',
  },
];

export const fileDropzoneApi: ApiProp[] = [
  {
    name: 'value',
    type: 'readonly File[]',
    defaultValue: 'undefined',
    description:
      'Controlled files. Pass onValueChange to receive changes. The File array is the source of truth, so it works as a form field value.',
  },
  {
    name: 'defaultValue',
    type: 'readonly File[]',
    defaultValue: '[]',
    description: 'Initial files of an uncontrolled dropzone. A form reset restores them.',
  },
  {
    name: 'onValueChange',
    type: '(files: File[]) => void',
    defaultValue: 'undefined',
    description:
      'Called with the complete next value after files were added, removed, cleared or reset. Rejected files never enter the value. A controlled parent that ignores the change keeps the old files.',
  },
  {
    name: 'accept',
    type: 'string',
    defaultValue: 'undefined',
    description:
      'Comma-separated tokens, as in the HTML accept attribute: an extension (.pdf), a MIME type (image/png) or a wildcard (image/*), compared case-insensitively. It is a chooser hint and also validates drops, because a drop ignores the chooser.',
  },
  {
    name: 'multiple',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Hold several files. Without it, the first valid file replaces the current one and the others are rejected. If no candidate is valid, the current file stays.',
  },
  {
    name: 'maxSize',
    type: 'number',
    defaultValue: 'undefined',
    description: 'Largest size of one file in bytes. A file of exactly maxSize is accepted.',
  },
  {
    name: 'maxFiles',
    type: 'number',
    defaultValue: 'undefined',
    description:
      'Largest number of files in the value, counting the current ones. Only used with multiple. Valid files beyond the remaining capacity are rejected in order.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    defaultValue: 'false',
    description:
      'Disables Browse, Remove and drops, and leaves the hidden input out of a native submit. A file dropped on a disabled area is ignored and does not navigate the page.',
  },
  {
    name: 'onReject',
    type: '(rejections: FileRejection[]) => void',
    defaultValue: 'undefined',
    description:
      'Called with the rejections of a batch. Each has the file and its reasons: file-invalid-type, file-too-large or too-many-files. A file can have several.',
  },
  {
    name: 'labels',
    type: 'Partial<FileDropzoneLabels>',
    defaultValue: 'English strings',
    description:
      'Overrides for generated text: area, drop, dropActive, browse, list, remove(name), progress(name), formatSize(bytes), hint(constraints), added(count, names), removed(name, remaining), rejected(name, reasons) and reasons.tooMany, tooLarge and invalidType. The default size uses decimal units (1 MB is 1,000,000 bytes).',
  },
];

export const fileDropzonePartsApi: ApiProp[] = [
  {
    name: 'FileDropzone',
    type: 'div props',
    defaultValue: '—',
    description:
      'Root. Owns the value, the rejections, the drag state and the announcements. It renders a div and no picker, so a part decides each capability.',
  },
  {
    name: 'FileDropzoneArea',
    type: 'div props',
    defaultValue: 'aria-label "File upload"',
    description:
      'Enables dropping. A named group with a dashed border that turns solid while files are dragged over it (data-dragging). Only file drags count, so text and links do not light it up. On React Aria it is the DropZone, which adds its own labelled hidden button as the first tab stop; that button never opens a chooser. Give the area a name with aria-label or aria-labelledby.',
  },
  {
    name: 'FileDropzonePrompt',
    type: 'p props',
    defaultValue: '"Drag files here, or"',
    description:
      'Visible instructions with an icon. Children replace the idle text, and the active text replaces it while dragging. It is hidden on touch screens, where files cannot be dragged.',
  },
  {
    name: 'FileDropzoneTrigger',
    type: 'Button props',
    defaultValue: '"Browse files"',
    description:
      'Enables the Browse button, the keyboard and touch path that satisfies the dragging alternative. It works without an Area. Pass ref and onBlur to a form library; pass aria-invalid and aria-describedby, which are merged with the hint and rejection ids. On React Aria it takes isDisabled and onPress.',
  },
  {
    name: 'FileDropzoneInput',
    type: '{ name: string; form?: string; ref? }',
    defaultValue: '—',
    description:
      'Optional native-submit bridge: a hidden file input that mirrors the files so a plain form posts them under name. It opens no chooser, is not focusable and never carries required. A named empty file input posts one empty File, as the browser does natively. Without DataTransfer assignment support it gets data-unsupported and posts nothing; build the FormData from the File array instead.',
  },
  {
    name: 'FileDropzoneHint',
    type: 'p props',
    defaultValue: 'generated from the limits',
    description:
      'Visible limits such as "Accepted: image/*. Up to 2 MB each." Children replace the text. The Browse button is described by it.',
  },
  {
    name: 'FileDropzoneErrors',
    type: 'ul props',
    defaultValue: '—',
    description:
      'Persistent visible text for the rejections of the last batch, with what to do next. It renders nothing without rejections and is linked to the Browse button. Add it with the Status part.',
  },
  {
    name: 'FileDropzoneStatus',
    type: 'div props',
    defaultValue: '—',
    description:
      'A stable polite live region, always mounted. It speaks once per batch: files added and rejected together, a removal with the files left. Custom compositions must provide an equivalent.',
  },
  {
    name: 'FileDropzoneList',
    type: 'AttachmentGroup props',
    defaultValue: 'aria-label "Selected files"',
    description:
      'Renders the files as a list of shadcn attachments, and nothing while empty. Children is a function of the entry that returns FileDropzoneItem; without it each row has a Remove button.',
  },
  {
    name: 'FileDropzoneItem',
    type: '{ entry: FileEntry; state?; description? } & div props',
    defaultValue: 'state "done"',
    description:
      'One row, wrapping Attachment in a list item. state is the attachment state (idle, uploading, processing, error or done) and description replaces the size under the name. Both belong to your app. Children are the Remove and Progress parts.',
  },
  {
    name: 'FileDropzoneRemove',
    type: 'AttachmentAction props',
    defaultValue: 'aria-label "Remove {name}"',
    description:
      'Removes the file of its row. After a removal that was accepted, focus moves to the next Remove, then the previous one, then Browse. Nothing moves if a controlled parent refuses.',
  },
  {
    name: 'FileDropzoneProgress',
    type: '{ value: number } & Progress props',
    defaultValue: 'aria-label "Upload progress for {name}"',
    description:
      'Display-only progress for the row, from 0 to 100. Other numbers render nothing. Your app owns the upload and the number; its transition is removed under reduced motion.',
  },
  {
    name: 'useFileDropzone',
    type: '() => FileDropzoneState',
    defaultValue: '—',
    description:
      'Returns files, entries ({ id, file }), rejections, isDragging, add(files), remove(id) and clear(). Entry ids are stable per occurrence, so key your own upload state by id. The same file can be added twice and gets two ids.',
  },
];
