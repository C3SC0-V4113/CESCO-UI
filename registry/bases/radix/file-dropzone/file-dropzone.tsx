'use client';

import { Fragment, useCallback, useRef, type ComponentProps, type ReactNode } from 'react';

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from '@/registry/bases/radix/ui/attachment';
import { Button } from '@/registry/bases/radix/ui/button';
import { Progress } from '@/registry/bases/radix/ui/progress';
import {
  FileDropzoneItemFrame,
  type FileDropzoneItemProps,
  useFileDropzoneInternal,
  useFileDropzoneItem,
  type FileEntry,
} from '@/registry/shared/components/file-dropzone';
import { mergeDescribedBy } from '@/registry/shared/lib/file-dropzone-utils';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

export {
  FileDropzone,
  FileDropzoneArea,
  FileDropzoneErrors,
  FileDropzoneHint,
  FileDropzoneInput,
  FileDropzonePrompt,
  FileDropzoneStatus,
  useFileDropzone,
} from '@/registry/shared/components/file-dropzone';
export type {
  FileDropzoneLabelOverrides,
  FileDropzoneLabels,
  FileDropzoneProps,
  FileDropzoneState,
  FileEntry,
  FileRejection,
  FileRejectionReason,
} from '@/registry/shared/components/file-dropzone';

/** The Browse button. It opens the file chooser and works without the drop area. */
function FileDropzoneTrigger({
  children,
  onClick,
  disabled: isDisabledProp,
  ref,
  'aria-describedby': describedBy,
  ...props
}: ComponentProps<typeof Button>) {
  const {
    disabled,
    accept,
    multiple,
    labels,
    hintId,
    hasHint,
    hasErrors,
    errorsId,
    rejections,
    add,
    setTrigger,
  } = useFileDropzoneInternal();
  const chooser = useRef<HTMLInputElement>(null);
  const isDisabled = disabled || isDisabledProp;
  const setRef = useCallback(
    (element: HTMLButtonElement | null) => {
      setTrigger(element);
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref, setTrigger]
  );
  return (
    <>
      <Button
        type="button"
        variant="outline"
        data-slot="file-dropzone-trigger"
        disabled={isDisabled}
        aria-describedby={mergeDescribedBy(
          describedBy,
          hasHint && hintId,
          hasErrors && rejections.length > 0 && errorsId
        )}
        ref={setRef}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !chooser.current) return;
          // Clearing first lets the same file be chosen twice in a row.
          chooser.current.value = '';
          chooser.current.click();
        }}
        {...props}
      >
        {children ?? labels.browse}
      </Button>
      <input
        ref={chooser}
        type="file"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        data-slot="file-dropzone-chooser"
        accept={accept}
        multiple={multiple}
        disabled={isDisabled}
        onChange={(event) => {
          const chosen = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          add(chosen);
        }}
      />
    </>
  );
}

const itemPrimitives = {
  Attachment,
  AttachmentMedia,
  AttachmentContent,
  AttachmentTitle,
  AttachmentDescription,
};

function FileDropzoneItem(props: FileDropzoneItemProps) {
  return <FileDropzoneItemFrame primitives={itemPrimitives} {...props} />;
}

/** Removes the file of its row, then moves focus to the next Remove, the previous one or Browse. */
function FileDropzoneRemove({
  children,
  onClick,
  disabled: isDisabledProp,
  'aria-label': ariaLabel,
  ref,
  ...props
}: ComponentProps<typeof AttachmentAction>) {
  const entry = useFileDropzoneItem();
  const { disabled, labels, registerRemove, removeWithFocus } = useFileDropzoneInternal();
  const setRemoveRef = useCallback(
    (element: HTMLButtonElement | null) => {
      registerRemove(entry.id, element);
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [registerRemove, entry.id, ref]
  );
  return (
    <AttachmentActions>
      <AttachmentAction
        type="button"
        data-slot="file-dropzone-remove"
        aria-label={ariaLabel ?? labels.remove(entry.file.name)}
        disabled={disabled || isDisabledProp}
        ref={setRemoveRef}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) removeWithFocus(entry.id);
        }}
        {...props}
      >
        {children ?? (
          <IconPlaceholder
            lucide="XIcon"
            tabler="IconX"
            hugeicons="Cancel01Icon"
            phosphor="XIcon"
            remixicon="RiCloseLine"
            aria-hidden="true"
          />
        )}
      </AttachmentAction>
    </AttachmentActions>
  );
}

interface FileDropzoneProgressProps extends Omit<ComponentProps<typeof Progress>, 'value'> {
  /** A finite percentage from 0 to 100, owned by the app. Other values render nothing. */
  value: number;
}

/** Display-only upload progress for the row. The app decides what the number means. */
function FileDropzoneProgress({
  value,
  'aria-label': ariaLabel,
  ...props
}: FileDropzoneProgressProps) {
  const entry = useFileDropzoneItem();
  const { labels } = useFileDropzoneInternal();
  if (!Number.isFinite(value)) return null;
  const percent = Math.min(100, Math.max(0, value));
  return (
    <Progress
      data-slot="file-dropzone-progress"
      value={percent}
      // The shadcn Radix Progress draws the bar from value but does not hand it to the root,
      // which would leave the progressbar without a value for assistive technology.
      aria-valuenow={percent}
      aria-label={ariaLabel ?? labels.progress(entry.file.name)}
      className="basis-full"
      {...props}
    />
  );
}

interface FileDropzoneListProps extends Omit<ComponentProps<typeof AttachmentGroup>, 'children'> {
  /** Renders one row per entry. Defaults to a row with a Remove button. */
  children?: (entry: FileEntry) => ReactNode;
}

/** The selected files as a list of attachments. Renders nothing while there are none. */
function FileDropzoneList({ children, 'aria-label': ariaLabel, ...props }: FileDropzoneListProps) {
  const { entries, labels } = useFileDropzoneInternal();
  if (entries.length === 0) return null;
  return (
    <AttachmentGroup
      role="list"
      data-slot="file-dropzone-list"
      aria-label={ariaLabel ?? labels.list}
      {...props}
    >
      {entries.map((entry) => (
        <Fragment key={entry.id}>
          {children ? (
            children(entry)
          ) : (
            <FileDropzoneItem entry={entry}>
              <FileDropzoneRemove />
            </FileDropzoneItem>
          )}
        </Fragment>
      ))}
    </AttachmentGroup>
  );
}

export {
  FileDropzoneItem,
  FileDropzoneList,
  FileDropzoneProgress,
  FileDropzoneRemove,
  FileDropzoneTrigger,
};
