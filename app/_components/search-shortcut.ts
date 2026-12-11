export function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      Boolean(
        target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
      ))
  );
}

export function searchShortcut(event: KeyboardEvent): 'toggle' | 'open' | null {
  if (event.isComposing || event.repeat) return null;
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) return 'toggle';
  if (
    !event.defaultPrevented &&
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !isEditableTarget(event.target)
  )
    return 'open';
  return null;
}
