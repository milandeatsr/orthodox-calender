import * as hmUI from "@zos/ui";
import { log as Logger, px } from "@zos/utils";
import { BasePage } from "@zeppos/zml/base-page";
import { getString, formatTodayDate } from "./locale";
import {
  getDeviceLangCode,
  isFastDay,
  combineTodayHolidays,
  getTodaySlavaHolidays,
  formatHolidays,
  formatHolidayDescription,
  formatNextHoliday,
  formatSlavaReminder,
  requestCalendarData,
} from "../utils/calendar";

const logger = Logger.getLogger("orthodox-calendar");

Page(
  BasePage({
    state: {
      dateWidget: null,
      statusWidget: null,
      nextHolidayWidget: null, // next upcoming feast when today has none
      descriptionWidget: null, // placeholder for the future API feast description
      slavaWidget: null,
      titleWidget: null,
      lang: "sr-RS",
      deviceLangCode: undefined,
      isFastDay: false,
      statusKey: "loading",
      result: null, // full calendar response for looking up the next feast
      holidays: null, // raw holidays array for current day
      slavaEntries: null,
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
      this.state.isFastDay = isFastDay();
      const t = (key) => getString(key, this.state.lang);

      this.state.dateWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(40),
        y: px(40),
        w: px(400),
        h: px(40),
        color: 0xdddddd,
        text_size: px(24),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text: formatTodayDate(this.state.lang, this.state.deviceLangCode),
      });

      this.state.titleWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(20),
        y: px(84),
        w: px(440),
        h: px(40),
        color: 0xaaaaaa,
        text_size: px(30),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text: this.state.isFastDay ? t("fast_day") : t("non_fast_day"),
      });

      this.state.statusWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(32),
        y: px(120),
        w: px(416),
        h: px(94),
        color: 0xffffff,
        text_size: px(28),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP,
        text: t(this.state.statusKey),
      });

      this.state.nextHolidayWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(40),
        y: px(216),
        w: px(400),
        h: px(44),
        color: 0xdddddd,
        text_size: px(20),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP,
        text: "",
      });

      // Reserved for the short feast description once the API provides it.
      this.state.descriptionWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(40),
        y: px(260),
        w: px(400),
        h: px(40),
        color: 0xbbbbbb,
        text_size: px(18),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP,
        text: "",
      });

      this.state.slavaWidget = hmUI.createWidget(hmUI.widget.TEXT, {
        x: px(40),
        y: px(300),
        w: px(400),
        h: px(30),
        color: 0xffd27a,
        text_size: px(18),
        align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V,
        text_style: hmUI.text_style.WRAP,
        text: "",
      });

      if (this.state.isFastDay) {
        hmUI.createWidget(hmUI.widget.IMG, {
          x: px(112),
          y: px(336),
          w: px(104),
          h: px(104),
          src: "wineandbread.png",
        });

        hmUI.createWidget(hmUI.widget.IMG, {
          x: px(252),
          y: px(336),
          w: px(104),
          h: px(104),
          src: "fish.png",
        });
      } else {
        hmUI.createWidget(hmUI.widget.IMG, {
          x: px(188),
          y: px(336),
          w: px(104),
          h: px(104),
          src: "fried-chicken.png",
        });
      }

      this.fetchData();
    },

    renderStatus() {
      const t = (key) => getString(key, this.state.lang);
      if (!this.state.statusWidget) return;

      if (this.state.nextHolidayWidget) {
        const next =
          this.state.statusKey === "no_holiday"
            ? formatNextHoliday(
                this.state.result,
                this.state.slavaEntries,
                this.state.lang,
                this.state.deviceLangCode
              )
            : "";
        this.state.nextHolidayWidget.setProperty(hmUI.prop.TEXT, next);
      }

      if (this.state.descriptionWidget) {
        this.state.descriptionWidget.setProperty(
          hmUI.prop.TEXT,
          formatHolidayDescription(
            this.state.holidays,
            this.state.lang,
            this.state.deviceLangCode
          )
        );
      }

      if (this.state.slavaWidget) {
        this.state.slavaWidget.setProperty(
          hmUI.prop.TEXT,
          formatSlavaReminder(this.state.slavaEntries, this.state.lang)
        );
      }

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
      if (this.state.dateWidget) {
        this.state.dateWidget.setProperty(
          hmUI.prop.TEXT,
          formatTodayDate(this.state.lang, this.state.deviceLangCode)
        );
      }
      if (this.state.titleWidget) {
        this.state.titleWidget.setProperty(
          hmUI.prop.TEXT,
          this.state.isFastDay ? t("fast_day") : t("non_fast_day")
        );
      }
      this.renderStatus();
    },

    fetchData() {
      requestCalendarData()
        .then((data) => {
          logger.log("receive data");

          const { result, lang, error, slava } = data || {};
          this.state.slavaEntries = slava;
          this.state.result = error || (result && result.error) ? null : result;
          if (lang && lang !== this.state.lang) {
            this.state.lang = lang;
          }

          if (error || (result && result.error)) {
            const msg = error || result.error;
            logger.log("side error: " + String(msg));
            // Saved Slava entries are still useful when the API is unavailable.
            const slavaHolidays = getTodaySlavaHolidays(slava);
            if (slavaHolidays.length > 0) {
              this.state.holidays = slavaHolidays;
              this.state.statusKey = null;
            } else {
              this.state.holidays = null;
              this.state.statusKey = "error_loading";
            }
            this.applyLanguage();
            return;
          }

          const holidays = combineTodayHolidays(result, slava);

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
          this.state.result = null;
          this.state.holidays = null;
          this.state.statusKey = "error_loading";
          this.applyLanguage();
        });
    },
  })
);
