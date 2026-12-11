export function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      Boolean(
        target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')
      ))
  );
}
