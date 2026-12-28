import { Locale, Settings } from './types';
import { DEFAULT_EU_NIP_COUNTRIES, normalizeEuNipCountries } from './euNipCountries';

function detectDataLocale(): Locale {
  const lang = chrome.i18n.getUILanguage().split('-')[0].toLowerCase();
  return (Object.values(Locale) as string[]).includes(lang)
    ? (lang as Locale)
    : Locale.EN;
}

export function loadSettings(): Promise<Settings> {
  const defaults: Settings = {
    locale:        detectDataLocale(),
    uiLanguage:    Locale.EN,
    fillOnlyEmpty: true,
    shortcut:      { key: 'f', altKey: true, ctrlKey: false, shiftKey: true },
    quickFillItems: ['firstName', 'lastName', 'city', 'street', 'postalCode', 'pesel', 'euNip'],
    euNipCountries: [...DEFAULT_EU_NIP_COUNTRIES],
  };
  return new Promise(resolve =>
    chrome.storage.sync.get(defaults, r => {
      const settings = r as Settings;
      resolve({ ...settings, euNipCountries: normalizeEuNipCountries(settings.euNipCountries) });
    })
  );
}

export function saveSettings(patch: Partial<Settings>): Promise<void> {
  return new Promise(resolve =>
    chrome.storage.sync.set(patch, resolve)
  );
}
