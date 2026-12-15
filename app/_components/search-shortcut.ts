export function searchShortcut(event: KeyboardEvent): 'toggle' | null {
  if (event.isComposing || event.repeat || event.defaultPrevented) return null;
  if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) return 'toggle';
  return null;
}

export function searchShortcutHint(platform: string): string {
  return /Mac|iPhone|iPad|iPod/i.test(platform) ? '⌘K' : 'Ctrl K';
}
