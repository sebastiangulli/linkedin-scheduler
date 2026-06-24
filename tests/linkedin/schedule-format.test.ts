import { describe, expect, it } from "vitest";
import {
  formatLinkedInScheduleDate,
  formatLinkedInScheduleTime,
  resolveLinkedInDateLocale
} from "../../src/linkedin/schedule-format.js";

describe("resolveLinkedInDateLocale", () => {
  it("uses Spanish date format when LinkedIn modal asks for dd/mm/aaaa", () => {
    const locale = resolveLinkedInDateLocale({
      modalText: "Usa el formato dd/mm/aaaa para indicar la fecha.",
      documentLanguage: "en-US",
      navigatorLanguage: "en-US"
    });

    expect(locale).toBe("es-AR");
  });

  it("uses Spanish date format before validation text appears in the modal", () => {
    const locale = resolveLinkedInDateLocale({
      modalText: [
        "Programar publicación",
        "lun, 18 may, 23:30 hora estándar de Argentina, en función de tu ubicación",
        "Fecha",
        "Hora",
        "Ver todas las publicaciones programadas",
        "Volver",
        "Siguiente"
      ].join("\n"),
      documentLanguage: "en-US",
      navigatorLanguage: "en-US"
    });

    expect(locale).toBe("es-AR");
  });

  it("falls back to English date format for English LinkedIn", () => {
    const locale = resolveLinkedInDateLocale({
      modalText: "Use the format mm/dd/yyyy to enter the date.",
      documentLanguage: "en-US",
      navigatorLanguage: "en-US"
    });

    expect(locale).toBe("en-US");
  });
});

describe("LinkedIn schedule formatting", () => {
  it("formats Spanish LinkedIn dates as day/month/year", () => {
    const date = formatLinkedInScheduleDate("2026-05-23T23:15:00-03:00", "America/Argentina/Buenos_Aires", "es-AR");

    expect(date).toBe("23/05/2026");
  });

  it("formats Spanish LinkedIn time in 24-hour format", () => {
    const time = formatLinkedInScheduleTime("2026-05-23T23:15:00-03:00", "America/Argentina/Buenos_Aires", "es-AR");

    expect(time).toBe("23:15");
  });
});
