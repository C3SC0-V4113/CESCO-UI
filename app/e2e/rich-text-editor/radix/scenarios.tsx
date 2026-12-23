'use client';

import { Scenarios } from '@/app/e2e/rich-text-editor/scenarios';
import * as parts from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

export function RadixScenarios() {
  return <Scenarios parts={parts} />;
}
