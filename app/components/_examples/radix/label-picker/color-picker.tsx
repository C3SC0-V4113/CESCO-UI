'use client';

import { useState } from 'react';

import {
  LabelBadge,
  LabelColorCustom,
  LabelColorPicker,
  type LabelColor,
} from '@/registry/bases/radix/label-picker/label-picker';

export default function ColorPickerExample() {
  const [color, setColor] = useState<LabelColor>({ token: 'chart-2' });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <LabelColorPicker value={color} onValueChange={setColor}>
        <LabelColorCustom />
      </LabelColorPicker>
      <LabelBadge label={{ name: 'Preview', color }} />
    </div>
  );
}
