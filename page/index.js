import * as hmUI from "@zos/ui";
import { log as Logger } from "@zos/utils";
import { getLanguage } from "@zos/i18n";
import { BasePage } from "@zeppos/zml/base-page";
import { getString, pickLocalizedName } from "./locale";

const logger = Logger.getLogger("orthodox-calendar");

function getDeviceLangCode() {
  try {
    if (typeof getLanguage === "function") {
      return getLanguage();
    }
  } catch (_e) {
    // ignore
  }
  return undefined;
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatHolidays(holidays, lang, deviceLangCode) {
  return holidays
    .map((h) => {
      const name = pickLocalizedName(h.naziv, lang, deviceLangCode) || h.id || "";
      const meta = [h.rang, h.kategorija].filter(Boolean).join(" • ");
      return meta ? `${name}\n${meta}` : name;
    })
    .filter(Boolean)
    .join("\n\n");
}

Page(
  BasePage({
    state: {
      statusWidget: null,
      titleWidget: null,
      lang: "auto",
      deviceLangCode: undefined,
      isFastDay: false,
      statusKey: "loading",
      holidays: null, // raw holidays array for current day
    },

    onInit(params) {
      try {
        const p = typeof params === "string" ? JSON.parse(params) : params || {};
        if (p.lang) this.state.lang = p.lang;
      } catch (_e) {
        // ignore invalid params
      }
      this.state.deviceLangCode = getDeviceLangCode();
    },

    build() {
      const dayOfWeek = new Date().getDay(); // 0 (Sun) - 6 (Sat)
      this.state.isFastDay = dayOfWeek === 3 || dayOfWeek === 5; // Wed/Fri
      const t = (key) => getString(key, this.state.lang);

      this.state.titleWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: 20,
        y: 24,
        w: 440,
        h: 48,
        color: 0xaaaaaa,
        text_size: 32,
        align_h: hmUI.align.CENTER_H,
        text: this.state.isFastDay ? t("fast_day") : t("non_fast_day"),
      });

      this.state.statusWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: 24,
        y: 80,
        w: 432,
        h: 210,
        color: 0xffffff,
        text_size: 36,
        align_h: hmUI.align.CENTER_H,
        text_style: hmUI.text_style.WRAP,
        text: t(this.state.statusKey),
      });

      if (this.state.isFastDay) {
        hmUI.createWidget(hmUI.widget.IMG, {
          x: 70,
          y: 300,
          w: 140,
          h: 140,
          src: "wineandbread.png",
        });

        hmUI.createWidget(hmUI.widget.IMG, {
          x: 270,
          y: 300,
          w: 140,
          h: 140,
          src: "fish.png",
        });
      } else {
        hmUI.createWidget(hmUI.widget.IMG, {
          x: 170,
          y: 300,
          w: 140,
          h: 140,
          src: "fried-chicken.png",
        });
      }

      this.fetchData();
    },

    renderStatus() {
      const t = (key) => getString(key, this.state.lang);
      if (!this.state.statusWidget) return;

      if (Array.isArray(this.state.holidays) && this.state.holidays.length > 0) {
        const text = formatHolidays(
          this.state.holidays,
          this.state.lang,
          this.state.deviceLangCode
        );
        this.state.statusWidget.setProperty(hmUI.prop.TEXT, text);
        return;
      }

      this.state.statusWidget.setProperty(hmUI.prop.TEXT, t(this.state.statusKey || "no_holiday"));
    },

    applyLanguage() {
      const t = (key) => getString(key, this.state.lang);
      if (this.state.titleWidget) {
        this.state.titleWidget.setProperty(
          hmUI.prop.TEXT,
          this.state.isFastDay ? t("fast_day") : t("non_fast_day")
        );
      }
      this.renderStatus();
    },

    fetchData() {
      this.request({
        method: "GET_DATA",
      })
        .then((data) => {
          logger.log("receive data");

          const { result, lang, error } = data || {};
          if (lang && lang !== this.state.lang) {
            this.state.lang = lang;
          }

          if (error || (result && result.error)) {
            const msg = error || result.error;
            logger.log("side error: " + String(msg));
            this.state.holidays = null;
            this.state.statusKey = "error_loading";
            this.applyLanguage();
            return;
          }

          const today = getTodayISO();
          const days = result && Array.isArray(result.dani) ? result.dani : [];
          const todayEntry = days.find((d) => d && d.gregorijanski_datum === today);
          const holidays =
            todayEntry && Array.isArray(todayEntry.praznici) ? todayEntry.praznici : [];

          if (holidays.length > 0) {
            this.state.holidays = holidays;
            this.state.statusKey = null;
          } else {
            this.state.holidays = null;
            this.state.statusKey = "no_holiday";
          }

          this.applyLanguage();
        })
        .catch((error) => {
          logger.log("request error: " + String(error));
          this.state.holidays = null;
          this.state.statusKey = "error_loading";
          this.applyLanguage();
        });
    },
  })
);
