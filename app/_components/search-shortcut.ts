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
  if (event.isComposing || event.repeat || event.defaultPrevented) return null;
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) return 'toggle';
  if (
    event.key === '/' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !isEditableTarget(event.target)
  )
    return 'open';
  return null;
}
