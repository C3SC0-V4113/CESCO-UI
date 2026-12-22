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
    description: 'Show the loading label in the empty state while results are loading.',
  },
  {
    name: 'labels',
    type: 'Partial<MultiSelectLabels>',
    defaultValue: 'English labels',
    description:
      'Override placeholder, searchPlaceholder, empty, loading, clear, remove, overflow, selectedCount, optionSelected and optionRemoved. The last two are functions that build the polite status message announced after a selection change, for example "Design selected, 2 selected".',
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
