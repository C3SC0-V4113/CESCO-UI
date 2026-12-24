'use client';

import { cn } from 'cn';
import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { DropZone, FileTrigger, isFileDropItem, type DropZoneProps } from 'react-aria-components';

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from '@/registry/bases/aria/ui/attachment';
import { Button } from '@/registry/bases/aria/ui/button';
import { Progress } from '@/registry/bases/aria/ui/progress';
import {
  FileDropzoneItemFrame,
  type FileDropzoneItemProps,
  useFileDropzoneInternal,
  useFileDropzoneItem,
  useRemoveRef,
  type FileEntry,
} from '@/registry/shared/components/file-dropzone';
import {
  fileDropzoneAreaClassName,
  mergeDescribedBy,
} from '@/registry/shared/lib/file-dropzone-utils';
import {
  filesFromDataTransfer,
  isFileDrag,
  parseAccept,
} from '@/registry/shared/lib/file-validation';
import { IconPlaceholder } from '@/registry/shared/lib/icon-placeholder';

export {
  FileDropzone,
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
  onPress,
  isDisabled: isDisabledProp,
  ref,
  'aria-describedby': describedBy,
  ...props
}: ComponentProps<typeof Button>) {
  const {
    disabled,
    accept,
    multiple,
    labels,
    registeredHintId,
    registeredErrorsId,
    rejections,
    add,
    setTrigger,
  } = useFileDropzoneInternal();
  const element = useRef<HTMLButtonElement | null>(null);
  // React Aria's Button drops aria-invalid, so it is set on the element to keep assistive technology
  // and the shadcn invalid styling in step with the other bases.
  const ariaInvalid = (props as { 'aria-invalid'?: boolean | 'true' | 'false' })['aria-invalid'];
  useEffect(() => {
    if (ariaInvalid && ariaInvalid !== 'false')
      element.current?.setAttribute('aria-invalid', String(ariaInvalid));
    else element.current?.removeAttribute('aria-invalid');
  }, [ariaInvalid]);
  const setRef = useCallback(
    (node: HTMLButtonElement | null) => {
      element.current = node;
      setTrigger(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, setTrigger]
  );
  return (
    <FileTrigger
      acceptedFileTypes={parseAccept(accept)}
      allowsMultiple={multiple}
      onSelect={(list) => add(Array.from(list ?? []))}
    >
      <Button
        variant="outline"
        data-slot="file-dropzone-trigger"
        isDisabled={disabled || isDisabledProp}
        aria-describedby={mergeDescribedBy(
          describedBy,
          registeredHintId,
          rejections.length > 0 && registeredErrorsId
        )}
        ref={setRef}
        onPress={onPress}
        {...props}
      >
        {children ?? labels.browse}
      </Button>
    </FileTrigger>
  );
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * The drop surface: React Aria's DropZone. It adds its own visually hidden button as the first tab
 * stop, which is labelled but never opens a chooser, so Browse stays the way to pick files.
 */
function FileDropzoneArea({
  className,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  ref,
  ...props
}: Omit<ComponentProps<'div'>, 'onDrop' | 'onDragEnter' | 'onDragLeave' | 'onDragOver'>) {
  const { disabled, isDragging, setDragging, add, beginIntake, labels } = useFileDropzoneInternal();
  const area = useRef<HTMLDivElement | null>(null);
  // The listeners below belong to the component, so a consumer ref is forwarded, never swapped in.
  const setArea = useCallback(
    (node: HTMLDivElement | null) => {
      area.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  // The files of the native drop being dispatched, for browsers that give React Aria no entry for them.
  const nativeDrop = useRef<File[] | null>(null);

  useEffect(() => {
    const element = area.current;
    if (!element) return;
    const onDrag = (event: DragEvent) => {
      if (!isFileDrag(event.dataTransfer)) {
        // Text and links are not ours: keep them away from the drop zone.
        event.stopPropagation();
        return;
      }
      // A file dropped on a disabled or rejecting area must not navigate the page.
      if (event.type === 'dragover' || event.type === 'drop') event.preventDefault();
      if (event.type === 'drop' && event.dataTransfer) {
        nativeDrop.current = filesFromDataTransfer(event.dataTransfer);
      }
    };
    // React Aria pastes files into a focused drop zone. Paste is not part of this component.
    const onPaste = (event: ClipboardEvent) => {
      if (!isEditable(event.target)) event.stopPropagation();
    };
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    for (const type of ['dragenter', 'dragover', 'dragleave', 'drop'] as const) {
      element.addEventListener(type, onDrag, options);
    }
    element.addEventListener('paste', onPaste, options);
    return () => controller.abort();
  }, []);

  const handleDrop = (event: Parameters<NonNullable<DropZoneProps['onDrop']>>[0]) => {
    const native = nativeDrop.current;
    nativeDrop.current = null;
    const isCurrent = beginIntake();
    const items = event.items.filter(isFileDropItem);
    if (items.length === 0) {
      if (native && native.length > 0) add(native);
      return;
    }
    // Directories are skipped. A file that cannot be read does not cost its siblings.
    void Promise.allSettled(items.map((item) => item.getFile())).then((results) => {
      if (!isCurrent()) return;
      add(results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])));
    });
  };

  return (
    <DropZone
      ref={setArea}
      isDisabled={disabled}
      getDropOperation={() => 'copy'}
      onDropEnter={() => setDragging(true)}
      onDropExit={() => setDragging(false)}
      onDrop={handleDrop}
      aria-label={ariaLabelledby ? ariaLabel : (ariaLabel ?? labels.area)}
      aria-labelledby={ariaLabelledby}
      data-slot="file-dropzone-area"
      data-dragging={isDragging ? '' : undefined}
      className={cn(fileDropzoneAreaClassName, className)}
      {...props}
    >
      {children}
    </DropZone>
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
  onPress,
  isDisabled: isDisabledProp,
  'aria-label': ariaLabel,
  ref,
  ...props
}: ComponentProps<typeof AttachmentAction>) {
  const entry = useFileDropzoneItem();
  const { disabled, labels, removeWithFocus } = useFileDropzoneInternal();
  const setRemoveRef = useRemoveRef(ref, entry.id);
  return (
    <AttachmentActions>
      <AttachmentAction
        data-slot="file-dropzone-remove"
        aria-label={ariaLabel ?? labels.remove(entry.file.name)}
        isDisabled={disabled || isDisabledProp}
        ref={setRemoveRef}
        onPress={(event) => {
          onPress?.(event);
          removeWithFocus(entry.id);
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
  return (
    <Progress
      data-slot="file-dropzone-progress"
      value={Math.min(100, Math.max(0, value))}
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
  FileDropzoneArea,
  FileDropzoneItem,
  FileDropzoneList,
  FileDropzoneProgress,
  FileDropzoneRemove,
  FileDropzoneTrigger,
};
