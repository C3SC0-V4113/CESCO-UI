import { MultiSelect } from '@/registry/bases/radix/multi-select/multi-select';

const options = [
  { value: 'design', label: 'Design', group: 'Creative' },
  { value: 'writing', label: 'Writing', group: 'Creative' },
  { value: 'frontend', label: 'Frontend', group: 'Engineering' },
  { value: 'backend', label: 'Backend', group: 'Engineering', disabled: true },
];

export default function GroupedExample() {
  return <MultiSelect options={options} aria-label="Skills" />;
}
