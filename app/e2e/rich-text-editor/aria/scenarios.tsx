'use client';

import { Scenarios } from '@/app/e2e/rich-text-editor/scenarios';
import * as parts from '@/registry/bases/aria/rich-text-editor/rich-text-editor';

export function AriaScenarios() {
  return <Scenarios parts={parts} />;
}
