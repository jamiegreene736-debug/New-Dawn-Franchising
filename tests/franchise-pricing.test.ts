import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BROKER_COMMISSION_TERMS, BROKER_PERCENT, COMBINED_PRICE, INITIAL_FEE,
  RENTAL_CONTRACT_PRICE, RENTAL_PRICE, STARTUP_RESERVE,
} from "../shared/franchise-pricing";

test("New broker commissions use the full sale price and exclude startup cash", () => {
  assert.equal(RENTAL_CONTRACT_PRICE, 26_000);
  assert.equal(INITIAL_FEE, 35_000);
  assert.equal(RENTAL_PRICE, 295_000);
  assert.equal(COMBINED_PRICE, 1_035_000);
  assert.equal(COMBINED_PRICE + STARTUP_RESERVE, 1_085_000);
  assert.equal(RENTAL_PRICE * BROKER_PERCENT / 100, 29_500);
  assert.equal(COMBINED_PRICE * BROKER_PERCENT / 100, 103_500);
  assert.match(BROKER_COMMISSION_TERMS, /10% of the gross sale price/);
});

test("Rental pricing is consistent in every property management locale", () => {
  for (const lang of ["en","es","fr","tr","zh","ko","ja"]) {
    const source = readFileSync(new URL(`../client/src/i18n/pages/property-management/${lang}.ts`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /225,000/);
    const terms = source.split("coversBody:")[1].split("\n")[0].replace(/[, ]/g, "");
    for (const amount of [RENTAL_CONTRACT_PRICE, INITIAL_FEE, RENTAL_PRICE]) {
      assert.ok(terms.includes(String(amount)), lang + " missing " + amount);
    }
  }
});
