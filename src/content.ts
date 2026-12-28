import { fillAll } from './filler';
import { rules, Rule } from './filler/rules';
import { euNip } from './filler/rules/euNip';
import { NipCountry } from './filler/generators/nip';
import { loadSettings, Settings, matchesShortcut } from './settings';
import { showOverlay, getOpenOverlay } from './content/overlay';
import { primaryNipCountry } from './settings/nipCountries';
import { t, ruleKey } from './i18n';
import { countryOptions } from './i18n/countries';

let hoveredInput: HTMLInputElement | null = null;
let closeOverlay: (() => void) | null = null;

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

document.addEventListener('keydown', async e => {
  if (e.key === 'Escape') {
    dismissOverlay();
    return;
  }

  if (!hoveredInput) return;

  const settings = await loadSettings();
  if (!matchesShortcut(e, settings.shortcut)) return;

  e.preventDefault();
  dismissOverlay();

  const input = hoveredInput;
  const lang  = settings.uiLanguage;
  const visible = new Set(settings.quickFillItems);
  const items = rules
    .filter(r => visible.has(r.type) && r.type !== euNip.type)
    .map(r => ({ type: r.type, label: t(ruleKey(r.type), lang), icon: r.icon }));

  const fill = (rule: Rule, country = primaryNipCountry(settings.nipCountries)): void => {
    input.value = rule.generate(settings.locale, country);
    input.dispatchEvent(new Event('input',  { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    dismissOverlay();
  };

  const countryPicker = visible.has(euNip.type)
    ? {
        title: t(ruleKey(euNip.type), lang),
        favourites: settings.nipCountries,
        countries: countryOptions(lang),
        texts: { search: t('nipSearch', lang), noResults: t('nipNoResults', lang) },
        onSelect: (country: NipCountry) => fill(euNip, country),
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
