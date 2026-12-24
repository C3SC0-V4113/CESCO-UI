'use client';

import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  RichTextEditorBold,
  RichTextEditorContent,
  RichTextEditorInput,
  RichTextEditorItalic,
  RichTextEditorRedo,
  RichTextEditorRoot,
  RichTextEditorToolbar,
  RichTextEditorUndo,
} from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

export default function RichTextEditorFormExample() {
  const [ready, setReady] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(String(new FormData(event.currentTarget).get('notes')));
  };
  return (
    <form onSubmit={handleSubmit} onReset={() => setSubmitted(null)} className="max-w-xl">
      <FieldGroup>
        <Field>
          <FieldLabel id="rte-form-label">Notes</FieldLabel>
          <RichTextEditorRoot
            features={['bold', 'italic', 'history']}
            defaultValue="<p>Reset restores this text.</p>"
            onReadyChange={setReady}
          >
            <RichTextEditorToolbar>
              <RichTextEditorBold />
              <RichTextEditorItalic />
              <RichTextEditorUndo />
              <RichTextEditorRedo />
            </RichTextEditorToolbar>
            <RichTextEditorContent aria-labelledby="rte-form-label" />
            {/* The hidden input named "notes" submits the HTML. It exists once the editor is ready. */}
            <RichTextEditorInput name="notes" />
          </RichTextEditorRoot>
        </Field>
        <div className="flex gap-2">
          <Button type="submit" disabled={!ready}>
            Submit
          </Button>
          <Button type="reset" variant="outline" disabled={!ready}>
            Reset
          </Button>
        </div>
        {submitted !== null && (
          <p role="status" className="text-sm break-all text-muted-foreground">
            Submitted notes = {submitted === '' ? '(empty)' : submitted}
          </p>
        )}
      </FieldGroup>
    </form>
  );
}
