export interface ScheduleFormatContext {
  modalText: string;
  documentLanguage: string;
  navigatorLanguage: string;
}

export function resolveLinkedInDateLocale(context: ScheduleFormatContext): string {
  const modalText = context.modalText.toLowerCase();

  if (modalText.includes("dd/mm/aaaa") || modalText.includes("dd/mm/yyyy")) {
    return "es-AR";
  }

  if (modalText.includes("mm/dd/yyyy") || modalText.includes("mm/dd/aaaa")) {
    return "en-US";
  }

  if (isSpanishSchedulingModal(modalText)) {
    return "es-AR";
  }

  if (context.documentLanguage.toLowerCase().startsWith("es")) {
    return "es-AR";
  }

  if (context.navigatorLanguage.toLowerCase().startsWith("es")) {
    return "es-AR";
  }

  return "en-US";
}

function isSpanishSchedulingModal(modalText: string): boolean {
  const spanishSignals = [
    "programar publicación",
    "fecha",
    "hora",
    "volver",
    "siguiente",
    "publicaciones programadas",
    "hora estándar"
  ];

  return spanishSignals.filter((signal) => modalText.includes(signal)).length >= 2;
}

export function formatLinkedInScheduleDate(publishAt: string, timezone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: timezone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(new Date(publishAt));
}

export function formatLinkedInScheduleTime(publishAt: string, timezone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: locale.toLowerCase().startsWith("en")
  }).format(new Date(publishAt));
}
