'use client';

import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import {
  MultiSelectRoot,
  MultiSelectChips,
  MultiSelectChipList,
  MultiSelectInput,
  MultiSelectContent,
  MultiSelectList,
  MultiSelectItem,
  MultiSelectEmpty,
} from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

export default function InvalidExample() {
  return (
    <Field data-invalid="true" className="max-w-sm">
      <FieldLabel htmlFor="teams-invalid">Teams</FieldLabel>
      <MultiSelectRoot options={options} invalid>
        <MultiSelectChips>
          <MultiSelectChipList />
          <MultiSelectInput id="teams-invalid" aria-label="Teams" aria-describedby="teams-error" />
        </MultiSelectChips>
        <MultiSelectContent>
          <MultiSelectEmpty />
          <MultiSelectList>
            {(option) => <MultiSelectItem key={option.value} option={option} />}
          </MultiSelectList>
        </MultiSelectContent>
      </MultiSelectRoot>
      <FieldError id="teams-error">Select at least one team.</FieldError>
    </Field>
  );
}
