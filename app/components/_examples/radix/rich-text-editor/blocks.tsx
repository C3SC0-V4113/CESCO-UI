'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  RichTextEditorBlockquote,
  RichTextEditorBold,
  RichTextEditorBulletList,
  RichTextEditorContent,
  RichTextEditorHeading,
  RichTextEditorItalic,
  RichTextEditorLink,
  RichTextEditorOrderedList,
  RichTextEditorRoot,
  RichTextEditorSeparator,
  RichTextEditorToolbar,
} from '@/registry/bases/radix/rich-text-editor/rich-text-editor';

export default function RichTextEditorBlocksExample() {
  return (
    <Field className="max-w-xl">
      <FieldLabel id="rte-blocks-label">Article</FieldLabel>
      <RichTextEditorRoot
        features={['bold', 'italic', 'heading', 'bulletList', 'orderedList', 'blockquote', 'link']}
        defaultValue="<h2>Release notes</h2><p>Select text and press the link button, or Mod+K.</p><ul><li>First change</li><li>Second change</li></ul>"
      >
        <RichTextEditorToolbar>
          <RichTextEditorHeading level={1} />
          <RichTextEditorHeading level={2} />
          <RichTextEditorHeading level={3} />
          <RichTextEditorSeparator />
          <RichTextEditorBold />
          <RichTextEditorItalic />
          <RichTextEditorSeparator />
          <RichTextEditorBulletList />
          <RichTextEditorOrderedList />
          <RichTextEditorBlockquote />
          <RichTextEditorSeparator />
          <RichTextEditorLink />
        </RichTextEditorToolbar>
        <RichTextEditorContent
          id="rte-blocks"
          aria-labelledby="rte-blocks-label"
          aria-describedby="rte-blocks-help"
        />
      </RichTextEditorRoot>
      <FieldDescription id="rte-blocks-help">
        Links accept http, https and mailto addresses. Lists do not nest, so Tab leaves the editor.
      </FieldDescription>
    </Field>
  );
}
