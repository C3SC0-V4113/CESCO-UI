import { MultiSelect } from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design' },
  { value: 'engineering', label: 'Engineering' },
  { value: 'support', label: 'Support' },
  { value: 'research', label: 'Research' },
];

export default function DisabledExample() {
  return <MultiSelect options={options} defaultValue={['design']} disabled aria-label="Teams" />;
}
