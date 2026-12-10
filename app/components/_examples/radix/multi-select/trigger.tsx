'use client';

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

function Options() {
  return (
    <MultiSelectContent>
      <MultiSelectSearch aria-label="Search teams" />
      <MultiSelectEmpty />
      <MultiSelectList>
        {(option) => <MultiSelectItem key={option.value} option={option} />}
      </MultiSelectList>
    </MultiSelectContent>
  );
}
function Trigger() {
  return (
    <MultiSelectTrigger aria-label="Teams">
      <MultiSelectValue />
    </MultiSelectTrigger>
  );
}
export default function TriggerExample() {
  return (
    <MultiSelectRoot options={options} presentation="trigger">
      <Trigger />
      <Options />
    </MultiSelectRoot>
  );
}
