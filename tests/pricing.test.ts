import assert from "node:assert/strict";
import { test } from "node:test";
import { rentalPriceNgn, sellPriceNgn } from "../src/lib/smspool";

test("one-time numbers cost the supplier price plus 100%", () => {
  assert.equal(sellPriceNgn(10000), 20000);
  assert.equal(sellPriceNgn(1234.57), 2469.14);
});

test("rentals cost the supplier price plus 50%", () => {
  assert.equal(rentalPriceNgn(10000), 15000);
  assert.equal(rentalPriceNgn(1234.57), 1851.86);
});
