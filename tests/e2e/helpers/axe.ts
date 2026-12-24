import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** The WCAG levels every component audit checks, A and AA through 2.2. */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface AxeOptions {
  /** CSS selectors to audit. Pass the portal root too for a component that renders in one. */
  include?: string[];
  /** CSS selectors left out, for example third-party widgets that are not part of the component. */
  exclude?: string[];
}

/**
 * Runs axe on the given scopes and fails with the violations, each naming its failing targets.
 */
export async function expectNoAxeViolations(
  page: Page,
  { include = [], exclude = [] }: AxeOptions = {}
) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  for (const selector of include) builder = builder.include(selector);
  for (const selector of exclude) builder = builder.exclude(selector);
  const { violations } = await builder.analyze();
  expect(
    violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }))
  ).toEqual([]);
}
