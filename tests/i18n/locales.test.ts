import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Locale } from '../../src/settings/types';

type Messages = Record<string, { message: string }>;

const load = (lang: string): Messages => JSON.parse(readFileSync(`_locales/${lang}/messages.json`, 'utf8'));

describe.each(Object.values(Locale))('_locales/%s', lang => {
  const messages = load(lang);

  it('has the same keys as English', () => {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(load('en')).sort());
  });

  it('has no empty messages', () => {
    expect(Object.entries(messages).filter(([, m]) => !m.message.trim())).toEqual([]);
  });
});
