import { lazy, type ComponentType } from 'react';

import { ComponentDocPage } from '@/app/components/_components/component-doc-page';
import {
  ApiReference,
  ComponentPreview,
  ExamplesSection,
  FormSection,
  InstallationSection,
  UsageSection,
} from '@/app/components/_components/docs-sections';

import { fileDropzoneApi, fileDropzonePartsApi } from './api';
import { readExampleSource } from './code';
import { defineExamples } from './types';

import type { PageSectionLink } from '@/app/components/_components/on-this-page';
import type { ComponentBase } from '@/app/components/_components/types';

const previews = {
  default: {
    base: lazy(() => import('../_examples/base/file-dropzone/default')),
    radix: lazy(() => import('../_examples/radix/file-dropzone/default')),
    aria: lazy(() => import('../_examples/aria/file-dropzone/default')),
  },
  limits: {
    base: lazy(() => import('../_examples/base/file-dropzone/limits')),
    radix: lazy(() => import('../_examples/radix/file-dropzone/limits')),
    aria: lazy(() => import('../_examples/aria/file-dropzone/limits')),
  },
  upload: {
    base: lazy(() => import('../_examples/base/file-dropzone/upload')),
    radix: lazy(() => import('../_examples/radix/file-dropzone/upload')),
    aria: lazy(() => import('../_examples/aria/file-dropzone/upload')),
  },
  form: {
    base: lazy(() => import('../_examples/base/file-dropzone/form')),
    radix: lazy(() => import('../_examples/radix/file-dropzone/form')),
    aria: lazy(() => import('../_examples/aria/file-dropzone/form')),
  },
  spanish: {
    base: lazy(() => import('../_examples/base/file-dropzone/spanish')),
    radix: lazy(() => import('../_examples/radix/file-dropzone/spanish')),
    aria: lazy(() => import('../_examples/aria/file-dropzone/spanish')),
  },
};

export function FileDropzoneDocsPage({ base }: { base: ComponentBase }) {
  const renderPreview = (variants: Record<ComponentBase, ComponentType>) => {
    const Preview = variants[base];
    return <Preview />;
  };
  const examples = defineExamples({
    default: {
      title: 'Default',
      description:
        'Each capability is a part. The area enables dropping, the trigger enables Browse, and the hint, errors, list and status are opt-in. The value is a File array.',
      source: readExampleSource(base, 'file-dropzone', 'default.tsx'),
      preview: renderPreview(previews.default),
    },
    limits: {
      title: 'Types, size and count',
      description:
        'Set accept, maxSize (in bytes) and maxFiles. Rejected files never enter the value; the errors part and the status say why and what to do next.',
      source: readExampleSource(base, 'file-dropzone', 'limits.tsx'),
      preview: renderPreview(previews.limits),
    },
    upload: {
      title: 'Upload progress',
      description:
        'Uploads belong to your app. Key your own state by entry id from useFileDropzone, and show it with the item state, a description and the display-only progress part. This example fakes the progress with a timer.',
      source: readExampleSource(base, 'file-dropzone', 'upload.tsx'),
      preview: renderPreview(previews.upload),
    },
    form: {
      title: 'Native form',
      description:
        'Add the input part with a name and a plain form posts the files as multipart data. Reset restores the default files.',
      source: readExampleSource(base, 'file-dropzone', 'form.tsx'),
      preview: renderPreview(previews.form),
    },
    spanish: {
      title: 'Spanish labels',
      description:
        'Every generated string is a label. Override only the ones you need, including the size formatter and the rejection reasons.',
      source: readExampleSource(base, 'file-dropzone', 'spanish.tsx'),
      preview: renderPreview(previews.spanish),
    },
  });
  const sections: PageSectionLink[] = [
    { id: 'preview', title: 'Preview' },
    { id: 'installation', title: 'Installation' },
    { id: 'usage', title: 'Usage' },
    { id: 'behavior', title: 'Behavior' },
    { id: 'accessibility', title: 'Accessibility' },
    { id: 'examples', title: 'Examples' },
    ...examples.slice(1).map(({ id, title }) => ({ id: `example-${id}`, title })),
    { id: 'form', title: 'Form' },
    { id: 'api-reference', title: 'API reference' },
  ];

  return (
    <ComponentDocPage
      name="file-dropzone"
      title="File Dropzone"
      description="Choose files by dragging them in or with a Browse button, with validation, a file list and upload state your app controls."
      base={base}
      sections={sections}
    >
      <ComponentPreview example={examples[0]} />
      <InstallationSection name="file-dropzone" />
      <UsageSection
        usage={`import {\n  FileDropzone,\n  FileDropzoneArea,\n  FileDropzoneErrors,\n  FileDropzoneHint,\n  FileDropzoneList,\n  FileDropzonePrompt,\n  FileDropzoneStatus,\n  FileDropzoneTrigger,\n} from '@/components/file-dropzone';\n\n<FileDropzone multiple value={files} onValueChange={setFiles}>\n  <FileDropzoneArea>\n    <FileDropzonePrompt />\n    <FileDropzoneTrigger />\n    <FileDropzoneHint />\n  </FileDropzoneArea>\n  <FileDropzoneErrors />\n  <FileDropzoneList />\n  <FileDropzoneStatus />\n</FileDropzone>`}
      />
      <section id="behavior" aria-labelledby="behavior-heading" className="min-w-0 space-y-4">
        <h2 id="behavior-heading" className="text-xl font-semibold tracking-tight">
          Behavior
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            The value is a <code>File[]</code>, controlled or not. A part enables each capability:
            the area drops, the trigger browses, and the input bridges to a native form. Nothing
            else is on by default, and there is no paste support.
          </li>
          <li>
            Files are checked in this order: type, then size, then capacity. An invalid file never
            takes a slot from a valid one. With <code>multiple</code>, valid files are appended in
            order up to <code>maxFiles</code>. Without it, the first valid file replaces the current
            one, and if none is valid the current one stays.
          </li>
          <li>
            The same file can be added twice. Each occurrence has its own entry id, which stays the
            same while the value changes, so key upload state and list items by id, not by name or
            index.
          </li>
          <li>
            Dropped folders are ignored when the browser can tell they are folders, without a
            message. The check uses <code>webkitGetAsEntry</code>, so it is best effort.
          </li>
          <li>
            Only file drags light up the area. Text and links dragged over it do nothing, and a file
            dropped just outside the area still navigates the page, as the browser normally does.
            The area never makes the whole page a drop target.
          </li>
          <li>
            Uploads, progress, cancellation and upload errors belong to your app. The list shows
            what you pass: a row state, a description and a progress number.
          </li>
          <li>
            The drag state, the list and the progress do not animate. Under reduced motion the
            progress transition and the shimmer of an uploading name are also turned off.
          </li>
          <li>
            Browse needs a user gesture, so the component never opens the chooser by itself, and
            there is no <code>open()</code>. Camera capture and folder selection are not offered.
          </li>
        </ul>
      </section>
      <section
        id="accessibility"
        aria-labelledby="accessibility-heading"
        className="min-w-0 space-y-4"
      >
        <h2 id="accessibility-heading" className="text-xl font-semibold tracking-tight">
          Accessibility
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>
            Dragging is never the only way. The Browse button is a normal button, so a click, tap,
            <kbd>Enter</kbd> or <kbd>Space</kbd> picks files. Always render a trigger with the area.
          </li>
          <li>
            The area is a named group, not a button, and it is not a tab stop. React Aria&apos;s
            drop zone adds one visually hidden button before Browse. It is labelled with the area
            name and does not open a chooser, so name the area well.
          </li>
          <li>
            The limits are visible text, linked to Browse with <code>aria-describedby</code>.
            Rejections stay on screen until the next change, say what to do, and are linked too.
          </li>
          <li>
            One polite message is announced per batch, such as &quot;2 files added. big.zip was not
            added: the file is larger than 2 MB, so choose a smaller one.&quot; Dragging over the
            area announces nothing. Always add the status part, or provide an equivalent live
            region.
          </li>
          <li>
            After a removal, focus moves to the next Remove button, then the previous one, then
            Browse, so it never falls back to the page.
          </li>
          <li>
            The input part is hidden from keyboards and screen readers and never takes the native{' '}
            <code>required</code> attribute. Validate with your form library, show the error text,
            and focus the Browse button on an invalid submit.
          </li>
          <li>
            The active state is a solid border with different text, not color alone, and forced
            colors keep a visible outline.
          </li>
        </ul>
      </section>
      <ExamplesSection examples={examples.slice(1)} />
      <FormSection title="File Dropzone">
        <p className="text-sm text-muted-foreground">
          Bind <code>value</code> and <code>onValueChange</code> to the field and keep a{' '}
          <code>File[]</code> in your schema. Give <code>FileDropzoneTrigger</code> the field ref
          and blur handler so focus on error and touched state land on the visible Browse button,
          and pass <code>aria-invalid</code> and <code>aria-describedby</code> to it. To post
          natively, add <code>FileDropzoneInput</code> with a <code>name</code>. A form reset
          restores <code>defaultValue</code> and calls <code>onValueChange</code>, unless the reset
          is cancelled. Drag and drop are covered by an equivalent click path, so tests can use the
          file chooser.
        </p>
      </FormSection>
      <ApiReference props={[...fileDropzoneApi, ...fileDropzonePartsApi]} />
    </ComponentDocPage>
  );
}
