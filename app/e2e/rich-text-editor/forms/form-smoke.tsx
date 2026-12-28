'use client';

import { Field as FormischField, Form, useForm as useFormisch } from '@formisch/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm as useTanStackForm } from '@tanstack/react-form';
import { useRef, useState, type FormEvent, type Ref } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as v from 'valibot';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  RichTextEditorBold,
  RichTextEditorContent,
  RichTextEditorRoot,
  RichTextEditorToolbar,
  RichTextEditorUndo,
  RichTextEditorItalic,
} from '@/registry/bases/base/rich-text-editor/rich-text-editor';

type BooleanProp = boolean;

const MESSAGE = 'Notes are required.';
const zodSchema = z.object({ notes: z.string().min(1, MESSAGE) });
const valibotSchema = v.object({ notes: v.pipe(v.string(), v.minLength(1, MESSAGE)) });

function Editor({
  library,
  value,
  onValueChange,
  onBlur,
  invalid,
  ref,
}: {
  library: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur: () => void;
  invalid: BooleanProp;
  ref: Ref<HTMLElement>;
}) {
  return (
    <RichTextEditorRoot
      features={['bold', 'italic', 'history']}
      value={value}
      onValueChange={onValueChange}
      onBlur={onBlur}
      invalid={invalid}
    >
      <RichTextEditorToolbar>
        <RichTextEditorBold />
        <RichTextEditorItalic />
        <RichTextEditorUndo />
      </RichTextEditorToolbar>
      <RichTextEditorContent ref={ref} aria-labelledby={`${library}-label`} />
    </RichTextEditorRoot>
  );
}

function ReactHookFormSmoke() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(zodSchema),
    defaultValues: { notes: '' },
    mode: 'onTouched',
  });
  return (
    <form
      aria-label="React Hook Form"
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit((values) => setSubmitted(values.notes))(event);
      }}
    >
      <Controller
        name="notes"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel id="rhf-label">RHF notes</FieldLabel>
            <Editor
              library="rhf"
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              invalid={fieldState.invalid}
              ref={field.ref}
            />
            <output data-testid="rhf-state">
              {fieldState.isTouched ? 'touched' : 'untouched'}|{fieldState.error?.message ?? ''}
            </output>
          </Field>
        )}
      />
      <Button type="submit">Submit RHF</Button>
      <output data-testid="rhf-submitted">{submitted}</output>
    </form>
  );
}

function TanStackFormSmoke() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  const form = useTanStackForm({
    defaultValues: { notes: '' },
    validators: { onSubmit: zodSchema },
    onSubmit: ({ value }) => setSubmitted(value.notes),
    onSubmitInvalid: () => ref.current?.focus(),
  });
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void form.handleSubmit();
  };
  return (
    <form aria-label="TanStack Form" noValidate onSubmit={handleSubmit}>
      <form.Field name="notes">
        {(field) => (
          <Field data-invalid={field.state.meta.isTouched && !field.state.meta.isValid}>
            <FieldLabel id="tanstack-label">TanStack notes</FieldLabel>
            <Editor
              library="tanstack"
              value={field.state.value}
              onValueChange={field.handleChange}
              onBlur={field.handleBlur}
              invalid={field.state.meta.isTouched && !field.state.meta.isValid}
              ref={ref}
            />
            <output data-testid="tanstack-state">
              {field.state.meta.isTouched ? 'touched' : 'untouched'}|
              {field.state.meta.errors.map((error) => error?.message).join(',')}
            </output>
          </Field>
        )}
      </form.Field>
      <Button type="submit">Submit TanStack</Button>
      <output data-testid="tanstack-submitted">{submitted}</output>
    </form>
  );
}

function FormischSmoke() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  const form = useFormisch({ schema: valibotSchema, initialInput: { notes: '' } });
  return (
    <Form
      of={form}
      onSubmit={(output) => setSubmitted(output.notes)}
      // Formisch has no invalid-submit callback, so focus the text explicitly after a failed submit.
      onSubmitCapture={() => requestAnimationFrame(() => ref.current?.focus())}
      aria-label="Formisch"
    >
      <FormischField of={form} path={['notes']}>
        {(field) => (
          <Field data-invalid={field.errors !== null}>
            <FieldLabel id="formisch-label">Formisch notes</FieldLabel>
            <Editor
              library="formisch"
              value={field.input ?? ''}
              onValueChange={field.onChange}
              onBlur={() => field.props.onBlur()}
              invalid={field.errors !== null}
              ref={ref}
            />
            <output data-testid="formisch-state">
              {field.isTouched ? 'touched' : 'untouched'}|{field.errors?.join(',') ?? ''}
            </output>
          </Field>
        )}
      </FormischField>
      <Button type="submit">Submit Formisch</Button>
      <output data-testid="formisch-submitted">{submitted}</output>
    </Form>
  );
}

export function FormSmoke() {
  return (
    <main className="max-w-xl space-y-6 p-4">
      <ReactHookFormSmoke />
      <TanStackFormSmoke />
      <FormischSmoke />
    </main>
  );
}
