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
      'The colors a token resolves to, and the colors new labels cycle through: the first one no label uses, then round-robin.',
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
      'A read-only swatch and name, from components/label-picker/label-badge. A server component: no root, context or JavaScript. Takes an optional palette.',
  },
  {
    name: 'LabelSwatch color',
    type: 'LabelColor',
    defaultValue: 'required',
    description:
      'A decorative dot (aria-hidden) for { token } or { hex }. The color reaches it through the --label-color custom property.',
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
