import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLatLng, roundCoordinate } from "./geo.ts";

test("accepts numbers and numeric strings, including the range limits", () => {
  assert.deepEqual(parseLatLng(-7.98, 112.63), [-7.98, 112.63]);
  assert.deepEqual(parseLatLng("-7.98", " 112.63 "), [-7.98, 112.63]);
  assert.deepEqual(parseLatLng(-90, 180), [-90, 180]);
  assert.deepEqual(parseLatLng(0, 0), [0, 0]);
});

test("rejects missing, non-numeric, and out-of-range values", () => {
  for (const bad of [null, undefined, "", "  ", "abc", "-", NaN, Infinity, true, []]) {
    assert.equal(parseLatLng(bad, 112), null);
    assert.equal(parseLatLng(-7, bad), null);
  }
  assert.equal(parseLatLng(90.1, 0), null);
  assert.equal(parseLatLng(0, -180.1), null);
});

test("rounds to the database precision", () => {
  assert.equal(roundCoordinate(-7.123456789), -7.1234568);
});
