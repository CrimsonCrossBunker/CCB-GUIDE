import makeI18n from "gettext.js";
import { expect, test } from "vitest";

import {
  CddaData,
  i18n,
  loadLocaleCatalog,
  normalizePluralCatalogEntries,
  singular,
  singularName,
} from "./data";

test("normalizes collapsed one-form plural translations", () => {
  const data = new CddaData([
    {
      type: "ITEM",
      abstract: "ammo_base",
      name: { str_sp: ".22 LR" },
    },
    {
      type: "ITEM",
      id: "22_lr",
      "copy-from": "ammo_base",
    },
  ]);
  const malformedCatalog = {
    "": {
      language: "zh_CN",
      "plural-forms": "nplurals=1; plural=0;",
    },
    ".22 LR": ".22 LR 弹",
    "ordinary singular message": "普通单数消息",
  };

  const normalized = normalizePluralCatalogEntries(malformedCatalog, data);

  expect(normalized[".22 LR"]).toEqual([".22 LR 弹"]);
  expect(normalized["ordinary singular message"]).toBe("普通单数消息");
  expect(malformedCatalog[".22 LR"]).toBe(".22 LR 弹");

  const gettext = makeI18n();
  gettext.loadJSON(normalized);
  gettext.setLocale("zh_CN");
  expect(gettext.dcnpgettext(undefined, undefined, ".22 LR", ".22 LR", 1)).toBe(
    ".22 LR 弹",
  );
});

test("keeps correctly generated plural arrays unchanged", () => {
  const data = new CddaData([
    {
      type: "ITEM",
      id: "22_lr",
      name: { str_sp: ".22 LR" },
    },
  ]);
  const translation = [".22 LR 弹"];
  const normalized = normalizePluralCatalogEntries(
    {
      "": {
        language: "zh_CN",
        "plural-forms": "nplurals=1; plural=0;",
      },
      ".22 LR": translation,
    },
    data,
  );

  expect(normalized[".22 LR"]).toBe(translation);
});

test("preserves positional printf placeholders (%1$s) and msgctxt in translate()", () => {
  expect(singular("The tip of the %1$s has been bent.")).toBe(
    "The tip of the %1$s has been bent.",
  );

  i18n.loadJSON({
    "": {
      language: "zh_CN",
      "plural-forms": "nplurals=1; plural=0;",
    },
    "clean water": ["净水"],
    "weapon\u0004pike": ["长矛"],
    "The tip of the %1$s has been bent.": "%1$s的尖端弯了。",
  });
  i18n.setLocale("zh_CN");
  try {
    expect(
      singularName({
        type: "ITEM",
        id: "water_clean",
        name: { str_sp: "clean water" },
      }),
    ).toBe("净水");
    expect(
      singularName({
        type: "ITEM",
        id: "pike",
        name: { ctxt: "weapon", str: "pike", str_pl: "pikes" },
      }),
    ).toBe("长矛");
    expect(singular("The tip of the %1$s has been bent.")).toBe(
      "%1$s的尖端弯了。",
    );
  } finally {
    i18n.setLocale("en");
  }
});

test.each(["zh_CN", "zh_TW"])(
  "registers generic 'zh' plural-forms under active %s locale",
  (locale) => {
    const gettext = makeI18n();
    const catalog = {
      "": {
        language: "zh",
        "plural-forms": "nplurals=1; plural=0;",
      },
      "ornate leather gloves (pair)": ["华丽皮革手套（一对）"],
    };
    const pinyin = {
      "": {
        language: "zh",
        "plural-forms": "nplurals=1; plural=0;",
      },
      "ornate leather gloves (pair)": ["huali pige shoutao"],
    };

    loadLocaleCatalog(gettext, locale, catalog);
    loadLocaleCatalog(gettext, locale, pinyin, "pinyin");
    gettext.setLocale(locale);

    expect(
      gettext.dcnpgettext(
        undefined,
        undefined,
        "ornate leather gloves (pair)",
        "ornate leather gloves (pair)",
        2,
      ),
    ).toBe("华丽皮革手套（一对）");
    expect(
      gettext.dcnpgettext(
        "pinyin",
        undefined,
        "ornate leather gloves (pair)",
        "ornate leather gloves (pair)",
        2,
      ),
    ).toBe("huali pige shoutao");
  },
);
