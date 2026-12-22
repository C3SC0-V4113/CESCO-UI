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
    name: 'inputProps',
    type: 'NumberFieldInput props',
    defaultValue: 'undefined',
    description:
      'Attributes of the default input, such as aria-label, aria-invalid and aria-describedby. Ignored when you pass children.',
  },
  {
    name: 'children',
    type: 'ReactNode',
    defaultValue: 'group with input',
    description: 'Parts of the field. Omit them to render a group with an input.',
  },
  {
    name: 'id, name, form, disabled, readOnly, required',
    type: 'string | boolean',
    defaultValue: 'undefined',
    description:
      'id lands on the input. When name is set, a hidden input submits the raw number (1234.5), or an empty string for null.',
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
      'The text input. Pass aria-invalid, aria-describedby, aria-label, placeholder, onBlur and ref here. The input is a text input with aria-roledescription, not a spinbutton.',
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
    type: 'Intl.NumberFormatOptions',
    defaultValue: 'undefined',
    description:
      'Extra format options. style and currency are owned by the field. In minor mode the fraction digits never exceed the minor unit digits.',
  },
  {
    name: 'inputProps',
    type: 'NumberFieldInput props',
    defaultValue: 'undefined',
    description: 'Attributes of the default input, such as aria-invalid and aria-describedby.',
  },
  {
    name: 'NumberField props',
    type: 'NumberField props (except formatOptions)',
    defaultValue: '—',
    description:
      'Accepts locale, min, max, step, clampOnBlur, disabled, name and the rest of the number field root props.',
  },
];
