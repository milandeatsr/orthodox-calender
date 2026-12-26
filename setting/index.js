import { gettext } from "i18n";

const LANG_KEY = "appLanguage";

const LANG_OPTIONS = [
  { value: "sr-RS", labelKey: "language_sr" },
  { value: "auto", labelKey: "language_auto" },
  { value: "en-US", labelKey: "language_en" },
  { value: "de-DE", labelKey: "language_de" },
];

AppSettingsPage({
  build(props) {
    const current = props.settingsStorage.getItem(LANG_KEY) || "sr-RS";

    const setLanguage = (value) => {
      props.settingsStorage.setItem(LANG_KEY, value);
    };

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
      ]
    );
  },
});
