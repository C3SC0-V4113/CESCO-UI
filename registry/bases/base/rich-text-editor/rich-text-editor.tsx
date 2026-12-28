'use client';

import { Toolbar as ToolbarPrimitive } from '@base-ui/react/toolbar';
import { cn } from 'cn';
import { type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { Button, buttonVariants } from '@/registry/bases/base/ui/button';
import { Field, FieldError, FieldLabel } from '@/registry/bases/base/ui/field';
import { Input } from '@/registry/bases/base/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/bases/base/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/registry/bases/base/ui/tooltip';
import {
  RichTextActionHint,
  RichTextActionIcon,
  RichTextBubbleProvider,
  RichTextLinkIcon,
  RichTextEditorCharacterCount,
  RichTextEditorContent,
  RichTextEditorInput,
  RichTextEditorRoot,
  useRichTextAction,
  useRichTextBubbleMenu,
  useRichTextEditor,
  useRichTextLink,
  useRichTextToolbar,
} from '@/registry/shared/components/rich-text-editor';
import {
  type RichTextAction,
  type RichTextHeadingLevel,
} from '@/registry/shared/lib/rich-text-editor';

export {
  RichTextEditorCharacterCount,
  RichTextEditorContent,
  RichTextEditorInput,
  RichTextEditorRoot,
  useRichTextEditor,
};
export type {
  RichTextEditorCharacterCountProps,
  RichTextCountRenderState,
  RichTextEditorContentProps,
  RichTextEditorInputProps,
  RichTextEditorRootProps,
  RichTextEditorState,
} from '@/registry/shared/components/rich-text-editor';
export type {
  RichTextAction,
  RichTextCountInfo,
  RichTextCountMode,
  RichTextEditorLabels,
  RichTextFeature,
  RichTextHeadingLevel,
} from '@/registry/shared/lib/rich-text-editor';

type RichTextEditorToolbarProps = {
  /** Name of the toolbar. Defaults to `labels.toolbar`. */
  'aria-label'?: string;
  className?: string;
  children: ReactNode;
};

/**
 * One tab stop, arrows move between the buttons, Escape returns to the text. Give it at least
 * three buttons, or use plain buttons.
 */
function RichTextEditorToolbar({
  'aria-label': ariaLabel,
  className,
  children,
}: RichTextEditorToolbarProps) {
  const { label, onKeyDown } = useRichTextToolbar(ariaLabel);
  return (
    <TooltipProvider delay={500}>
      <ToolbarPrimitive.Root
        data-slot="rich-text-editor-toolbar"
        aria-label={label}
        onKeyDown={onKeyDown}
        className={cn('flex flex-wrap items-center gap-1 border-b border-input p-1', className)}
      >
        {children}
      </ToolbarPrimitive.Root>
    </TooltipProvider>
  );
}

type RichTextEditorBubbleMenuProps = {
  /** Name of the toolbar. Defaults to `labels.bubbleMenu`. */
  'aria-label'?: string;
  className?: string;
  /** Toolbar parts, such as `RichTextEditorBold`. */
  children: ReactNode;
};

/**
 * A toolbar that floats over a text selection and repeats actions the main toolbar has. It never
 * takes focus by itself: Alt+F10 moves focus into it, arrows move between the buttons and Escape
 * returns to the text. Its parts are the same as the toolbar's.
 */
function RichTextEditorBubbleMenu({
  'aria-label': ariaLabel,
  className,
  children,
}: RichTextEditorBubbleMenuProps) {
  const bubble = useRichTextBubbleMenu(ariaLabel);
  if (!bubble.container) return null;
  return createPortal(
    <RichTextBubbleProvider value={bubble.value}>
      <TooltipProvider delay={500}>
        <ToolbarPrimitive.Root
          data-slot="rich-text-editor-bubble-menu"
          aria-label={bubble.label}
          aria-keyshortcuts={bubble.keyShortcuts}
          className={cn(
            'flex w-max animate-in items-center gap-1 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 fade-in-0 zoom-in-95 motion-reduce:animate-none motion-reduce:transition-none',
            className
          )}
        >
          {children}
        </ToolbarPrimitive.Root>
      </TooltipProvider>
    </RichTextBubbleProvider>,
    bubble.container
  );
}

type RichTextEditorToolbarGroupProps = {
  /** Name of the group. */
  'aria-label'?: string;
  className?: string;
  children: ReactNode;
};

function RichTextEditorToolbarGroup({
  'aria-label': ariaLabel,
  className,
  children,
}: RichTextEditorToolbarGroupProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-slot="rich-text-editor-toolbar-group"
      className={cn('flex items-center gap-1', className)}
    >
      {children}
    </div>
  );
}

function RichTextEditorSeparator({ className }: { className?: string }) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="rich-text-editor-separator"
      className={cn('mx-0.5 h-5 w-px bg-border', className)}
    />
  );
}

type RichTextEditorActionProps = {
  /** Name of the button. Defaults to the label of the action on the root. */
  'aria-label'?: string;
  className?: string;
  /** Replaces the default icon. */
  children?: ReactNode;
};

function ActionButton({
  action,
  'aria-label': ariaLabel,
  className,
  children,
}: RichTextEditorActionProps & { action: RichTextAction }) {
  const state = useRichTextAction(action, ariaLabel);
  if (!state.supported) return null;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ToolbarPrimitive.Button
            data-slot={state.slot}
            data-action={action}
            aria-label={state.label}
            aria-pressed={state.isToggle ? state.pressed : undefined}
            aria-keyshortcuts={state.ariaKeyShortcuts}
            disabled={state.disabled}
            focusableWhenDisabled={false}
            onClick={state.run}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
              // Pressed adds a foreground border and a fill, so it does not rely on color alone (1.4.11).
              'aria-pressed:border-foreground aria-pressed:bg-muted aria-pressed:text-foreground',
              className
            )}
          />
        }
      >
        {children ?? <RichTextActionIcon action={action} />}
      </TooltipTrigger>
      <TooltipContent>
        <RichTextActionHint label={state.label} keys={state.shortcutKeys} />
      </TooltipContent>
    </Tooltip>
  );
}

function RichTextEditorBold(props: RichTextEditorActionProps) {
  return <ActionButton action="bold" {...props} />;
}

function RichTextEditorItalic(props: RichTextEditorActionProps) {
  return <ActionButton action="italic" {...props} />;
}

function RichTextEditorUnderline(props: RichTextEditorActionProps) {
  return <ActionButton action="underline" {...props} />;
}

function RichTextEditorStrike(props: RichTextEditorActionProps) {
  return <ActionButton action="strike" {...props} />;
}

function RichTextEditorCode(props: RichTextEditorActionProps) {
  return <ActionButton action="code" {...props} />;
}

function RichTextEditorUndo(props: RichTextEditorActionProps) {
  return <ActionButton action="undo" {...props} />;
}

function RichTextEditorRedo(props: RichTextEditorActionProps) {
  return <ActionButton action="redo" {...props} />;
}

function RichTextEditorBulletList(props: RichTextEditorActionProps) {
  return <ActionButton action="bulletList" {...props} />;
}

function RichTextEditorOrderedList(props: RichTextEditorActionProps) {
  return <ActionButton action="orderedList" {...props} />;
}

function RichTextEditorBlockquote(props: RichTextEditorActionProps) {
  return <ActionButton action="blockquote" {...props} />;
}

const HEADING_ACTIONS = { 1: 'heading1', 2: 'heading2', 3: 'heading3' } as const;

type RichTextEditorHeadingProps = RichTextEditorActionProps & {
  /** The heading level this button toggles. */
  level: RichTextHeadingLevel;
};

function RichTextEditorHeading({ level, ...props }: RichTextEditorHeadingProps) {
  return <ActionButton action={HEADING_ACTIONS[level]} {...props} />;
}

/**
 * A button that opens a popover with an address field. Apply and Enter set the link on the
 * selection, or insert the address as a new link when nothing is selected; Remove appears when the
 * selection is in a link. Escape and Apply return focus to the text.
 */
function RichTextEditorLink({
  'aria-label': ariaLabel,
  className,
  children,
}: RichTextEditorActionProps) {
  const link = useRichTextLink(ariaLabel);
  if (!link.supported) return null;
  return (
    <Popover open={link.open} onOpenChange={link.onOpenChange}>
      <Tooltip>
        <PopoverTrigger
          render={
            <TooltipTrigger
              render={
                <ToolbarPrimitive.Button
                  data-slot="rich-text-editor-link"
                  data-action="link"
                  data-active={link.active ? '' : undefined}
                  aria-label={link.label}
                  aria-keyshortcuts={link.ariaKeyShortcuts}
                  disabled={link.disabled}
                  focusableWhenDisabled={false}
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
                    // An active link adds a foreground border and a fill, so it does not rely on color alone (1.4.11).
                    'data-active:border-foreground data-active:bg-muted data-active:text-foreground',
                    className
                  )}
                />
              }
            />
          }
        >
          {children ?? <RichTextLinkIcon />}
        </PopoverTrigger>
        <TooltipContent>
          <RichTextActionHint label={link.label} keys={link.shortcutKeys} />
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        align="start"
        aria-label={link.label}
        data-rich-text-editor-popover={link.owner}
        finalFocus={false}
        onKeyDown={link.onContentKeyDown}
        className="motion-reduce:animate-none! motion-reduce:transition-none!"
      >
        <Field data-invalid={link.invalid || undefined}>
          <FieldLabel htmlFor={link.inputId}>{link.labels.linkUrl}</FieldLabel>
          <Input
            id={link.inputId}
            autoFocus
            value={link.value}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            inputMode="url"
            aria-invalid={link.invalid || undefined}
            aria-describedby={link.invalid ? link.errorId : undefined}
            onChange={(event) => link.onValueChange(event.target.value)}
            onKeyDown={link.onInputKeyDown}
            onFocus={(event) => event.currentTarget.select()}
          />
          {link.invalid ? (
            <FieldError id={link.errorId}>{link.labels.linkInvalid}</FieldError>
          ) : null}
        </Field>
        <div className="flex justify-end gap-2">
          {link.canRemove ? (
            <Button type="button" variant="outline" size="sm" onClick={link.remove}>
              {link.labels.linkRemove}
            </Button>
          ) : null}
          <Button type="button" size="sm" onClick={link.apply}>
            {link.labels.linkApply}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export {
  RichTextEditorBlockquote,
  RichTextEditorBubbleMenu,
  RichTextEditorBold,
  RichTextEditorBulletList,
  RichTextEditorCode,
  RichTextEditorHeading,
  RichTextEditorItalic,
  RichTextEditorLink,
  RichTextEditorOrderedList,
  RichTextEditorRedo,
  RichTextEditorSeparator,
  RichTextEditorStrike,
  RichTextEditorToolbar,
  RichTextEditorToolbarGroup,
  RichTextEditorUnderline,
  RichTextEditorUndo,
};
