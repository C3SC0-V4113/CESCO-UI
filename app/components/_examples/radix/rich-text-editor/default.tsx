'use client';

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
  return (
    <Field className="max-w-xl">
      <FieldLabel id="rte-notes-label">Notes</FieldLabel>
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
          id="rte-notes"
          aria-labelledby="rte-notes-label"
          aria-describedby="rte-notes-help"
          placeholder="Write something"
        />
      </RichTextEditorRoot>
      <FieldDescription id="rte-notes-help">
        Tab leaves the editor. Escape returns from the toolbar to the text.
      </FieldDescription>
    </Field>
  );
}
