import { cn } from 'cn';

import {
  resolveLabelColor,
  type Label,
  type LabelColor,
  type LabelId,
  type PaletteEntry,
} from '@/registry/shared/lib/label-palette';

import type { ComponentProps, CSSProperties } from 'react';

// This file is a server component on purpose: no 'use client', no hooks, no context and no
// multi-select import. Import it from a server module to show labels without shipping the picker.

/**
 * A decorative color dot. It is hidden from assistive technology: the name next to it is the label.
 * The color reaches the dot through the `--label-color` custom property, so the class is static.
 * Pass `palette` when your labels use tokens from a custom palette.
 */
export function LabelSwatch({
  color,
  palette,
  className,
  ...props
}: Omit<ComponentProps<'span'>, 'color' | 'children'> & {
  color: LabelColor;
  palette?: readonly PaletteEntry[];
}) {
  const style = { '--label-color': resolveLabelColor(color, palette).color } as CSSProperties;
  return (
    <span
      {...props}
      role="presentation"
      aria-hidden="true"
      data-slot="label-picker-swatch"
      style={style}
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full bg-(--label-color) ring-1 ring-border ring-inset',
        className
      )}
    />
  );
}

/** A read-only label: a swatch and the name. It renders on the server and needs no JavaScript. */
export function LabelBadge({
  label,
  palette,
  className,
  ...props
}: Omit<ComponentProps<'span'>, 'children'> & {
  label: Pick<Label<LabelId>, 'name' | 'color'>;
  palette?: readonly PaletteEntry[];
}) {
  return (
    <span
      {...props}
      data-slot="label-picker-badge"
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full border bg-muted px-2 py-0.5 text-xs font-medium text-foreground',
        className
      )}
    >
      <LabelSwatch color={label.color} palette={palette} />
      <span className="min-w-0 truncate">{label.name}</span>
    </span>
  );
}
