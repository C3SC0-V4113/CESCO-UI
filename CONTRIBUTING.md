# Contributing to cesco-ui

Start with the [good first issues](https://github.com/C3SC0-V4113/CESCO-UI/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or help improve an example, fix a documentation gap, or reproduce a bug. Discuss new components and changes to public component APIs in a [feature request](https://github.com/C3SC0-V4113/CESCO-UI/issues/new?template=feature_request.yml) before implementing them.

## Set up the project

Fork and clone the repository. Use Node.js 24 as specified in `.nvmrc`.

```bash
nvm use # If you use nvm
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to browse the documentation and component demos. The [registry development reference](README.md#registry) explains how source files become installable items.

## Change a registry item

- Follow the semantic design tokens and component rules in [DESIGN.md](DESIGN.md). Add `data-slot` markers to custom components and vendored primitives.
- Use [registry dependencies and package dependencies](README.md#layout) for the code consumers need after installation. Use `IconPlaceholder` for all five supported icon libraries.
- Share code across Base UI, Radix, and React Aria when their APIs allow it. Add a variant under each base when the primitive API differs. Cover each variant in unit tests using `describe.each`.
- Keep user-facing strings in English by default and make them overridable through props. Add or update a demo and register new demos in the component docs. Construct button-styled links with `Link` or `a` and `buttonVariants`.

## Verify your change

| Command                                   | When to run                                               |
| ----------------------------------------- | --------------------------------------------------------- |
| `npm run check`                           | Before opening a pull request.                            |
| `npm run registry:build`                  | When changing registry items or their build.              |
| `npm run test:registry-install -- <base>` | When changing the code installed by shadcn for that base. |
| `npm run test:e2e`                        | When changing behavior covered by browser tests.          |

Use `base`, `radix`, or `aria` for `<base>`. Run the installation check for all three when a change affects shared registry output. It installs the built registry into a fresh shadcn project and type-checks the result for each icon library. If you run Playwright in parallel worktrees, give each run a different `E2E_PORT`.

GitHub Actions runs Quality, Playwright Tests, and Registry Install. Include the checks you ran locally and their results in the pull request.

## Open a pull request

Branch from `main`, keep the change focused, and use [Conventional Commits](https://www.conventionalcommits.org/) such as `fix(registry): preserve the selected date`. Use the pull request template to link the issue, describe the change, and include evidence for visible or interactive changes.

Use the [issue forms](https://github.com/C3SC0-V4113/CESCO-UI/issues/new/choose) for bugs and proposals. Follow the [security policy](SECURITY.md) for vulnerabilities. [AGENTS.md](AGENTS.md) covers the repository rules for automated contributors.
