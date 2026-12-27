import { gettext } from "i18n";
import { pickLocalizedName } from "../page/locale";
import {
  SLAVA_ENTRIES_KEY,
  SLAVA_LOOKUP_KEY,
  SLAVA_STATUS_KEY,
  readJSON,
  readSlavaEntries,
  parseDayInput,
} from "../utils/slava";

const LANG_KEY = "appLanguage";

const LANG_OPTIONS = [
  { value: "sr-RS", labelKey: "language_sr" },
  { value: "auto", labelKey: "language_auto" },
  { value: "en-US", labelKey: "language_en" },
  { value: "de-DE", labelKey: "language_de" },
];

const STATUS_COLORS = {
  added: "#1b7a3d",
  loading: "#2d6cdf",
  invalid_date: "#c0392b",
  invalid_request: "#c0392b",
  duplicate: "#c0392b",
  no_data: "#c0392b",
  api_error: "#c0392b",
};

function statusMessage(status) {
  if (!status || typeof status !== "object") return null;
  switch (status.code) {
    case "loading":
      return gettext("slava_status_loading");
    case "added":
      return `${gettext("slava_status_added")}${status.day ? ` (${status.day})` : ""}`;
    case "invalid_date":
      return gettext("slava_status_invalid_date");
    case "no_data":
      return `${gettext("slava_status_no_data")}${status.day ? ` (${status.day})` : ""}`;
    case "api_error":
      return gettext("slava_status_api_error");
    case "invalid_request":
      return gettext("slava_status_invalid_request");
    case "duplicate":
      return gettext("slava_status_duplicate");
    default:
      return null;
  }
}

function formatEntryHoliday(entry, lang) {
  const names = (entry.holidays || [])
    .map((h) => pickLocalizedName(h.naziv, lang) || h.id || "")
    .filter(Boolean);
  return names.join(", ") || gettext("slava_entry_unknown");
}

AppSettingsPage({
  state: {
    draftDay: "",
    draftPerson: "",
    draftGender: "f",
  },

  build(props) {
    const store = props.settingsStorage;
    const current = store.getItem(LANG_KEY) || "sr-RS";
    const entries = readSlavaEntries(store).slice().sort((a, b) =>
      a.monthDay.localeCompare(b.monthDay)
    );
    const status = readJSON(store.getItem(SLAVA_STATUS_KEY), null);
    const statusText = statusMessage(status);

    const setLanguage = (value) => {
      store.setItem(LANG_KEY, value);
    };

    const submitSlava = () => {
      const day = (this.state.draftDay || "").trim();
      const person = (this.state.draftPerson || "").trim();

      if (!parseDayInput(day)) {
        store.setItem(
          SLAVA_STATUS_KEY,
          JSON.stringify({ ok: false, code: "invalid_date" })
        );
        return;
      }

      store.setItem(SLAVA_STATUS_KEY, JSON.stringify({ ok: true, code: "loading" }));
      store.setItem(
        SLAVA_LOOKUP_KEY,
        JSON.stringify({
          id: `${Date.now()}_${Math.floor(Math.random() * 10000)}`,
          day,
          person,
          gender: this.state.draftGender === "m" ? "m" : "f",
        })
      );
    };

    const deleteEntry = (id) => {
      store.setItem(
        SLAVA_ENTRIES_KEY,
        JSON.stringify(entries.filter((entry) => entry.id !== id))
      );
      store.setItem(SLAVA_STATUS_KEY, JSON.stringify({ ok: true, code: "deleted" }));
    };

    const entryViews = entries.map((entry) =>
      View(
        {
          style: {
            padding: "10px 0",
            borderBottom: "1px solid #e5e5e5",
          },
        },
        [
          Text(
            {
              style: { fontSize: "14px", fontWeight: "600", color: "#222222" },
              paragraph: true,
            },
            `${entry.date} — ${formatEntryHoliday(entry, current)}`
          ),
          entry.person
            ? Text(
                {
                  style: { fontSize: "12px", color: "#666666", marginTop: "2px" },
                  paragraph: true,
                },
                `${gettext("slava_entry_person")}: ${entry.person}`
              )
            : null,
          Button({
            label: gettext("slava_delete_button"),
            style: {
              marginTop: "6px",
              padding: "6px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              background: "#f2f2f2",
              color: "#c0392b",
            },
            onClick: () => deleteEntry(entry.id),
          }),
        ].filter(Boolean)
      )
    );

    return View(
      {
        style: {
          padding: "12px",
          fontFamily: "system-ui",
        },
      },
      [
        Section(
          { title: gettext("settings_title") },
          [
            Text({
              style: { fontSize: "14px", fontWeight: "600", margin: "8px 0" },
              paragraph: true,
            }, gettext("language_label")),
            ...LANG_OPTIONS.map((opt) =>
              Button({
                label: `${current === opt.value ? "● " : "○ "}${gettext(opt.labelKey)}`,
                style: {
                  width: "100%",
                  margin: "6px 0",
                  borderRadius: "8px",
                  fontSize: "14px",
                  background: current === opt.value ? "#2d6cdf" : "#f2f2f2",
                  color: current === opt.value ? "#ffffff" : "#222222",
                },
                onClick: () => setLanguage(opt.value),
              })
            ),
            Text({
              style: { fontSize: "12px", color: "#666666", marginTop: "10px", lineHeight: "1.4" },
              paragraph: true,
            }, gettext("language_hint")),
            Text({
              style: { fontSize: "12px", color: "#888888", marginTop: "6px" },
              paragraph: true,
            }, `${gettext("language_label")}: ${current}`),
          ]
        ),
        Section(
          {
            title: gettext("slava_section_title"),
            description: gettext("slava_hint"),
          },
          [
            TextInput({
              label: gettext("slava_day_label"),
              placeholder: gettext("slava_day_placeholder"),
              value: this.state.draftDay,
              onChange: (value) => {
                this.state.draftDay = value;
              },
            }),
            TextInput({
              label: gettext("slava_person_label"),
              placeholder: gettext("slava_person_placeholder"),
              value: this.state.draftPerson,
              onChange: (value) => {
                this.state.draftPerson = value;
              },
            }),
            Select({
              label: gettext("slava_gender_label"),
              options: [
                { name: gettext("slava_gender_f"), value: "f" },
                { name: gettext("slava_gender_m"), value: "m" },
              ],
              value: this.state.draftGender || "f",
              onChange: (value) => {
                this.state.draftGender = value === "m" ? "m" : "f";
              },
            }),
            Button({
              label: gettext("slava_add_button"),
              style: {
                width: "100%",
                margin: "10px 0",
                borderRadius: "8px",
                fontSize: "14px",
                background: "#2d6cdf",
                color: "#ffffff",
              },
              onClick: submitSlava,
            }),
            statusText
              ? Text(
                  {
                    style: {
                      fontSize: "13px",
                      fontWeight: "600",
                      color: STATUS_COLORS[status.code] || "#555555",
                      marginTop: "6px",
                      lineHeight: "1.4",
                    },
                    paragraph: true,
                  },
                  statusText
                )
              : null,
            Text({
              style: {
                fontSize: "14px",
                fontWeight: "600",
                marginTop: "16px",
                marginBottom: "6px",
                color: "#222222",
              },
              paragraph: true,
            }, gettext("slava_saved_title")),
            entries.length === 0
              ? Text({
                  style: { fontSize: "12px", color: "#888888", marginBottom: "8px" },
                  paragraph: true,
                }, gettext("slava_empty"))
              : View({}, entryViews),
          ]
        ),
      ]
    );
  },
});
