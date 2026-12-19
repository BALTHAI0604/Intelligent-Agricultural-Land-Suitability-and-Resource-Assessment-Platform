import { describe, expect, it, afterAll } from "vitest";

import i18n from "../i18n";
import en from "../locales/en.json";
import ta from "../locales/ta.json";

function flatten(value, prefix = "", out = {}) {
  for (const key of Object.keys(value)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (value[key] && typeof value[key] === "object") {
      flatten(value[key], next, out);
    } else {
      out[next] = value[key];
    }
  }
  return out;
}

const flatEn = flatten(en);
const flatTa = flatten(ta);

describe("translations", () => {
  afterAll(async () => {
    await i18n.changeLanguage("ta");
  });

  it("has exactly the same translation keys in English and Tamil", () => {
    expect(Object.keys(flatTa).sort()).toEqual(Object.keys(flatEn).sort());
  });

  it("has no empty translation strings", () => {
    for (const [key, value] of Object.entries(flatEn)) {
      expect(typeof value, `en.${key} should be a string`).toBe("string");
      expect(value.trim(), `en.${key} should not be empty`).not.toBe("");
    }
    for (const [key, value] of Object.entries(flatTa)) {
      expect(typeof value, `ta.${key} should be a string`).toBe("string");
      expect(value.trim(), `ta.${key} should not be empty`).not.toBe("");
    }
  });

  it("switches between Tamil and English instantly", async () => {
    await i18n.changeLanguage("ta");
    expect(i18n.t("nav.home")).toBe(ta.nav.home);
    await i18n.changeLanguage("en");
    expect(i18n.t("nav.home")).toBe(en.nav.home);
  });

  it("resolves the project title through both languages", async () => {
    await i18n.changeLanguage("en");
    expect(i18n.t("brand.short")).toBe(en.brand.short);
    await i18n.changeLanguage("ta");
    expect(i18n.t("brand.short")).toBe(ta.brand.short);
  });
});
