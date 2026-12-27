import { gettext } from "i18n";

const STRINGS = {
  "en-US": {
    loading: "Loading...",
    error_loading: "Error loading data",
    fast_day: "Fast day (Wed/Fri)",
    non_fast_day: "No fast today",
    no_holiday: "No feast today",
    next_holiday: "Next feast:",
    today: "Today",
    slava_label: "Slava",
    slava_reminder_text_f: "Your {Name} has Slava today",
    slava_reminder_text_m: "Your {Name} has Slava today",
  },
  "de-DE": {
    loading: "Laden...",
    error_loading: "Fehler beim Laden der Daten",
    fast_day: "Fastentag (Mi/Fr)",
    non_fast_day: "Heute kein Fasten",
    no_holiday: "Heute kein Feiertag",
    next_holiday: "Nächster Feiertag:",
    today: "Heute",
    slava_label: "Slava",
    slava_reminder_text_f: "Deine {Name} hat heute Slava",
    slava_reminder_text_m: "Dein {Name} hat heute Slava",
  },
  "sr-RS": {
    loading: "Učitavanje...",
    error_loading: "Greška pri učitavanju podataka",
    fast_day: "Postni dan (sre/pet)",
    non_fast_day: "Danas nema posta",
    no_holiday: "Danas nema praznika",
    next_holiday: "Sledeći praznik:",
    today: "Danas",
    slava_label: "Slava",
    slava_reminder_text_f: "Tvoja {Name} ima danas Slavu",
    slava_reminder_text_m: "Tvoj {Name} ima danas Slavu",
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

  // Default / unknown language: Serbian (Latin)
  return "sr";
}

// Weekday names for the compact "Freitag, 26.12.2026" date line.
const WEEKDAYS = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  de: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
  sr: ["Nedelja", "Ponedeljak", "Utorak", "Sreda", "Četvrtak", "Petak", "Subota"],
};

export function formatTodayDate(lang, deviceLangCode, date = new Date()) {
  const names = WEEKDAYS[resolveNameKey(lang, deviceLangCode)] || WEEKDAYS.en;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${names[date.getDay()]}, ${dd}.${mm}.${yyyy}`;
}

export function pickLocalizedName(naziv, lang, deviceLangCode) {
  if (!naziv || typeof naziv !== "object") return "";
  const key = resolveNameKey(lang, deviceLangCode);
  return (
    naziv[key] ||
    naziv.sr ||
    naziv["sr-Cyrl"] ||
    naziv.en ||
    naziv.de ||
    ""
  );
}
