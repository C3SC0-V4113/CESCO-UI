import AxeBuilder from '@axe-core/playwright';

import type { Page } from '@playwright/test';

/** The WCAG levels every component audit checks, A and AA through 2.2. */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

type AuditOptions = {
  /** CSS selectors to audit. Pass the portal root too for a component that renders in one. */
  include: string[];
  /** CSS selectors left out, for example third-party widgets that are not part of the component. */
  exclude?: string[];
};

/**
 * Runs axe on the given scopes and returns violations in a form that names the failing nodes, so
 * `expect(await auditAccessibility(page, { include }))` shows what to fix. An empty array passes.
 */
export async function auditAccessibility(page: Page, { include, exclude = [] }: AuditOptions) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const selector of include) builder = builder.include(selector);
  for (const selector of exclude) builder = builder.exclude(selector);
  const { violations } = await builder.analyze();
  return violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.map((node) => node.target.join(' ')),
  }));
}
