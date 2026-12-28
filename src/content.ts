import { fillAll } from './filler';
import { rules, Rule } from './filler/rules';
import { nip } from './filler/rules/nip';
import { NipCountry } from './filler/generators/nip';
import { loadSettings, Settings, matchesShortcut } from './settings';
import { showOverlay, getOpenOverlay } from './content/overlay';
import { t, ruleKey } from './i18n';
import { countryOptions } from './i18n/countries';

let hoveredInput: HTMLInputElement | null = null;
let closeOverlay: (() => void) | null = null;

// Kept in memory because preventDefault() only works synchronously, so the
// keydown handler cannot wait for the storage.
let settings: Settings | null = null;

async function refreshSettings(): Promise<void> {
  settings = await loadSettings();
}

void refreshSettings();
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === 'sync') void refreshSettings();
});

function dismissOverlay(): void {
  closeOverlay?.();
  closeOverlay = null;
}

document.addEventListener('mouseover', e => {
  const target = e.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    hoveredInput = target as HTMLInputElement;
  }
});

document.addEventListener('mouseout', e => {
  if (e.target === hoveredInput) hoveredInput = null;
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    dismissOverlay();
    return;
  }

  if (!hoveredInput || !settings || !matchesShortcut(e, settings.shortcut)) return;

  e.preventDefault();
  dismissOverlay();

  const input = hoveredInput;
  const { locale, uiLanguage: lang, quickFillItems, nipCountries } = settings;
  const visible = new Set(quickFillItems);
  const items = rules
    .filter(r => visible.has(r.type) && r.type !== nip.type)
    .map(r => ({ type: r.type, label: t(ruleKey(r.type), lang), icon: r.icon }));

  const fill = (rule: Rule, nipCountry?: NipCountry): void => {
    input.value = rule.generate(locale, {
      field: input,
      favouriteNipCountries: nipCountries,
      nipCountry,
    });
    input.dispatchEvent(new Event('input',  { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    dismissOverlay();
  };

  const countryPicker = visible.has(nip.type)
    ? {
        title: t(ruleKey(nip.type), lang),
        favourites: nipCountries,
        countries: countryOptions(lang),
        texts: { search: t('nipSearch', lang), noResults: t('nipNoResults', lang) },
        onSelect: (country: NipCountry) => fill(nip, country),
      }
    : undefined;

  closeOverlay = showOverlay(input, items, type => {
    const rule = rules.find(r => r.type === type);
    if (rule) fill(rule);
  }, countryPicker);
});

document.addEventListener('click', e => {
  const overlay = getOpenOverlay();
  if (overlay && !overlay.contains(e.target as Node)) {
    dismissOverlay();
  }
});

chrome.runtime.onMessage.addListener((message: { action: string; settings: Settings; only?: string[] }) => {
  if (message.action === 'fill') {
    fillAll(message.settings, message.only);
  }
});
