import { MultiSelect } from '@/registry/bases/base/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

export default function DefaultExample() {
  return <MultiSelect options={options} aria-label="Teams" />;
}
