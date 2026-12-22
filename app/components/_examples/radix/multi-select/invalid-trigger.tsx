'use client';

import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import {
  MultiSelectRoot,
  MultiSelectTrigger,
  MultiSelectValue,
  MultiSelectContent,
  MultiSelectSearch,
  MultiSelectEmpty,
  MultiSelectList,
  MultiSelectItem,
} from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

export default function InvalidTriggerExample() {
  return (
    <Field data-invalid="true" className="max-w-sm">
      <FieldLabel htmlFor="teams-invalid-trigger">Teams</FieldLabel>
      <MultiSelectRoot options={options} presentation="trigger" invalid>
        <MultiSelectTrigger
          id="teams-invalid-trigger"
          aria-label="Teams"
          aria-describedby="teams-trigger-error"
        >
          <MultiSelectValue />
        </MultiSelectTrigger>
        <MultiSelectContent>
          <MultiSelectSearch aria-label="Search teams" />
          <MultiSelectEmpty />
          <MultiSelectList>
            {(option) => <MultiSelectItem key={option.value} option={option} />}
          </MultiSelectList>
        </MultiSelectContent>
      </MultiSelectRoot>
      <FieldError id="teams-trigger-error">Select at least one team.</FieldError>
    </Field>
  );
}
