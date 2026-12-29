import test from "node:test";
import assert from "node:assert/strict";
import { SUPPORTED_CURRENCIES, formatMoney, isSupportedCurrency } from "../src/lib/money";

test("only the currencies actually enabled for funding are advertised", () => {
  assert.deepEqual(SUPPORTED_CURRENCIES, ["NGN"]);
  assert.equal(isSupportedCurrency("NGN"), true);
  assert.equal(isSupportedCurrency("CAD"), false);
});

test("currency formatting is stable for valid values", () => {
  assert.match(formatMoney(1500, "NGN"), /1,500/);
  assert.match(formatMoney(12.5, "USD"), /12\.50/);
});

test("invalid currency codes fall back to an explicit currency label", () => {
  const formatted = formatMoney(12, "BAD");
  assert.ok(formatted.startsWith("BAD"));
  assert.ok(formatted.endsWith("12.00"));
});
