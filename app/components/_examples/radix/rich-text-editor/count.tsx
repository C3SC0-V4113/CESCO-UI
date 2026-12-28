'use client';

import { Field, FieldLabel } from '@/components/ui/field';
import {
  RichTextEditorBold,
  RichTextEditorCharacterCount,
  RichTextEditorContent,
  RichTextEditorItalic,
  RichTextEditorRoot,
  RichTextEditorToolbar,
  RichTextEditorUndo,
} from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

export default function RichTextEditorCountExample() {
  return (
    <Field className="max-w-xl">
      <FieldLabel id="rte-count-label">Bio</FieldLabel>
      <RichTextEditorRoot>
        <RichTextEditorToolbar>
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorUndo />
        </RichTextEditorToolbar>
        <RichTextEditorContent
          id="rte-count"
          aria-labelledby="rte-count-label"
          placeholder="Type here and watch the count, up to 160 characters"
        />
        <RichTextEditorCharacterCount limit={160} />
      </RichTextEditorRoot>
    </Field>
  );
}
