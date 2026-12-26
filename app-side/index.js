import { BaseSideService } from "@zeppos/zml/base-side";

const LANG_KEY = "appLanguage";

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

async function fetchData(res) {
  const lang = getLanguagePreference();
  try {
    const response = await fetch({
      url: "https://api.sky-routes.com/kalendar.json",
      method: "GET",
    });
    const resBody =
      typeof response.body === "string" ? JSON.parse(response.body) : response.body;

    res(null, {
      result: resBody,
      lang,
    });
  } catch (error) {
    res(null, {
      result: { error: String(error && error.message ? error.message : error) },
      lang,
    });
  }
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
    },

    onRun() {
      console.log("AppSideService onRun");
    },

    onDestroy() {
      console.log("AppSideService onDestroy");
    },
  })
);
