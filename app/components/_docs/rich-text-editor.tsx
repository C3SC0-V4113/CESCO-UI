import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  FormSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { richTextEditorApi, richTextEditorPartsApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';
import { RichTextEditorPreview } from '../_examples/rich-text-editor-preview';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const CACHE_COMPONENTS_SNIPPET = `import { connection } from 'next/server';
import { Suspense } from 'react';

async function Notes() {
  await connection();
  return <NotesField />; // the Client Component that renders RichTextEditorRoot
}

export default function Page() {
  return (
    <Suspense>
      <Notes />
    </Suspense>
  );
}`;

const LOAD_SNIPPET = `// Loading saved output: pass back the HTML string you stored earlier.
// It goes through the same schema filter as pasted HTML.
<RichTextEditorRoot defaultValue={savedHtml}>`;

const SANITIZE_SNIPPET = `import sanitizeHtml from 'sanitize-html';

// Run it on the server, before you store or render the HTML.
// Keep the list in step with the features you enable: p is always on.
export function cleanNotes(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'strong', 'em', 'u', 's', 'code', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'a'],
    allowedAttributes: { a: ['href', 'rel'], ol: ['start', 'type'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
  });
}`;

function BubbleCountSection() {
  return (
    <section id="bubble-count" aria-labelledby="bubble-count-heading" className="min-w-0 space-y-4">
      <h2 id="bubble-count-heading" className="text-xl font-semibold tracking-tight">
        Bubble menu and count
      </h2>
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li>
          <code>RichTextEditorBubbleMenu</code> shows a toolbar over a non-empty text selection. Its
          children are the same parts as the toolbar&apos;s. It never takes focus by itself, so
          typing and selecting are not interrupted, and it hides when the selection collapses, when
          focus leaves the widget or when the editor is locked. It is not in the server HTML and its
          parts mount while it is shown.
        </li>
        <li>
          Keyboard: with text selected, <kbd>Alt</kbd>+<kbd>F10</kbd> moves focus to its first
          button (the text carries <code>aria-keyshortcuts</code> and a description of the key,{' '}
          <code>labels.bubbleMenuHint</code>, while a menu is mounted; once the menu is shown, a
          menu with no enabled button leaves the key to the browser), the arrows move between
          buttons, <kbd>Esc</kbd> returns to the text with the selection kept and <kbd>Tab</kbd>{' '}
          leaves the widget. The menu is a convenience for the pointer and never the only path: keep
          the same actions in the main toolbar, which is always one <kbd>Tab</kbd> away.
        </li>
        <li>
          The menu is placed by Tiptap&apos;s bubble menu plugin, which writes <code>left</code> and{' '}
          <code>top</code> through the CSSOM after hydration. No <code>style</code> attribute is
          rendered, so a strict <code>style-src</code> is fine. It enters with a short fade and
          scale and has no motion when the user asks for reduced motion. A parent with{' '}
          <code>overflow: hidden</code> clips it.
        </li>
        <li>
          A link in the menu opens its popover from the menu, which stays while the popover is open.{' '}
          <kbd>Mod</kbd>+<kbd>K</kbd> opens the main toolbar&apos;s link first.
        </li>
        <li>
          <code>RichTextEditorCharacterCount</code> shows the count as plain text and enforces{' '}
          <code>limit</code> through Tiptap&apos;s character count extension. Characters are UTF-16
          code units, like <code>maxlength</code>, and line breaks are not counted. Pasted text over
          the limit is cut in characters mode, never inside a character such as an emoji (also when
          its parts carry different marks), and refused whole in words mode. Text from an IME
          composition is never cut or refused: it can take the document over the limit, the count
          shows it, and from then on the text can only be shortened. Keyboards that compose every
          word, such as most phone keyboards, can take ordinary typing over the limit the same way.
          A value you set is never cut: it can only be shortened, and a controlled value or a form
          reset is applied as it is, with the history started over. If the limit is lowered later,
          an undo or redo that would bring the document over it is not offered (the button is
          disabled and the shortcut does nothing). Use one count per editor.
        </li>
        <li>
          A separate <code>role=&quot;status&quot;</code> region announces once at 90% of the limit
          and once at the limit, after a short pause, and is emptied below 90%. It never announces
          per keystroke or at start. Every string, including the three count texts, comes from{' '}
          <code>labels</code>. The server renders an empty slot of the same height and the count
          appears when the editor is ready.
        </li>
      </ul>
    </section>
  );
}

export function RichTextEditorDocsPage({ base }: { base: ComponentBase }) {
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'A labelled field with a toolbar of three or more controls. Name the text with aria-labelledby. Every feature works without a list; the toolbar shows the buttons you render.',
      source: readExampleSource(base, 'rich-text-editor', 'default.tsx'),
      preview: <RichTextEditorPreview base={base} example="default" />,
    },
    blocks: {
      title: 'Blocks and link',
      description:
        'Lists, a quote, three heading levels and a link. Each is a feature and a toolbar button. The link opens a popover; Enter applies, Escape returns to the text.',
      source: readExampleSource(base, 'rich-text-editor', 'blocks.tsx'),
      preview: <RichTextEditorPreview base={base} example="blocks" />,
    },
    bubble: {
      title: 'Bubble menu',
      description:
        'A floating toolbar over a text selection that repeats actions of the main toolbar. Alt+F10 moves focus into it and Escape returns to the text.',
      source: readExampleSource(base, 'rich-text-editor', 'bubble.tsx'),
      preview: <RichTextEditorPreview base={base} example="bubble" />,
    },
    count: {
      title: 'Character count',
      description:
        'A count with a limit that is enforced when typing and pasting. A status region announces once at 90% and once at the limit.',
      source: readExampleSource(base, 'rich-text-editor', 'count.tsx'),
      preview: <RichTextEditorPreview base={base} example="count" />,
    },
    form: {
      title: 'Native form',
      description:
        'Add RichTextEditorInput with a name to submit the HTML, and read the readiness to keep Submit disabled until the editor exists. The field starts empty, so Reset clears it and the undo history. With a defaultValue, Reset restores it.',
      source: readExampleSource(base, 'rich-text-editor', 'form.tsx'),
      preview: <RichTextEditorPreview base={base} example="form" />,
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'behavior', title: 'Behavior' },
    { id: 'cache-components', title: 'Cache Components' },
    { id: 'html-output', title: 'HTML output' },
    { id: 'blocks-link', title: 'Blocks and link' },
    { id: 'bubble-count', title: 'Bubble menu and count' },
    { id: 'keyboard', title: 'Keyboard' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'form', title: 'Form' },
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="rich-text-editor"
      title="Rich Text Editor"
      description="A rich text field built on Tiptap, with a toolbar you compose from parts, an HTML value that works in a native form or a form library, and no sanitizer on the client."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="rich-text-editor" />
      <UsageSection
        usage={`import { Field, FieldLabel } from '@/components/ui/field';\nimport {\n  RichTextEditorBold,\n  RichTextEditorContent,\n  RichTextEditorItalic,\n  RichTextEditorRoot,\n  RichTextEditorToolbar,\n  RichTextEditorUndo,\n} from '@/components/rich-text-editor';\n\n<Field>\n  <FieldLabel id="notes-label">Notes</FieldLabel>\n  <RichTextEditorRoot\n    features={['bold', 'italic', 'history']}\n    value={value}\n    onValueChange={setValue}\n  >\n    <RichTextEditorToolbar>\n      <RichTextEditorBold />\n      <RichTextEditorItalic />\n      <RichTextEditorUndo />\n    </RichTextEditorToolbar>\n    <RichTextEditorContent aria-labelledby="notes-label" />\n  </RichTextEditorRoot>\n</Field>`}
      />
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            The value is an HTML string, so sanitize it on the server before you render it (see{' '}
            <a href="#html-output" className="underline underline-offset-4">
              HTML output
            </a>
            ). It is <code>&quot;&quot;</code> when the document has no visible content, so{' '}
            <code>min(1)</code> in a schema works. The <code>required</code> prop is only the
            accessibility attribute, so enforce it in the schema. The document is read, not the
            markup, so several empty paragraphs are empty and meaningful spaces are never trimmed.
          </li>
          <li>
            Every feature is on by default, like a starter kit: a part only decides which button the
            user sees and in what order, and the document can hold, paste and shortcut every format.
            Pass <code>features</code> to restrict it, for example{' '}
            <code>{"['bold', 'italic']"}</code> for a comments field, and anything else is dropped
            from loaded and pasted HTML. The list is the one exception to parts deciding capability:
            Tiptap builds its schema and shortcuts when the editor is created. A part whose feature
            is not in a passed list renders nothing and warns in development.
          </li>
          <li>
            The editor is created in the browser after hydration. The server and the first client
            render show a labelled shell of the same height, so the layout does not move and no HTML
            is rendered before the editor exists.
          </li>
          <li>
            A controlled <code>value</code> that already matches the document is ignored, so typing
            never moves the caret. A new, different value replaces the document without calling{' '}
            <code>onValueChange</code> and starts a new undo history. The editor does not roll back
            an edit that the owner ignores: keep <code>value</code> in step with{' '}
            <code>onValueChange</code>. The hidden input and <code>useRichTextEditor().value</code>{' '}
            report the document. An IME composition is never interrupted: the value is reconciled
            when it ends.
          </li>
          <li>
            The toolbar keeps focus when you activate a button and acts on the selection the text
            kept. Escape in the toolbar moves focus to the text. Buttons name the action; the state
            is <code>aria-pressed</code> and a border, not the name.
          </li>
          <li>
            Disabled removes editing, focus and submission. Read-only keeps the text focusable,
            selectable and submittable, and blocks every action that would change it.
          </li>
          <li>
            Shortcut hints appear after hydration, with <kbd>Ctrl</kbd> or <kbd>⌘</kbd> for the
            platform, and <code>aria-keyshortcuts</code> uses <code>Control</code> or{' '}
            <code>Meta</code>. The tooltip is a supplement: every button has its own name.
          </li>
          <li>
            Tooltips open after a short delay and the toolbar has no other motion. Typing never
            animates.
          </li>
        </ul>
      </section>
      <section
        id="cache-components"
        aria-labelledby="cache-components-heading"
        className="min-w-0 space-y-3"
      >
        <h2 id="cache-components-heading" className="text-xl font-semibold tracking-tight">
          Cache Components
        </h2>
        <p className="text-sm text-muted-foreground">
          Tiptap calls <code>Math.random()</code> when it creates the editor. With Cache Components,
          render the editor inside <code>Suspense</code> below a dynamic boundary, or the prerender
          fails with &quot;blocking-prerender-random-client&quot;.
        </p>
        <pre className="overflow-x-auto rounded-lg border bg-card p-4 text-xs">
          <code>{CACHE_COMPONENTS_SNIPPET}</code>
        </pre>
      </section>
      <section id="html-output" aria-labelledby="html-output-heading" className="min-w-0 space-y-4">
        <h2 id="html-output-heading" className="text-xl font-semibold tracking-tight">
          HTML output
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            The value is schema-normalized, untrusted HTML. Tiptap keeps only the structures the
            enabled features define and drops the rest, but that is a filter on load, not a security
            boundary. The editor ships no client sanitizer, and a hidden input or a callback does
            not make the HTML safe.
          </li>
          <li>
            Treat HTML from the network, the clipboard, storage and the submitted body as untrusted.
            Render it as text, or through the editor. This item ships no component that renders raw
            HTML.
          </li>
          <li>
            If you render the HTML, sanitize it on the server, at the point where you store or serve
            it, with an allowlist that matches your features and only the attributes listed here.
            For <code>bold</code>, <code>italic</code>, <code>underline</code>, <code>strike</code>{' '}
            and <code>code</code> the editor writes <code>p</code>, <code>strong</code>,{' '}
            <code>em</code>, <code>u</code>, <code>s</code> and <code>code</code>; blocks add{' '}
            <code>h1</code> to <code>h3</code>, <code>ul</code>, <code>ol</code>, <code>li</code>{' '}
            and <code>blockquote</code>, and links add <code>a</code> with <code>href</code> and{' '}
            <code>rel</code>. Allow only http, https and mailto schemes. Check that your server
            runtime supports the parser you pick.
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">
          To load previously saved output, pass the stored string back as <code>defaultValue</code>{' '}
          or <code>value</code>.
        </p>
        <pre className="overflow-x-auto rounded-lg border bg-card p-4 text-xs">
          <code>{LOAD_SNIPPET}</code>
        </pre>
        <pre className="overflow-x-auto rounded-lg border bg-card p-4 text-xs">
          <code>{SANITIZE_SNIPPET}</code>
        </pre>
      </section>
      <section id="blocks-link" aria-labelledby="blocks-link-heading" className="min-w-0 space-y-4">
        <h2 id="blocks-link-heading" className="text-xl font-semibold tracking-tight">
          Blocks and link
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            <code>bulletList</code>, <code>orderedList</code>, <code>blockquote</code> and{' '}
            <code>heading</code> (levels 1 to 3) are features like the marks. Each part is a toggle
            with <code>aria-pressed</code>; one <code>RichTextEditorHeading</code> per level, so
            each level is a button on the toolbar&apos;s single arrow-key path rather than a menu
            inside it.
          </li>
          <li>
            Lists hold one paragraph per item and do not nest, so <kbd>Tab</kbd> always leaves the
            editor and never indents. <kbd>Enter</kbd> on an empty item leaves the list.
          </li>
          <li>
            The link UI needs <code>RichTextEditorLink</code>; the schema and pasted or loaded HTML
            links work without it. Its popover has a labelled address field, Apply and, inside a
            link, Remove. A plain domain gets <code>https://</code>; only <code>http</code>,{' '}
            <code>https</code> and <code>mailto</code> addresses are accepted.{' '}
            <code>javascript:</code>, <code>data:</code> and every other scheme are refused with an
            error in the field, and stripped from pasted or loaded HTML (the text stays). Links
            never open when clicked in the editor while it is editable: a read-only editor keeps
            them navigable, and a disabled one shows them as plain text. Plain-text URLs are not
            autolinked, typed or pasted, and a pasted link keeps only its address. An address with a
            port and no protocol, such as <code>example.com:8080</code>, reads as a protocol and is
            refused: type <code>https://example.com:8080</code>.
          </li>
          <li>
            Escape in the popover and Apply return focus to the text. The button has no{' '}
            <code>aria-pressed</code>, because pressing it opens a popover rather than toggling; the
            link under the cursor is shown with a border, and Remove appears in the popover. Links
            are written with <code>rel=&quot;noopener noreferrer nofollow&quot;</code> and no{' '}
            <code>target</code>.
          </li>
        </ul>
      </section>
      <BubbleCountSection />
      <section id="keyboard" aria-labelledby="keyboard-heading" className="min-w-0 space-y-4">
        <h2 id="keyboard-heading" className="text-xl font-semibold tracking-tight">
          Keyboard
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            In the text: <kbd>Mod</kbd>+<kbd>B</kbd> bold, <kbd>Mod</kbd>+<kbd>I</kbd> italic,{' '}
            <kbd>Mod</kbd>+<kbd>U</kbd> underline, <kbd>Mod</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd>{' '}
            strikethrough, <kbd>Mod</kbd>+<kbd>E</kbd> code, <kbd>Mod</kbd>+<kbd>Z</kbd> undo and{' '}
            <kbd>Mod</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> redo, <kbd>Mod</kbd>+<kbd>Shift</kbd>+
            <kbd>8</kbd> bulleted list, <kbd>Mod</kbd>+<kbd>Shift</kbd>+<kbd>7</kbd> numbered list,{' '}
            <kbd>Mod</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> quote, <kbd>Mod</kbd>+<kbd>Alt</kbd>+
            <kbd>1</kbd> to <kbd>3</kbd> headings and <kbd>Mod</kbd>+<kbd>K</kbd> link. Each needs
            its feature (on by default), <kbd>Mod</kbd>+<kbd>K</kbd> also needs{' '}
            <code>RichTextEditorLink</code> in the toolbar, and it is left to the browser while the
            editor is read-only or disabled. The markdown input rules are on: <code># </code>,{' '}
            <code>## </code> and <code>### </code> start a heading, <code>- </code> or{' '}
            <code>* </code> a bulleted list, <code>1. </code> a numbered list and <code>&gt; </code>{' '}
            a quote. Where AltGr counts as Ctrl+Alt (Polish, German keyboards), <kbd>Mod</kbd>+
            <kbd>Alt</kbd>+<kbd>1</kbd> to <kbd>3</kbd> can collide with typing characters, so use
            the toolbar buttons there. <kbd>Tab</kbd> leaves the editor.
          </li>
          <li>
            In the toolbar: <kbd>Tab</kbd> enters and leaves it, the left and right arrows move
            between buttons, <kbd>Enter</kbd> or <kbd>Space</kbd> activates one without moving
            focus, and <kbd>Esc</kbd> returns to the text. <kbd>Home</kbd> and <kbd>End</kbd> are
            not promised, because React Aria does not handle them.
          </li>
          <li>
            In the bubble menu: <kbd>Alt</kbd>+<kbd>F10</kbd> from the text with a selection moves
            focus into it; the same keys as the toolbar apply, and <kbd>Esc</kbd> returns to the
            text.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="Rich Text Editor">
        <p className="text-sm text-muted-foreground">
          Bind <code>value</code> and <code>onValueChange</code> to the form library, call its
          touched handler from <code>onBlur</code>, and pass the <code>ref</code> of{' '}
          <code>RichTextEditorContent</code> to focus the text on an invalid submit. The ref is the
          real editable element, so do not cast a form control&apos;s ref to a div. Validate the
          HTML in your schema with <code>&quot;&quot;</code> as empty, because{' '}
          <code>RichTextEditorInput</code> has no native validation: add <code>noValidate</code> to
          the form. Full React Hook Form, TanStack Form and Formisch examples are next.
        </p>
      </FormSection>
      <ApiReference props={[...richTextEditorApi, ...richTextEditorPartsApi]} />
    </ComponentDocPage>
  );
}
