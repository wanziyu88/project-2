import { expect, it } from "vitest";
import { WaterDye } from "./WaterDye";

it("keeps dye still without a water stroke and stirs only near the drag", () => {
  const field = new WaterDye();
  const initial = field.pixels.slice();
  expect(field.step(0.05)).toBe(false);
  expect(field.pixels).toEqual(initial);
  field.stir({ start: [-1.95, 0.3], end: [-2.55, 0.4], strength: 1 });
  field.step(0.2);
  const wake = field.pixels.slice();
  expect(wake.some((v, i) => Math.abs(v - initial[i]) > 15)).toBe(true);
  expect(
    wake.every((v, i) => i % field.width < field.width / 2 || v === initial[i]),
  ).toBe(true);
  const total = (pixels: Uint8Array) => pixels.reduce((sum, x) => sum + x, 0);
  expect(Math.abs(total(wake) - total(initial))).toBeLessThan(100);
  field.step(0.3);
  expect(field.pixels).not.toEqual(wake);
  field.step(9);
  expect(field.pixels).toEqual(initial);
});
