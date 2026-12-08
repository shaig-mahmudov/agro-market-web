import test from "node:test";
import assert from "node:assert/strict";
import {
  categoryForSearch,
  normalizeSearchText,
  translateRegionQueryToApi,
  translateSearchQueryToApi,
} from "./search.ts";
import {
  localizeFarmName,
  localizeGrade,
  localizeModerationNote,
  localizePackaging,
  localizeProductTitle,
  localizeRegion,
  localizeReviewComment,
} from "./localize.ts";

test("normalizeSearchText handles Azerbaijani letters and Turkic I", () => {
  assert.equal(normalizeSearchText("İspanaq"), "ispanaq");
  assert.equal(normalizeSearchText("Göyərti"), "goyerti");
  assert.equal(normalizeSearchText("Çəhrayı  Pomidor"), "cehrayi pomidor");
  assert.equal(normalizeSearchText("SOĞANLAR"), "soganlar");
  assert.equal(normalizeSearchText("Şüyüd"), "suyud");
});

test("categoryForSearch matches both English and Azerbaijani category names", () => {
  assert.equal(categoryForSearch("Tomatoes"), "Tomatoes");
  assert.equal(categoryForSearch("tomato"), "Tomatoes");
  assert.equal(categoryForSearch("Pomidor"), "Tomatoes");
  assert.equal(categoryForSearch("pomidorlar"), "Tomatoes");
  assert.equal(categoryForSearch("Xiyar"), "Cucumbers");
  assert.equal(categoryForSearch("Kartof"), "Potatoes");
  assert.equal(categoryForSearch("Göyərti"), "Greens");
  assert.equal(categoryForSearch("goyerti"), "Greens");
  assert.equal(categoryForSearch("Meyvə"), "Fruits");
  assert.equal(categoryForSearch("Meyvələr"), "Fruits");
  assert.equal(categoryForSearch("Soğan"), "Onions");
  assert.equal(categoryForSearch("sogan"), "Onions");
  assert.equal(categoryForSearch("unknown"), undefined);
});

test("translateSearchQueryToApi maps Azerbaijani produce, attributes, and phrases", () => {
  assert.equal(translateSearchQueryToApi("pomidor"), "tomato");
  assert.equal(translateSearchQueryToApi("Pomidorlar"), "tomato");
  assert.equal(translateSearchQueryToApi("pomid"), "tomato");
  assert.equal(translateSearchQueryToApi("xiyar"), "cucumber");
  assert.equal(translateSearchQueryToApi("kartof"), "potato");
  assert.equal(translateSearchQueryToApi("göyərti"), "greens");
  assert.equal(translateSearchQueryToApi("meyvələr"), "fruit");
  assert.equal(translateSearchQueryToApi("soğan"), "onion");
  assert.equal(translateSearchQueryToApi("badımcan"), "eggplant");
  assert.equal(translateSearchQueryToApi("naringi"), "mandarin");
  assert.equal(translateSearchQueryToApi("nar"), "pomegranate");
  assert.equal(translateSearchQueryToApi("narı"), "pomegranate");
  assert.equal(translateSearchQueryToApi("çəhrayı pomidor"), "pink tomato");
  assert.equal(translateSearchQueryToApi("quba alması"), "guba apple");
  assert.equal(translateSearchQueryToApi("yunan qabağı"), "zucchini");
  assert.equal(translateSearchQueryToApi("şirin bibər"), "bell pepper");
  assert.equal(translateSearchQueryToApi("Əliyev"), "Əliyev");
});

test("translateRegionQueryToApi maps Azerbaijani region names", () => {
  assert.equal(translateRegionQueryToApi("Quba"), "guba");
  assert.equal(translateRegionQueryToApi("Zirə"), "zira");
  assert.equal(translateRegionQueryToApi("Lənkəran"), "lankaran");
  assert.equal(translateRegionQueryToApi("Abşeron"), "absheron");
  assert.equal(translateRegionQueryToApi("Bakı"), "baku");
  assert.equal(translateRegionQueryToApi("Guba-Khachmaz"), "Guba Khachmaz");
});

test("translateSearchQueryToApi and translateRegionQueryToApi tolerate typos in EN and AZ", () => {
  assert.equal(translateSearchQueryToApi("ptato"), "potato");
  assert.equal(translateSearchQueryToApi("ccmber"), "cucumber");
  assert.equal(translateSearchQueryToApi("cucmber"), "cucumber");
  assert.equal(translateSearchQueryToApi("tomto"), "tomato");
  assert.equal(translateSearchQueryToApi("pamidor"), "tomato");
  assert.equal(translateSearchQueryToApi("pomdr"), "tomato");
  assert.equal(translateSearchQueryToApi("xyar"), "cucumber");
  assert.equal(translateSearchQueryToApi("krtfo"), "potato");
  assert.equal(translateSearchQueryToApi("sogn"), "onion");
  assert.equal(translateSearchQueryToApi("goyrt"), "greens");
  assert.equal(translateSearchQueryToApi("badmcan"), "eggplant");
  assert.equal(translateSearchQueryToApi("narngi"), "mandarin");
  assert.equal(translateRegionQueryToApi("lenkrn"), "lankaran");
  assert.equal(translateRegionQueryToApi("qubaa"), "guba");
  assert.equal(translateRegionQueryToApi("abshrn"), "absheron");
});

test("localize helpers translate product titles, farms, regions, grades, and packaging to Azerbaijani", () => {
  assert.equal(
    localizeProductTitle("Zira Crispy Baby Cucumbers", "az"),
    "Zirə Xırçıltılı Körpə Xiyarları"
  );
  assert.equal(
    localizeProductTitle("Khachmaz Agria Roasting Potatoes", "az"),
    "Xaçmaz Qızartmalıq Aqria Kartofları"
  );
  assert.equal(
    localizeProductTitle("Zira Crispy Baby Cucumbers", "en"),
    "Zira Crispy Baby Cucumbers"
  );
  assert.equal(localizeFarmName("Zira Eco Greenhouses", "az"), "Zirə Eko İstixanaları");
  assert.equal(localizeRegion("Guba-Khachmaz", "az"), "Quba-Xaçmaz");
  assert.equal(localizeGrade("Grade A (Extra)", "az"), "A Sort (Ekstra)");
  assert.equal(localizePackaging("15 kg wooden crate", "az"), "15 kq taxta yeşik");
  assert.equal(
    localizeReviewComment(
      "Dawn-harvested tomatoes arrived crisp and uniform in weight. Excellent crate packaging for kitchen prep.",
      "az"
    ),
    "Sübh tezdən yığılmış pomidorlar təzə, xırçıltılı və çəkisi tam uyğun gəldi. Mətbəx hazırlığı üçün yeşik qablaşdırması əla idi."
  );
  assert.equal(
    localizeModerationNote("Review burst detected (3 reviews within 30 minutes).", "az"),
    "Qısa müddətdə çoxsaylı rəy aşkarlandı (30 dəqiqə ərzində 3 rəy)."
  );
});
