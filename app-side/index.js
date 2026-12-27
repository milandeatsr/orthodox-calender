import { BaseSideService } from "@zeppos/zml/base-side";
import {
  SLAVA_LOOKUP_KEY,
  SLAVA_STATUS_KEY,
  getStore,
  readJSON,
  readSlavaEntries,
  writeSlavaEntries,
  parseDayInput,
  findHolidaysForDay,
  createSlavaEntry,
} from "../utils/slava";

const LANG_KEY = "appLanguage";
const API_URL = "https://api.sky-routes.com/kalendar.json";

function getLanguagePreference() {
  try {
    // settingsStorage is available in the Zepp companion runtime
    // eslint-disable-next-line no-undef
    const store = typeof settings !== "undefined" ? settings.settingsStorage : null;
    const value = store && store.getItem ? store.getItem(LANG_KEY) : null;
    return value || "sr-RS";
  } catch (_e) {
    return "sr-RS";
  }
}

async function loadCalendar() {
  const response = await fetch({
    url: API_URL,
    method: "GET",
  });
  return typeof response.body === "string" ? JSON.parse(response.body) : response.body;
}

async function fetchData(res) {
  const lang = getLanguagePreference();
  const slava = readSlavaEntries();
  try {
    const resBody = await loadCalendar();
    res(null, {
      result: resBody,
      lang,
      slava,
    });
  } catch (error) {
    res(null, {
      result: { error: String(error && error.message ? error.message : error) },
      lang,
      slava,
    });
  }
}

function setStatus(store, status) {
  if (store && store.setItem) {
    store.setItem(SLAVA_STATUS_KEY, JSON.stringify(status));
  }
}

async function handleSlavaLookup(newValue) {
  const store = getStore();
  if (!store) return;

  const request = readJSON(newValue, null);
  const clearRequest = () => {
    if (store.removeItem) store.removeItem(SLAVA_LOOKUP_KEY);
  };

  if (!request || typeof request !== "object") {
    setStatus(store, { ok: false, code: "invalid_request" });
    clearRequest();
    return;
  }

  const parsed = parseDayInput(request.day);
  if (!parsed) {
    setStatus(store, { ok: false, code: "invalid_date" });
    clearRequest();
    return;
  }

  let calendar;
  try {
    calendar = await loadCalendar();
  } catch (error) {
    console.log("Slava lookup API error:", String(error));
    setStatus(store, { ok: false, code: "api_error" });
    clearRequest();
    return;
  }

  const { holidays, sourceDate } = findHolidaysForDay(calendar, parsed);
  if (holidays.length === 0) {
    // Most common case: the API only publishes a limited set of feast days.
    setStatus(store, { ok: false, code: "no_data", day: parsed.display });
    clearRequest();
    return;
  }

  const person = typeof request.person === "string" ? request.person.trim().slice(0, 40) : "";
  const gender = request.gender === "m" ? "m" : "f";
  const newHolidayIds = holidays.map((h) => h.id || JSON.stringify(h.naziv)).join("|");
  const entries = readSlavaEntries(store);
  const alreadySaved = entries.some(
    (e) =>
      e.monthDay === parsed.monthDay &&
      (e.person || "") === person &&
      (e.holidays || []).map((h) => h.id || JSON.stringify(h.naziv)).join("|") === newHolidayIds
  );
  if (alreadySaved) {
    setStatus(store, { ok: false, code: "duplicate", day: parsed.display });
    clearRequest();
    return;
  }

  entries.push(createSlavaEntry(parsed, person, holidays, sourceDate, gender));
  writeSlavaEntries(entries, store);
  setStatus(store, { ok: true, code: "added", day: parsed.display });
  clearRequest();
}

AppSideService(
  BaseSideService({
    onInit() {
      console.log("AppSideService onInit");
    },

    onRequest(req, res) {
      console.log("onRequest:", req.method);
      if (req.method === "GET_DATA") {
        fetchData(res);
      }
    },

    onSettingsChange({ key, newValue, oldValue }) {
      if (key === LANG_KEY) {
        console.log("Language preference changed:", oldValue, "->", newValue);
      }
      if (key === SLAVA_LOOKUP_KEY && newValue) {
        handleSlavaLookup(newValue);
      }
    },

    onRun() {
      console.log("AppSideService onRun");
    },

    onDestroy() {
      console.log("AppSideService onDestroy");
    },
  })
);
