import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { configure, fireEvent, render, screen } from '@testing-library/react';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

import {
  copyButtonApi,
  datePickerApi,
  fileDropzoneApi,
  fileDropzonePartsApi,
  dateRangePickerApi,
  passwordInputApi,
  phoneInputApi,
  richTextEditorApi,
  richTextEditorPartsApi,
  toggletipApi,
  truncatedTextApi,
} from '@/app/components/_docs/api';
import { readExampleSource, readFormExampleSource } from '@/app/components/_docs/code';
import {
  componentBaseFromPathname,
  componentBases,
  generateComponentParams,
} from '@/app/components/_docs/routes';
import { Button } from '@/components/ui/button';
import { CodeBlockCopyButton } from '@/components/ui/code-block';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import registry from '@/registry.json';

const exampleRoot = 'app/components/_examples';
const bases = ['base', 'radix', 'aria'] as const;

configure({ testIdAttribute: 'data-slot' });

function declaredProps(relativePath: string, typeName: string) {
  const source = ts.createSourceFile(
    relativePath,
    readFileSync(join(process.cwd(), relativePath), 'utf8'),
    ts.ScriptTarget.Latest,
    true
  );
  const declaration = source.statements.find(
    (statement): statement is ts.TypeAliasDeclaration =>
      ts.isTypeAliasDeclaration(statement) && statement.name.text === typeName
  );
  if (!declaration) throw new Error(`${typeName} was not found in ${relativePath}`);

  const names = new Set<string>();
  function visit(node: ts.Node) {
    if (ts.isTypeLiteralNode(node)) {
      for (const member of node.members) {
        if (ts.isPropertySignature(member) && member.name && ts.isIdentifier(member.name)) {
          names.add(member.name.text);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(declaration.type);
  return [...names].sort();
}

function sourcePropTypes(relativePath: string, typeName: string) {
  const source = ts.createSourceFile(
    relativePath,
    readFileSync(join(process.cwd(), relativePath), 'utf8'),
    ts.ScriptTarget.Latest,
    true
  );
  const declaration = source.statements.find(
    (statement): statement is ts.TypeAliasDeclaration =>
      ts.isTypeAliasDeclaration(statement) && statement.name.text === typeName
  );
  if (!declaration) throw new Error(`${typeName} was not found in ${relativePath}`);

  const props = new Map<string, string>();
  function visit(node: ts.Node) {
    if (ts.isTypeLiteralNode(node)) {
      for (const member of node.members) {
        if (
          ts.isPropertySignature(member) &&
          member.name &&
          ts.isIdentifier(member.name) &&
          member.type
        ) {
          props.set(member.name.text, member.type.getText(source));
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(declaration.type);
  return props;
}

function sourceParameterDefaults(relativePath: string, functionName: string) {
  const source = ts.createSourceFile(
    relativePath,
    readFileSync(join(process.cwd(), relativePath), 'utf8'),
    ts.ScriptTarget.Latest,
    true
  );
  const declaration = source.statements.find(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === functionName
  );
  if (
    !declaration ||
    !declaration.parameters[0] ||
    !ts.isObjectBindingPattern(declaration.parameters[0].name)
  ) {
    throw new Error(`${functionName} defaults were not found in ${relativePath}`);
  }
  const defaults = new Map<string, string>();
  for (const binding of declaration.parameters[0].name.elements) {
    if (!ts.isIdentifier(binding.name)) continue;
    const initializer = binding.initializer;
    if (initializer && ts.isStringLiteral(initializer)) {
      defaults.set(binding.name.text, JSON.stringify(initializer.text));
    } else if (initializer) {
      defaults.set(binding.name.text, initializer.getText(source));
    } else {
      defaults.set(binding.name.text, 'undefined');
    }
  }
  return defaults;
}

function documentedProps(rows: { name: string }[], summaryRow: string) {
  return rows
    .map(({ name }) => name)
    .filter((name) => name !== summaryRow)
    .sort();
}

describe('component documentation routes', () => {
  it('generates a static route for each component and base', () => {
    const params = generateComponentParams();
    expect(params).toHaveLength(registry.items.length * componentBases.length);
    expect(params).toContainEqual({ base: 'aria', name: 'phone-input' });
    expect(params).toContainEqual({ base: 'radix', name: 'password-input' });
  });

  it('keeps a base when parsing a component URL and defaults legacy URLs to base', () => {
    expect(componentBaseFromPathname('/components/radix/phone-input')).toBe('radix');
    expect(componentBaseFromPathname('/components/aria/password-input')).toBe('aria');
    expect(componentBaseFromPathname('/components/password-input')).toBe('base');
  });
});

describe('per-base example imports', () => {
  const expectedExamples = {
    'copy-button': [
      'animation.tsx',
      'custom-labels.tsx',
      'default.tsx',
      'icon-only.tsx',
      'native-props.tsx',
      'with-text.tsx',
    ],
    'label-picker': ['color-picker.tsx', 'creatable.tsx', 'create-dialog.tsx', 'default.tsx'],
    'multi-select': [
      'async-search.tsx',
      'composed-async.tsx',
      'creatable.tsx',
      'custom-create.tsx',
      'custom-items.tsx',
      'default.tsx',
      'disabled.tsx',
      'free-tags.tsx',
      'group-select.tsx',
      'grouped.tsx',
      'infinite-virtual.tsx',
      'invalid-trigger.tsx',
      'invalid.tsx',
      'keep-search.tsx',
      'max-selected.tsx',
      'overflow.tsx',
      'select-all.tsx',
      'selected-list.tsx',
      'spanish-labels.tsx',
      'trigger.tsx',
      'with-icons.tsx',
    ],
    'confirm-dialog': [
      'async-error.tsx',
      'basic.tsx',
      'destructive.tsx',
      'provider.tsx',
      'reason.tsx',
      'spanish.tsx',
      'use-confirm.tsx',
    ],
    'date-picker': [
      'default.tsx',
      'form.tsx',
      'locale-es.tsx',
      'min-max.tsx',
      'presets.tsx',
      'with-field.tsx',
    ],
    'date-range-picker': [
      'default.tsx',
      'form.tsx',
      'locale-es.tsx',
      'min-max.tsx',
      'presets.tsx',
      'two-months.tsx',
      'with-field.tsx',
    ],
    'file-dropzone': ['default.tsx', 'form.tsx', 'limits.tsx', 'spanish.tsx', 'upload.tsx'],
    'money-field': ['default.tsx', 'minor-units.tsx', 'whole-amounts.tsx', 'with-field.tsx'],
    'number-field': [
      'currency-es.tsx',
      'currency.tsx',
      'default.tsx',
      'min-max-step.tsx',
      'percent.tsx',
      'steppers.tsx',
      'units.tsx',
      'with-field.tsx',
    ],
    'rich-text-editor': ['blocks.tsx', 'bubble.tsx', 'count.tsx', 'default.tsx', 'form.tsx'],
    'password-input': [
      'custom-labels.tsx',
      'default.tsx',
      'disabled.tsx',
      'invalid.tsx',
      'with-field.tsx',
    ],
    toggletip: [
      'controlled.tsx',
      'custom-label.tsx',
      'default.tsx',
      'in-dialog.tsx',
      'rich-content.tsx',
      'with-field.tsx',
    ],
    'truncated-text': [
      'default.tsx',
      'detect.tsx',
      'link-tooltip.tsx',
      'show-more.tsx',
      'table-cell.tsx',
    ],
    'phone-input': [
      'composition.tsx',
      'default-country.tsx',
      'default.tsx',
      'disabled.tsx',
      'invalid.tsx',
      'pinned-countries.tsx',
      'restricted-countries.tsx',
      'spanish-locale.tsx',
      'with-field.tsx',
      'without-country-picker.tsx',
    ],
  };

  // Items whose files are all shared (no `{base}` file in registry.json).
  const sharedOnly = new Set(
    registry.items
      .filter((item) => !item.files?.some((file) => file.path.includes('{base}')))
      .map(({ name }) => name)
  );

  it('keeps all examples in sync across bases and shows installable imports', () => {
    for (const { name } of registry.items.filter((item) => item.type !== 'registry:hook')) {
      const expectedFiles = expectedExamples[name as keyof typeof expectedExamples];
      expect(expectedFiles).toBeDefined();
      const normalizedSourceByFile = new Map<string, string>();

      for (const base of bases) {
        const directory = join(exampleRoot, base, name);
        const files = readdirSync(directory)
          .filter((file) => file.endsWith('.tsx'))
          .sort();
        expect(files).toEqual(expectedFiles);

        for (const file of files) {
          const source = readFileSync(join(directory, file), 'utf8').trim();
          // Shared-only items have no per-base entry; their examples import the shared file.
          const baseImport = sharedOnly.has(name)
            ? `@/registry/shared/components/${name}`
            : `@/registry/bases/${base}/${name}/${name}`;
          // A shared-only item may also ship a server-safe `-static` entry, which examples can use.
          expect(
            source.includes(`from '${baseImport}'`) ||
              source.includes(`from '${baseImport}-static'`)
          ).toBe(true);
          expect(source).not.toMatch(/from ['"]@\/app\//);

          const normalized = source
            .replace(
              new RegExp(`@/registry/bases/${base}/([\\w-]+)/\\1(?=')`, 'g'),
              '@/components/$1'
            )
            .replaceAll(`@/registry/bases/${base}/ui/`, '@/components/ui/')
            .replace(/@\/registry\/shared\/lib\/([\w-]+)'/g, "@/lib/$1'")
            .replaceAll(`@/registry/shared/components/${name}'`, `@/components/${name}'`)
            .replaceAll(
              `@/registry/shared/components/${name}-static'`,
              `@/components/${name}-static'`
            );
          // Examples that compose another primitive (a Dialog) or use the base's own button
          // API (React Aria's onPress and isDisabled) legitimately differ per base.
          const perBase =
            file === 'in-dialog.tsx' ||
            file === 'native-props.tsx' ||
            file === 'link-tooltip.tsx' ||
            file === 'show-more.tsx';
          const key = perBase ? `${base}:${file}` : file;
          const expectedNormalized = normalizedSourceByFile.get(key) ?? normalized;
          expect(normalized).toBe(expectedNormalized);
          normalizedSourceByFile.set(key, expectedNormalized);

          expect(readExampleSource(base, name, file)).toBe(normalized);
          expect(readExampleSource(base, name, file)).not.toContain('@/registry/bases/');
        }
      }
    }
  });
});

describe('truncated text docs', () => {
  it('documents the exports and defaults of the shared source', () => {
    const path = 'registry/shared/components/truncated-text-static.tsx';
    const rows = new Set(truncatedTextApi.map(({ name }) => name));
    for (const name of [
      'TruncatedText',
      'TruncatedTextContent',
      'TruncatedTextStatic',
      'truncatedTextVariants',
      'useTruncatedText',
      'lines',
      'width',
    ]) {
      expect(rows.has(name)).toBe(true);
    }
    expect(declaredProps(path, 'TruncatedTextStaticProps')).toEqual(['lines', 'width']);
    const defaults = sourceParameterDefaults(path, 'TruncatedTextStatic');
    for (const name of ['lines', 'width']) {
      const row = truncatedTextApi.find((item) => item.name === name);
      expect(row?.defaultValue).toBe(defaults.get(name)?.replaceAll("'", '"'));
    }
  });

  it.each(bases)(
    'keeps the %s examples free of Trigger, expanded state and title props',
    (base) => {
      for (const file of readdirSync(join(exampleRoot, base, 'truncated-text'))) {
        const source = readFileSync(join(exampleRoot, base, 'truncated-text', file), 'utf8');
        expect(source).not.toMatch(/TruncatedTextTrigger|defaultExpanded|tabIndex/);
      }
    }
  );
});

describe('date picker docs', () => {
  it('documents every root prop of the shared source', () => {
    const rows = datePickerApi.flatMap(({ name }) => name.split(', '));
    const props = declaredProps(
      'registry/shared/components/date-picker.tsx',
      'DatePickerCoreProps'
    );
    expect(props.length).toBeGreaterThan(10);
    expect(props.filter((name) => !rows.includes(name))).toEqual([]);
  });
});

describe('date range picker docs', () => {
  it('documents every root prop of the shared source', () => {
    const rows = dateRangePickerApi.flatMap(({ name }) => name.split(', '));
    const own = declaredProps(
      'registry/shared/components/date-range-picker.tsx',
      'DateRangePickerCoreProps'
    );
    expect(own.length).toBeGreaterThan(15);
    expect(own.filter((name) => !rows.includes(name))).toEqual([]);
  });
});

describe('rich text editor docs', () => {
  it('documents every root prop of the shared source', () => {
    const rows = richTextEditorApi.map(({ name }) => name);
    const props = declaredProps(
      'registry/shared/components/rich-text-editor.tsx',
      'RichTextEditorRootProps'
    ).filter((name) => name !== 'className' && name !== 'children');
    expect(props.length).toBeGreaterThan(8);
    expect(props.filter((name) => !rows.includes(name))).toEqual([]);
  });

  it('documents the parts and the hook', () => {
    const rows = richTextEditorPartsApi.map(({ name }) => name).join(' ');
    for (const part of [
      'RichTextEditorRoot',
      'RichTextEditorToolbar',
      'RichTextEditorToolbarGroup',
      'RichTextEditorSeparator',
      'RichTextEditorBold',
      'RichTextEditorUndo',
      'RichTextEditorRedo',
      'RichTextEditorContent',
      'RichTextEditorInput',
      'useRichTextEditor',
    ]) {
      expect(rows).toContain(part);
    }
  });
});

describe('file dropzone docs', () => {
  it('documents every root prop and part of the shared source', () => {
    const rows = fileDropzoneApi.flatMap(({ name }) => name.split(', '));
    const props = declaredProps(
      'registry/shared/components/file-dropzone.tsx',
      'FileDropzoneProps'
    );
    expect(props.length).toBeGreaterThan(8);
    expect(props.filter((name) => !rows.includes(name))).toEqual([]);
    const parts = new Set(fileDropzonePartsApi.map(({ name }) => name));
    for (const name of [
      'FileDropzone',
      'FileDropzoneArea',
      'FileDropzonePrompt',
      'FileDropzoneTrigger',
      'FileDropzoneInput',
      'FileDropzoneHint',
      'FileDropzoneErrors',
      'FileDropzoneStatus',
      'FileDropzoneList',
      'FileDropzoneItem',
      'FileDropzoneRemove',
      'FileDropzoneProgress',
      'useFileDropzone',
    ]) {
      expect(parts.has(name)).toBe(true);
    }
  });
});

describe('form guide examples', () => {
  const forms = (['react-hook-form', 'tanstack-form', 'formisch'] as const).flatMap((library) =>
    (
      [
        'phone-input',
        'password-input',
        'multi-select',
        'label-picker',
        'number-field',
        'money-field',
        'date-picker',
        'file-dropzone',
        'date-range-picker',
      ] as const
    ).map((name) => [library, name] as const)
  );

  it.each(forms)('shows an installable import for %s %s', (library, name) => {
    const source = readFormExampleSource(library, name);
    expect(source).toContain(`from '@/components/${name}'`);
    expect(source).not.toContain('@/registry/bases/');
    const fieldBinding = {
      'react-hook-form': 'zodResolver',
      'tanstack-form': 'form.Field',
      formisch: 'FormischField',
    };
    expect(source).toContain(fieldBinding[library]);
  });

  it.each(forms)('points %s %s at the copyable submission helper', (library, name) => {
    const source = readFormExampleSource(library, name);
    expect(source).toContain("from '@/components/submission-result'");
    expect(source).not.toContain('@/app/forms/');
  });
});

describe('documented component APIs', () => {
  it('matches phone input docs to its declared public props', () => {
    const path = 'registry/shared/components/phone-input.tsx';
    expect(declaredProps(path, 'PhoneInputProps')).toEqual(
      documentedProps(phoneInputApi, 'InputHTMLAttributes')
    );
    const types = sourcePropTypes(path, 'PhoneInputProps');
    const defaults = sourceParameterDefaults(path, 'PhoneInputCore');
    const props = phoneInputApi.filter((item) => item.name !== 'InputHTMLAttributes');
    const documented = Object.fromEntries(
      props.map(({ name, type, defaultValue }) => [name, { type, defaultValue }])
    );
    const source = Object.fromEntries(
      props.map(({ name }) => {
        const sourceDefault = defaults.get(name);
        const defaultValue =
          name === 'countries'
            ? 'all countries'
            : sourceDefault === 'EMPTY_PINNED_COUNTRIES'
              ? '[]'
              : sourceDefault;
        return [name, { type: types.get(name), defaultValue }];
      })
    );
    expect(defaults.get('countries'), 'countries source default').toBe('undefined');
    expect(documented).toEqual(source);
  });

  it.each(bases)('matches %s copy button docs to its declared custom props', (base) => {
    const relativePath = `registry/bases/${base}/copy-button/copy-button.tsx`;
    expect(declaredProps(relativePath, 'CopyButtonProps')).toEqual(
      documentedProps(copyButtonApi, 'Button attributes')
    );
    const types = sourcePropTypes(relativePath, 'CopyButtonProps');
    const defaults = sourceParameterDefaults(relativePath, 'CopyButton');
    const props = copyButtonApi.filter((item) => item.name !== 'Button attributes');
    const documented = Object.fromEntries(
      props.map(({ name, type, defaultValue }) => [
        name,
        { type, defaultValue: name === 'value' ? 'undefined' : defaultValue },
      ])
    );
    const source = Object.fromEntries(
      props.map(({ name }) => {
        const sourceDefault = defaults.get(name);
        return [
          name,
          {
            type: types.get(name),
            defaultValue:
              name === 'labels'
                ? '{ copy: "Copy", copied: "Copied", failed: "Copy failed" }'
                : sourceDefault,
          },
        ];
      })
    );
    expect(documented).toEqual(source);
  });

  it('matches toggletip docs to its declared root props and defaults', () => {
    const path = 'registry/shared/components/toggletip.tsx';
    const rootRows = toggletipApi.filter(
      ({ name }) => !name.includes(' ') && name !== 'useToggletip'
    );
    expect(declaredProps(path, 'ToggletipRootProps').filter((name) => name !== 'children')).toEqual(
      documentedProps(rootRows, '')
    );
    const defaults = sourceParameterDefaults(path, 'ToggletipRoot');
    for (const { name, defaultValue } of rootRows) {
      expect([name, defaults.get(name === 'open' ? 'openProp' : name)]).toEqual([
        name,
        defaultValue,
      ]);
    }
  });

  it.each(bases)('documents the %s toggletip trigger label default', (base) => {
    const relativePath = `registry/bases/${base}/toggletip/toggletip.tsx`;
    const row = toggletipApi.find(({ name }) => name === 'ToggletipTrigger label');
    expect(sourceParameterDefaults(relativePath, 'ToggletipTrigger').get('label')).toBe(
      row?.defaultValue
    );
  });

  it.each(bases)('matches %s password docs to its declared custom props', (base) => {
    const relativePath = `registry/bases/${base}/password-input/password-input.tsx`;
    expect(declaredProps(relativePath, 'PasswordInputProps')).toEqual(
      documentedProps(passwordInputApi, 'InputGroupInput attributes')
    );
    const types = sourcePropTypes(relativePath, 'PasswordInputProps');
    const defaults = sourceParameterDefaults(relativePath, 'PasswordInput');
    const props = passwordInputApi.filter((item) => item.name !== 'InputGroupInput attributes');
    const documented = Object.fromEntries(
      props.map(({ name, type, defaultValue }) => [name, { type, defaultValue }])
    );
    const source = Object.fromEntries(
      props.map(({ name }) => [name, { type: types.get(name), defaultValue: defaults.get(name) }])
    );
    expect(documented).toEqual(source);
  });
});

describe('shadcn code controls', () => {
  it('copies code and announces success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(<CodeBlockCopyButton value="example source" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await screen.findByRole('button', { name: 'Copied' });
    expect(writeText).toHaveBeenCalledWith('example source');
  });

  it('expands the collapsible code content', async () => {
    render(
      <Collapsible>
        <CollapsibleTrigger render={<Button variant="ghost" />}>View Code</CollapsibleTrigger>
        <CollapsibleContent>Full example source</CollapsibleContent>
      </Collapsible>
    );

    fireEvent.click(screen.getByRole('button', { name: 'View Code' }));
    expect(await screen.findByText('Full example source')).toBeTruthy();
  });
});
