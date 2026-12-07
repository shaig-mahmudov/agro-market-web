import test from "node:test";
import assert from "node:assert/strict";
import {
  categoryForSearch,
  normalizeSearchText,
  translateRegionQueryToApi,
  translateSearchQueryToApi,
} from "./search.ts";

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
