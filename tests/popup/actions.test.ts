import { describe, it, expect, vi, afterEach } from 'vitest';
import { createActions } from '../../src/popup/actions';

afterEach(() => vi.unstubAllGlobals());

describe('createActions()', () => {
  it('has exactly one button for NIP, which fills only NIP fields', async () => {
    const actions = createActions('pl').filter(a => /nip|vat/i.test(a.label));
    expect(actions.map(a => a.label)).toEqual(['NIP']);

    const sendMessage = vi.fn();
    vi.stubGlobal('chrome', {
      i18n: { getUILanguage: () => 'pl' },
      storage: { sync: { get: (defaults: object, callback: (s: object) => void) => callback(defaults) } },
      tabs: { sendMessage },
    });
    await actions[0].handler({ id: 7 } as chrome.tabs.Tab);
    expect(sendMessage).toHaveBeenCalledWith(7, expect.objectContaining({ action: 'fill', only: ['nip'] }));
  });
});
