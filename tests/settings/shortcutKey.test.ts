import { describe, it, expect } from 'vitest';
import { formatShortcut, matchesShortcut, shortcutKey } from '../../src/settings';

const press = (key: string, code: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, code, ...init });

const altShift = { altKey: true, shiftKey: true };
const shortcut = (key: string) => ({ key, altKey: true, ctrlKey: false, shiftKey: true });

describe('shortcutKey()', () => {
  it.each([
    ['Option+Shift+F on macOS',         press('Ï', 'KeyF', altShift),               'f'],
    ['Option+E (dead key) on macOS',    press('Dead', 'KeyE', { altKey: true }),    'e'],
    ['Alt+Shift+1',                     press('!', 'Digit1', altShift),             '1'],
    ['Alt+Shift+F on Windows',          press('F', 'KeyF', altShift),               'f'],
    ['Latin letter on a Dvorak layout', press('u', 'KeyF', { altKey: true }),       'u'],
    ['Alt with a function key',         press('F5', 'F5', { altKey: true }),        'f5'],
    ['a key without Alt',               press('ł', 'KeyL'),                         'ł'],
  ])('%s', (_name, event, expected) => expect(shortcutKey(event)).toBe(expected));
});

describe('matchesShortcut() on macOS', () => {
  it('matches the default Alt+Shift+F', () => {
    expect(matchesShortcut(press('Ï', 'KeyF', altShift), shortcut('f'))).toBe(true);
  });

  it('does not match another key or missing modifiers', () => {
    expect(matchesShortcut(press('Î', 'KeyD', altShift), shortcut('f'))).toBe(false);
    expect(matchesShortcut(press('ƒ', 'KeyF', { altKey: true }), shortcut('f'))).toBe(false);
  });

  it('still matches a shortcut recorded by an earlier version', () => {
    expect(matchesShortcut(press('Ï', 'KeyF', altShift), shortcut('ï'))).toBe(true);
  });

  it('records a readable shortcut', () => {
    expect(formatShortcut(shortcut(shortcutKey(press('Ï', 'KeyF', altShift))))).toBe('Alt+Shift+F');
  });
});
