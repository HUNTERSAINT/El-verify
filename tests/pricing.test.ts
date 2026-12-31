import assert from "node:assert/strict";
import { test } from "node:test";
import { sellPriceNgn } from "../src/lib/smspool";

test("numbers and rentals cost the supplier price plus 100%", () => {
  assert.equal(sellPriceNgn(10000), 20000);
  assert.equal(sellPriceNgn(1234.57), 2469.14);
});
