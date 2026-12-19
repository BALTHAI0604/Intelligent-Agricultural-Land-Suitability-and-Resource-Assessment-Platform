/** Shared display helpers used across pages. */

export const CATEGORY_META = {
  S1: { color: "#1f7a45", bg: "bg-leaf-100", text: "text-leaf-700", labelKey: "map.highlySuitable" },
  S2: { color: "#6a9e3f", bg: "bg-lime-100", text: "text-lime-700", labelKey: "map.moderatelySuitable" },
  S3: { color: "#d0872c", bg: "bg-amber-100", text: "text-amber-800", labelKey: "map.marginallySuitable" },
  N: { color: "#b34034", bg: "bg-red-100", text: "text-red-700", labelKey: "map.notSuitable" },
};

export function categoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.N;
}

export function scoreColor(score) {
  if (score >= 80) return "#1f7a45";
  if (score >= 65) return "#6a9e3f";
  if (score >= 50) return "#d0872c";
  return "#b34034";
}

export function formatDate(value, locale = "en-IN") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(value, locale = "en-IN") {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function localeFor(lang) {
  return lang === "ta" ? "ta-IN" : "en-IN";
}

/** Pick the Tamil or English field from a bilingual object. */
export function pickLang(obj, lang, enKey = "en", taKey = "ta") {
  if (!obj) return "";
  return obj[lang === "ta" ? taKey : enKey] || obj[enKey] || "";
}

/** Accepts newer bilingual objects and older plain-string records. */
export function localizedText(value, lang) {
  if (typeof value === "string") return value;
  return pickLang(value, lang);
}

export function percent(value, digits = 0) {
  const num = Number(value);
  if (Number.isNaN(num)) return "—";
  return `${num.toFixed(digits)}%`;
}

export function clampNumber(value, min, max) {
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return Math.min(max, Math.max(min, num));
}

export function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/** Canonical option values are stored in PostgreSQL; translate them for display only. */
const OPTION_TRANSLATIONS = {
  soilType: {
    "Red loam": "சிவப்பு மண்",
    "Black cotton soil": "கருப்பு பருத்தி மண்",
    Alluvial: "வண்டல் மண்",
    "Sandy loam": "மணல் கலந்த மண்",
    "Clay loam": "களிமண் கலந்த மண்",
    Sandy: "மணல் மண்",
    Laterite: "லேட்டரைட் மண்",
    Saline: "உப்பு மண்",
  },
  irrigationSource: {
    Borewell: "ஆழ்கிணறு",
    "Open well": "திறந்த கிணறு",
    River: "ஆறு",
    Canal: "கால்வாய்",
    Rainwater: "மழைநீர்",
    "Farm pond": "பண்ணைக் குளம்",
  },
  irrigationMethod: {
    drip: "சொட்டு நீர் பாசனம்",
    sprinkler: "தெளிப்பு நீர் பாசனம்",
    flood: "வெள்ளப் பாசனம்",
    rainfed: "மழை சார்ந்த",
    unknown: "தெரியவில்லை",
  },
  areaUnit: {
    acres: "ஏக்கர்",
    hectares: "ஹெக்டேர்",
    cents: "சென்ட்",
  },
  risk: {
    low: "குறைவு",
    moderate: "நடுத்தரம்",
    high: "அதிகம்",
    severe: "மிக அதிகம்",
  },
};

/** Returns the Tamil label for a canonical value; English values are unchanged. */
export function translateOption(value, lang, group) {
  if (!value) return "";
  if (lang !== "ta") return value;
  return OPTION_TRANSLATIONS[group]?.[value] || value;
}

/** Backend weather sources are canonical values; display them from locales. */
export function weatherSourceLabel(source, t) {
  if (!source) return "";
  return String(source).toLowerCase().startsWith("open-meteo")
    ? t("climate.sourceOpenMeteo")
    : t("climate.sourceManual");
}
