'use client';

import { useId } from 'react';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  RichTextEditorBold,
  RichTextEditorCode,
  RichTextEditorContent,
  RichTextEditorItalic,
  RichTextEditorRedo,
  RichTextEditorRoot,
  RichTextEditorSeparator,
  RichTextEditorStrike,
  RichTextEditorToolbar,
  RichTextEditorUnderline,
  RichTextEditorUndo,
} from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

export default function RichTextEditorDefaultExample() {
  const editorId = useId();
  const labelId = `${editorId}-label`;
  const descriptionId = `${editorId}-help`;

  return (
    <Field className="max-w-xl">
      <FieldLabel id={labelId}>Notes</FieldLabel>
      <RichTextEditorRoot>
        <RichTextEditorToolbar>
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorUnderline />
          <RichTextEditorStrike />
          <RichTextEditorCode />
          <RichTextEditorSeparator />
          <RichTextEditorUndo />
          <RichTextEditorRedo />
        </RichTextEditorToolbar>
        <RichTextEditorContent
          id={editorId}
          aria-labelledby={labelId}
          aria-describedby={descriptionId}
          placeholder="Write something"
        />
      </RichTextEditorRoot>
      <FieldDescription id={descriptionId}>
        Tab leaves the editor. Escape returns from the toolbar to the text.
      </FieldDescription>
    </Field>
  );
}
