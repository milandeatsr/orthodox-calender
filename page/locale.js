import { gettext } from "i18n";

const STRINGS = {
  "en-US": {
    loading: "Loading...",
    error_loading: "Error loading data",
    fast_day: "Fast day (Wed/Fri)",
    non_fast_day: "No fast today",
    no_holiday: "No feast today",
    today: "Today",
  },
  "de-DE": {
    loading: "Laden...",
    error_loading: "Fehler beim Laden der Daten",
    fast_day: "Fastentag (Mi/Fr)",
    non_fast_day: "Heute kein Fasten",
    no_holiday: "Heute kein Feiertag",
    today: "Heute",
  },
  "sr-RS": {
    loading: "Učitavanje...",
    error_loading: "Greška pri učitavanju podataka",
    fast_day: "Postni dan (sre/pet)",
    non_fast_day: "Danas nema posta",
    no_holiday: "Danas nema praznika",
    today: "Danas",
  },
};

export function getString(key, lang) {
  if (lang && STRINGS[lang] && STRINGS[lang][key]) {
    return STRINGS[lang][key];
  }
  // "auto" or unknown: use system-resolved gettext
  return gettext(key);
}

// Map app/device language setting to the API's naziv keys: sr, sr-Cyrl, en, de
export function resolveNameKey(lang, deviceLangCode) {
  if (lang === "de-DE") return "de";
  if (lang === "en-US") return "en";
  if (lang === "sr-RS") return "sr";

  // auto: use device language code when available
  // ZeppOS getLanguage() codes: 2=en-US, 7=de-DE, 24=sr-RS (latin)
  const code = Number(deviceLangCode);
  if (code === 7) return "de";
  if (code === 24) return "sr";
  if (code === 2) return "en";

  // Fallback
  return "en";
}

export function pickLocalizedName(naziv, lang, deviceLangCode) {
  if (!naziv || typeof naziv !== "object") return "";
  const key = resolveNameKey(lang, deviceLangCode);
  return (
    naziv[key] ||
    naziv.en ||
    naziv.sr ||
    naziv["sr-Cyrl"] ||
    naziv.de ||
    ""
  );
}
