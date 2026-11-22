import { expect, test } from "bun:test";
import { UNITS, convert } from "./convert";

test("the factors are the international definitions", () => {
  expect(convert(1, "mi", "m")).toBe(1609.344);
  expect(convert(1, "ft", "m")).toBe(0.3048);
  expect(convert(1, "km", "m")).toBe(1000);
});

test("every ordered pair of units round-trips within 1e-9", () => {
  for (const a of UNITS) for (const b of UNITS) {
    expect(Math.abs(convert(convert(123.456, a, b), b, a) - 123.456)).toBeLessThan(1e-9);
  }
});

test("an unknown unit is refused with the approved message", () => {
  expect(() => convert(5, "km", "parsec")).toThrow("unknown unit: parsec (use m, km, mi or ft)");
});
