import { MultiSelect } from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

export default function MaxSelectedExample() {
  return <MultiSelect options={options} maxSelected={2} aria-label="Choose up to two teams" />;
}
