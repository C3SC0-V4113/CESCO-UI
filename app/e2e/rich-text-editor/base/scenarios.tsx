'use client';

import { Scenarios } from '@/app/e2e/rich-text-editor/scenarios';
import * as parts from '@/registry/bases/base/rich-text-editor/rich-text-editor';

export function BaseScenarios() {
  return <Scenarios parts={parts} />;
}
