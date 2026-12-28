import { Shortcut } from './types';

/**
 * Key to store and compare for a shortcut. With Alt held, e.key is not always the key
 * the user means: Option+Shift+F gives "Ï" on macOS and Option+E gives "Dead".
 * The physical key is used then.
 */
export function shortcutKey(e: KeyboardEvent): string {
  const key = e.key.toLowerCase();
  if (!e.altKey || /^[a-z0-9]$/.test(key)) return key;
  return /^(?:Key|Digit)([A-Z0-9])$/.exec(e.code)?.[1].toLowerCase() ?? key;
}

export function matchesShortcut(e: KeyboardEvent, s: Shortcut): boolean {
  return (
    // The raw key keeps shortcuts recorded by earlier versions (e.g. "ï") working.
    [shortcutKey(e), e.key.toLowerCase()].includes(s.key.toLowerCase()) &&
    e.altKey === s.altKey &&
    e.ctrlKey === s.ctrlKey &&
    e.shiftKey === s.shiftKey
  );
}

export function formatShortcut(s: Shortcut): string {
  const parts: string[] = [];
  if (s.ctrlKey) parts.push('Ctrl');
  if (s.altKey) parts.push('Alt');
  if (s.shiftKey) parts.push('Shift');
  parts.push(s.key.toUpperCase());
  return parts.join('+');
}
