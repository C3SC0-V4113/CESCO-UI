import Link from 'next/link';

import { CodeBlock } from '@/app/components/_components/code-block';
import { ExampleShowcase } from '@/app/components/_components/docs-sections';
import { OnThisPage } from '@/app/components/_components/on-this-page';
import {
  readFormExampleSource,
  readSourceFile,
  SUBMISSION_HELPER_INSTALL_PATH,
  SUBMISSION_HELPER_SOURCE_PATH,
} from '@/app/components/_docs/code';
import { defineExamples } from '@/app/components/_docs/types';

import DatePickerFormisch from './_examples/formisch/date-picker';
import DateRangePickerFormisch from './_examples/formisch/date-range-picker';
import FileDropzoneFormisch from './_examples/formisch/file-dropzone';
import LabelPickerFormisch from './_examples/formisch/label-picker';
import MoneyFieldFormisch from './_examples/formisch/money-field';
import MultiSelectFormisch from './_examples/formisch/multi-select';
import NumberFieldFormisch from './_examples/formisch/number-field';
import PasswordInputFormisch from './_examples/formisch/password-input';
import PhoneInputFormisch from './_examples/formisch/phone-input';
import DatePickerReactHookForm from './_examples/react-hook-form/date-picker';
import DateRangePickerReactHookForm from './_examples/react-hook-form/date-range-picker';
import FileDropzoneReactHookForm from './_examples/react-hook-form/file-dropzone';
import LabelPickerReactHookForm from './_examples/react-hook-form/label-picker';
import MoneyFieldReactHookForm from './_examples/react-hook-form/money-field';
import MultiSelectReactHookForm from './_examples/react-hook-form/multi-select';
import NumberFieldReactHookForm from './_examples/react-hook-form/number-field';
import PasswordInputReactHookForm from './_examples/react-hook-form/password-input';
import PhoneInputReactHookForm from './_examples/react-hook-form/phone-input';
import DatePickerTanStackForm from './_examples/tanstack-form/date-picker';
import DateRangePickerTanStackForm from './_examples/tanstack-form/date-range-picker';
import FileDropzoneTanStackForm from './_examples/tanstack-form/file-dropzone';
import LabelPickerTanStackForm from './_examples/tanstack-form/label-picker';
import MoneyFieldTanStackForm from './_examples/tanstack-form/money-field';
import MultiSelectTanStackForm from './_examples/tanstack-form/multi-select';
import NumberFieldTanStackForm from './_examples/tanstack-form/number-field';
import PasswordInputTanStackForm from './_examples/tanstack-form/password-input';
import PhoneInputTanStackForm from './_examples/tanstack-form/phone-input';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Forms',
  description: 'Use Cesco UI components with React Hook Form, TanStack Form, and Formisch.',
};

const reactHookForm = defineExamples({
  'phone-input-react-hook-form': {
    title: 'Phone Input',
    description: 'Validate an E.164 phone value with Zod.',
    source: readFormExampleSource('react-hook-form', 'phone-input'),
    preview: <PhoneInputReactHookForm />,
  },
  'password-input-react-hook-form': {
    title: 'Password Input',
    description: 'Require a minimum length and at least one number.',
    source: readFormExampleSource('react-hook-form', 'password-input'),
    preview: <PasswordInputReactHookForm />,
  },
  'multi-select-react-hook-form': {
    title: 'Multi Select',
    description: 'Require between one and three selected items.',
    source: readFormExampleSource('react-hook-form', 'multi-select'),
    preview: <MultiSelectReactHookForm />,
  },
  'label-picker-react-hook-form': {
    title: 'Label Picker',
    description: 'Store label ids, create a label from the search text and require one to three.',
    source: readFormExampleSource('react-hook-form', 'label-picker'),
    preview: <LabelPickerReactHookForm />,
  },
  'number-field-react-hook-form': {
    title: 'Number Field',
    description: 'Require a number between 1 and 99. Empty is null, never NaN.',
    source: readFormExampleSource('react-hook-form', 'number-field'),
    preview: <NumberFieldReactHookForm />,
  },
  'date-picker-react-hook-form': {
    title: 'Date Picker',
    description:
      'Validate an ISO date in 2026 with Zod. Empty is null, and the field ref focuses the input on error.',
    source: readFormExampleSource('react-hook-form', 'date-picker'),
    preview: <DatePickerReactHookForm />,
  },
  'date-range-picker-react-hook-form': {
    title: 'Date Range Picker',
    description:
      'Bind the whole { start, end } object as one field and validate it with Zod: both dates, their order and the 2026 limits. Both inputs get aria-invalid and the same error.',
    source: readFormExampleSource('react-hook-form', 'date-range-picker'),
    preview: <DateRangePickerReactHookForm />,
  },
  'file-dropzone-react-hook-form': {
    title: 'File Dropzone',
    description: 'Require one to three files with Zod. The field ref focuses Browse on error.',
    source: readFormExampleSource('react-hook-form', 'file-dropzone'),
    preview: <FileDropzoneReactHookForm />,
  },
  'money-field-react-hook-form': {
    title: 'Money Field',
    description: 'Store integer cents and validate the range. Empty is null.',
    source: readFormExampleSource('react-hook-form', 'money-field'),
    preview: <MoneyFieldReactHookForm />,
  },
});

const tanstackForm = defineExamples({
  'phone-input-tanstack-form': {
    title: 'Phone Input',
    description: 'Validate an E.164 phone value with Zod on submit.',
    source: readFormExampleSource('tanstack-form', 'phone-input'),
    preview: <PhoneInputTanStackForm />,
  },
  'password-input-tanstack-form': {
    title: 'Password Input',
    description: 'Require a minimum length and at least one number.',
    source: readFormExampleSource('tanstack-form', 'password-input'),
    preview: <PasswordInputTanStackForm />,
  },
  'multi-select-tanstack-form': {
    title: 'Multi Select',
    description: 'Require between one and three selected items.',
    source: readFormExampleSource('tanstack-form', 'multi-select'),
    preview: <MultiSelectTanStackForm />,
  },
  'label-picker-tanstack-form': {
    title: 'Label Picker',
    description: 'Store label ids, create a label from the search text and require one to three.',
    source: readFormExampleSource('tanstack-form', 'label-picker'),
    preview: <LabelPickerTanStackForm />,
  },
  'number-field-tanstack-form': {
    title: 'Number Field',
    description: 'Require a number between 1 and 99. Empty is null, never NaN.',
    source: readFormExampleSource('tanstack-form', 'number-field'),
    preview: <NumberFieldTanStackForm />,
  },
  'date-picker-tanstack-form': {
    title: 'Date Picker',
    description: 'Validate an ISO date in 2026 with Zod on submit. Empty is null.',
    source: readFormExampleSource('tanstack-form', 'date-picker'),
    preview: <DatePickerTanStackForm />,
  },
  'date-range-picker-tanstack-form': {
    title: 'Date Range Picker',
    description:
      'Bind the whole { start, end } object as one field and validate it with Zod: both dates, their order and the 2026 limits. Both inputs get aria-invalid and the same error.',
    source: readFormExampleSource('tanstack-form', 'date-range-picker'),
    preview: <DateRangePickerTanStackForm />,
  },
  'file-dropzone-tanstack-form': {
    title: 'File Dropzone',
    description: 'Require one to three files with Zod on submit. Browse takes focus on error.',
    source: readFormExampleSource('tanstack-form', 'file-dropzone'),
    preview: <FileDropzoneTanStackForm />,
  },
  'money-field-tanstack-form': {
    title: 'Money Field',
    description: 'Store integer cents and validate the range. Empty is null.',
    source: readFormExampleSource('tanstack-form', 'money-field'),
    preview: <MoneyFieldTanStackForm />,
  },
});

const formisch = defineExamples({
  'phone-input-formisch': {
    title: 'Phone Input',
    description: 'Validate an E.164 phone value with Valibot.',
    source: readFormExampleSource('formisch', 'phone-input'),
    preview: <PhoneInputFormisch />,
  },
  'password-input-formisch': {
    title: 'Password Input',
    description: 'Require a minimum length and at least one number.',
    source: readFormExampleSource('formisch', 'password-input'),
    preview: <PasswordInputFormisch />,
  },
  'multi-select-formisch': {
    title: 'Multi Select',
    description: 'Require between one and three selected items.',
    source: readFormExampleSource('formisch', 'multi-select'),
    preview: <MultiSelectFormisch />,
  },
  'label-picker-formisch': {
    title: 'Label Picker',
    description: 'Store label ids, create a label from the search text and require one to three.',
    source: readFormExampleSource('formisch', 'label-picker'),
    preview: <LabelPickerFormisch />,
  },
  'number-field-formisch': {
    title: 'Number Field',
    description: 'Require a number between 1 and 99. Empty is null, never NaN.',
    source: readFormExampleSource('formisch', 'number-field'),
    preview: <NumberFieldFormisch />,
  },
  'date-picker-formisch': {
    title: 'Date Picker',
    description: 'Validate an ISO date in 2026 with Valibot. Empty is null.',
    source: readFormExampleSource('formisch', 'date-picker'),
    preview: <DatePickerFormisch />,
  },
  'date-range-picker-formisch': {
    title: 'Date Range Picker',
    description:
      'Bind the whole { start, end } object as one field and validate it with Valibot: both dates, their order and the 2026 limits. Both inputs get aria-invalid and the same error.',
    source: readFormExampleSource('formisch', 'date-range-picker'),
    preview: <DateRangePickerFormisch />,
  },
  'file-dropzone-formisch': {
    title: 'File Dropzone',
    description:
      'Require one to three files with Valibot. Browse takes focus on an invalid submit.',
    source: readFormExampleSource('formisch', 'file-dropzone'),
    preview: <FileDropzoneFormisch />,
  },
  'money-field-formisch': {
    title: 'Money Field',
    description: 'Store integer cents and validate the range. Empty is null.',
    source: readFormExampleSource('formisch', 'money-field'),
    preview: <MoneyFieldFormisch />,
  },
});

const groups = [
  {
    id: 'react-hook-form',
    title: 'React Hook Form',
    description:
      'Wrap the control in a Controller, validate with zodResolver, and pass the field state to Field and FieldError.',
    install: 'npm install react-hook-form @hookform/resolvers zod',
    examples: reactHookForm,
  },
  {
    id: 'tanstack-form',
    title: 'TanStack Form',
    description:
      'Bind the control with form.Field, validate with a Zod schema on submit, and render field errors with FieldError.',
    install: 'npm install @tanstack/react-form zod',
    examples: tanstackForm,
  },
  {
    id: 'formisch',
    title: 'Formisch',
    description: 'Bind controls with Formisch Field and validate with Valibot.',
    install: 'npm install @formisch/react valibot',
    examples: formisch,
  },
];

const submissionHelperSource = readSourceFile(SUBMISSION_HELPER_SOURCE_PATH);

const sections: PageSectionLink[] = [
  { id: 'submission-helper', title: 'Submission helper' },
  ...groups.flatMap((group) => [
    { id: group.id, title: group.title },
    ...group.examples.map(({ id, title }) => ({
      id: `example-${id}`,
      title: `${group.title}: ${title}`,
    })),
  ]),
];

export default function FormsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <header className="space-y-3">
        <p className="text-sm text-muted-foreground">Guide</p>
        <h1 className="text-3xl font-semibold tracking-tight">Forms</h1>
        <p className="max-w-2xl text-muted-foreground">
          Cesco UI controls work with React Hook Form, TanStack Form, and Formisch through shadcn
          Field primitives. The integration is identical across Base UI, Radix, and React Aria; only
          the import path of the component changes. Add Field first with{' '}
          <code>npx shadcn@latest add field</code>. Each library below also lists the packages its
          snippets need; install them next to the shadcn components. Browse the{' '}
          <Link className="underline underline-offset-4" href="/">
            components
          </Link>{' '}
          for installation details.
        </p>
      </header>
      <div className="mt-10 grid min-w-0 gap-10 xl:grid-cols-[minmax(0,1fr)_12rem]">
        <article className="min-w-0 space-y-12">
          <section
            id="submission-helper"
            aria-labelledby="submission-helper-heading"
            className="min-w-0 space-y-3"
          >
            <h2 id="submission-helper-heading" className="text-xl font-semibold tracking-tight">
              Submission helper
            </h2>
            <p className="text-sm text-muted-foreground">
              Every snippet below imports a small helper that announces each submit to screen
              readers and prints the submitted payload. It is demo scaffolding and optional in real
              apps. To run the snippets as written, save this file as{' '}
              <code>{SUBMISSION_HELPER_INSTALL_PATH}</code>.
            </p>
            <CodeBlock
              code={submissionHelperSource}
              language="tsx"
              title={SUBMISSION_HELPER_INSTALL_PATH}
            />
          </section>
          {groups.map((group) => (
            <section
              key={group.id}
              id={group.id}
              aria-labelledby={`${group.id}-heading`}
              className="min-w-0 space-y-8"
            >
              <div className="space-y-2">
                <h2 id={`${group.id}-heading`} className="text-xl font-semibold tracking-tight">
                  {group.title}
                </h2>
                <p className="text-sm text-muted-foreground">{group.description}</p>
                <CodeBlock
                  code={group.install}
                  language="bash"
                  title={`${group.title} install command`}
                />
              </div>
              {group.examples.map((example) => (
                <section
                  key={example.id}
                  id={`example-${example.id}`}
                  aria-labelledby={`example-${example.id}-heading`}
                  className="min-w-0 space-y-3"
                >
                  <h3
                    id={`example-${example.id}-heading`}
                    className="text-lg font-medium tracking-tight"
                  >
                    {example.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">{example.description}</p>
                  <ExampleShowcase example={example} />
                </section>
              ))}
            </section>
          ))}
        </article>
        <OnThisPage sections={sections} />
      </div>
    </div>
  );
}
