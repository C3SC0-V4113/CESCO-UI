'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  RichTextEditorBold,
  RichTextEditorBubbleMenu,
  RichTextEditorContent,
  RichTextEditorItalic,
  RichTextEditorLink,
  RichTextEditorRoot,
  RichTextEditorToolbar,
  RichTextEditorUnderline,
} from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

export default function RichTextEditorBubbleExample() {
  return (
    <Field className="max-w-xl">
      <FieldLabel id="rte-bubble-label">Comment</FieldLabel>
      <RichTextEditorRoot>
        {/* The bubble menu only repeats actions: the toolbar stays the way in for the keyboard. */}
        <RichTextEditorToolbar>
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorUnderline />
          <RichTextEditorLink />
        </RichTextEditorToolbar>
        <RichTextEditorContent
          id="rte-bubble"
          aria-labelledby="rte-bubble-label"
          aria-describedby="rte-bubble-help"
          placeholder="Type a sentence, then select part of it to format it in place"
        />
        <RichTextEditorBubbleMenu>
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorLink />
        </RichTextEditorBubbleMenu>
      </RichTextEditorRoot>
      <FieldDescription id="rte-bubble-help">
        With text selected, press Alt+F10 to move into the floating menu and Escape to return.
      </FieldDescription>
    </Field>
  );
}
