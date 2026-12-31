import assert from "node:assert/strict";
import { test } from "node:test";
import { rentalPriceNgn } from "../src/lib/smspool";

test("rentals cost the supplier price plus 50%", () => {
  assert.equal(rentalPriceNgn(10000), 15000);
  assert.equal(rentalPriceNgn(1234.57), 1851.86);
});
