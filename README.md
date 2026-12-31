# cesco-ui

An MIT-licensed shadcn registry of React components and hooks for Base UI, Radix, and React Aria. Browse the demos and component documentation on the [cesco-ui site](https://ui.cescovalle.com).

## Install a component

Add the registry to the `registries` section of your project's `components.json`:

```json
{
  "registries": {
    "@cesco": "https://ui.cescovalle.com/r/{style}/{name}.json"
  }
}
```

Then install an item from your project directory:

```bash
npx shadcn@latest add @cesco/password-input
```

The CLI resolves the registry for your project's base and style and uses your project's icon library and theme. The namespace configuration also lets the CLI resolve items that depend on other cesco-ui items. For example, `@cesco/money-field` handles currency amounts in major units or integer minor units and installs `@cesco/number-field`, a locale-aware input with a `number | null` value.

## Contribute

Read the [contribution guide](CONTRIBUTING.md), [report a bug or suggest an improvement](https://github.com/C3SC0-V4113/CESCO-UI/issues/new/choose), or follow the [security policy](SECURITY.md) to report a vulnerability.

## Development

Use Node.js 24 (specified in `.nvmrc`); run `nvm use` if you use nvm, then install dependencies with `npm ci`.

```bash
npm run dev
```

React Scan loads automatically when running `npm run dev`. Next.js loads the latest React Scan script from unpkg using the official App Router setup, so new React Scan releases (including its bundled react-grab) arrive automatically. The script is skipped in E2E runs and excluded from production builds.

## Deploying to Cloudflare

The site is deployed to Cloudflare Workers with [OpenNext](https://opennext.js.org/cloudflare). Configuration lives in `open-next.config.ts` and `wrangler.jsonc`; no Cloudflare account, route, or custom domain is configured in the repository.

```bash
# Build with OpenNext and run it locally on workerd (http://localhost:8787)
npm run preview:cf

# Build and deploy manually (requires `npx wrangler login` first)
npm run deploy:cf
```

Set `WRANGLER_SEND_METRICS=false` to opt out of Wrangler telemetry. Generated output goes to `.open-next/` and `.wrangler/`, which git, ESLint, and `npm run doctor` ignore.

The canonical site URL is defined in `app/_lib/site.ts` and used by metadata, `robots.txt`, and `sitemap.xml`. `public/_headers` gives immutable Next.js static assets a one-year cache lifetime on Cloudflare.

- Caching: the site uses the read-only static assets incremental cache. Pages are prerendered at build time and served as assets; there is no revalidation, which is fine because the site is static per deploy.
- Unknown component routes: on workerd, rendering a non-prerendered `/components/<base>/<name>` with Cache Components hangs the Worker and returns 500 ([opennextjs-cloudflare#1518](https://github.com/opennextjs/opennextjs-cloudflare/issues/1518)). `next.config.ts` therefore has a `beforeFiles` rewrite that sends any pair not in `app/components/_docs/route-lists.ts` to a path matching no route, so both runtimes return the normal 404. The page keeps its own `notFound()` checks. Remove the rewrite once OpenNext fixes the issue.
- Custom domain: `wrangler.jsonc` routes `ui.cescovalle.com` to the Worker (`custom_domain: true`). Wrangler creates the DNS record and certificate on deploy; the `cescovalle.com` zone must be in the same Cloudflare account.

## Quality

```bash
npm run lint
npm run typecheck
npm run format:check
npm run test
npm run doctor
npm run check
```

`npm run test:e2e` builds and serves production on `E2E_PORT` (default `3100`). If the port is busy, Playwright fails immediately and never reuses another server; use a different `E2E_PORT` per parallel worktree.

React Doctor's `react-doctor/duplicate-jsx-subtree` rule is disabled only for `app/components/_examples/**` (see `doctor.config.json`). Examples are intentional per-base copies (Base UI, Radix, React Aria) so each reader sees the exact code for their base, and splitting them into artificial sub-components only hurt readability. Real component code (`registry/**` and `app/**` outside `_examples`) still enforces the rule.

## Tooling

- Next.js App Router with TypeScript and Tailwind.
- shadcn UI initialized through the shadcn CLI.
- ESLint flat config with strict Next.js, React, import ordering, and Prettier integration.
- `@shadcn/lint` enforcing the design system rules in `DESIGN.md`.
- React Doctor and React Scan.
- Vitest and React Testing Library.
- Playwright E2E testing.
- Conventional commit linting.

## shadcn MCP

purrfold attempted shadcn MCP setup during scaffold.

Manual setup commands for this package manager:

```bash
npx shadcn@latest mcp init --client claude
npx shadcn@latest mcp init --client codex
npx shadcn@latest mcp init --client opencode
```

Codex may require user-level configuration in `~/.codex/config.toml`:

```toml
[mcp_servers.shadcn]
command = "npx"
args = ["shadcn@latest", "mcp"]
```

## shadcn Presets

purrfold forwards additional shadcn CLI arguments, including official presets:

```bash
npx purrfold@latest my-app --shadcn-args --preset b3REw8vwo --yes
npx purrfold@latest my-app --shadcn-args --preset b1sSLwZVp --yes
npx purrfold@latest my-app --shadcn-args --preset b2qMI9ufY --yes
npx purrfold@latest my-app --shadcn-args --preset b5eH0WVTX --yes
```

## Agent Docs

- `AGENTS.md`: agent workflow and quality gates.
- `DESIGN.md`: generic UI/UX guardrails.
- `.agents/skills`: agent skills downloaded by `skills.sh` from their published sources. If any are missing, rerun `sh skills.sh`.
- `CLAUDE.md`: Claude Code pointer to `AGENTS.md`.

## Registry

### Layout

- `registry.json`: the source list of items. A file path with `{base}` ships one variant per base.
- `registry/shared/`: base-agnostic components and hooks (hooks are `registry:hook` items that have no `target`, so the shadcn CLI installs them into the user's `aliases.hooks` folder, for example `use-hydrated`).
- `registry/shared/` components compose shadcn components declared in `registryDependencies`, which install in the user's base and style.
- `registry/bases/<base>/`: per-base variants, for components that use base-specific props or state selectors (for example `pressed` in Radix and Base UI, `isSelected` in React Aria).
- `registry/bases/<base>/ui/`: vendored shadcn primitives used to develop and test each variant. Imports normally resolve to `@/components/ui/*` on install. When an item explicitly includes a primitive with its own target, the build resolves its imports to that private target instead.
- `registryDependenciesByBase`, `dependenciesByBase`, and `filesByBase` map each base to additions for that variant. The build merges the matching entries into the standard registry fields.
- `registry/shared/lib/icon-placeholder.tsx`: write icons as `<IconPlaceholder lucide="…" tabler="…" hugeicons="…" phosphor="…" remixicon="…" />`. On install the shadcn CLI swaps it for the icon of the user's library.

### Base primitive mapping

Use shadcn's official per-base implementation as the source of truth when adding a vendored primitive. Put only primitives imported by the component under `registry/bases/<base>/ui/`; registry items normally resolve those paths to the user's `components/ui/` directory on install.

| Primitive  | Base UI (`base`)                                                                                                       | Radix (`radix`)                                                                | React Aria (`aria`)                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `button`   | `@base-ui/react/button`                                                                                                | `radix-ui` Slot with a native button                                           | `react-aria-components` Button (and Link for link buttons)                   |
| `input`    | `@base-ui/react/input`                                                                                                 | Native HTML `<input>`                                                          | `react-aria-components` Input                                                |
| `badge`    | Native `<span>`; no behavior primitive                                                                                 | Native `<span>`; no behavior primitive                                         | Native `<span>`; no behavior primitive                                       |
| `combobox` | Official `base-nova` combobox built on `@base-ui/react`                                                                | Official `radix-nova` combobox built on `@base-ui/react` (same API as Base UI) | Official `aria-nova` combobox built on `react-aria-components`               |
| `popover`  | Official `base-nova` popover on `@base-ui/react` (the toggletip uses the Tooltip popup directly instead, see its docs) | `radix-ui` Popover                                                             | `react-aria-components` Popover (standalone, with `triggerRef` and `isOpen`) |

The shadcn implementations use the same component names and `data-slot` markers across bases where practical, but component props and state selectors can differ. Keep those variants under each base's `registry/bases/<base>/` directory. Source references: [button](https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/bases), [input](https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/bases), [base combobox](https://ui.shadcn.com/r/styles/base-nova/combobox.json), [Radix combobox](https://ui.shadcn.com/r/styles/radix-nova/combobox.json), and [React Aria combobox](https://ui.shadcn.com/r/styles/aria-nova/combobox.json).

### Scripts

```bash
npm run registry:build                 # public/r/<base>-<style>/<name>.json (also part of npm run build)
npm run test:registry-install -- aria  # install every item into a fresh app, per icon library, and type-check it
```

The `Registry Install` workflow runs `test:registry-install` for every base on each pull request. Component behavior is covered by Vitest (`tests/unit/registry`, every base variant) and Playwright (the component pages).

### React imports

Code we own imports named members from `react` (`import { useState, type ReactNode } from 'react'`); ESLint rejects the `React` namespace, default imports and `React.` member access. Vendored shadcn files under `components/ui/` and `registry/bases/*/ui/` keep `import * as React from 'react'` so they stay identical to upstream and easy to re-sync. The rule is for consistency and readability; switching import syntax alone is not a bundle-size optimization.

### Component checklist

1. Semantic color tokens only (`bg-muted`, `text-muted-foreground`, …), standard `rounded-*` sizes, no font families.
2. Icons through `IconPlaceholder`, with all five libraries.
3. shadcn components imported from `@/components/ui/*` and listed in `registryDependencies`.
4. Base-specific props or `data-*` selectors: one variant per base under `registry/bases/<base>/`.
5. Unit tests for every variant, then `npm run registry:build`.

The app sidebar and index are driven by `registry.json`. Component documentation lives in `app/components/_docs/<name>.tsx`, with user-facing examples under `app/components/_examples/<name>/`. Each docs module declares its examples alongside explicit lazy imports of their preview modules. Add one entry to `app/components/_docs/index.ts` and a preview wrapper under `registry/preview/` to make each registry component page available. Example source is read directly from the files rendered in the preview, so shown code stays in sync with the implementation.

## License

[MIT](LICENSE) © Francisco Valle
