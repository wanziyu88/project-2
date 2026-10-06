import { describe, expect, it } from "vitest";
import { preservedFov } from "./cameraScale";
describe("全屏画布保持微缩模型视觉尺寸", () => {
  it.each([720, 900, 1400])(
    "1280px 宽且 %ipx 高时像素比例与原315px画布相同",
    (height) => {
      expect(
        height / Math.tan((preservedFov(1280, height) * Math.PI) / 360),
      ).toBeCloseTo(315 / Math.tan((35 * Math.PI) / 360), 8);
    },
  );
  it("窄屏限制模型尺寸而不是裁切", () => {
    expect(
      844 / Math.tan((preservedFov(390, 844) * Math.PI) / 360),
    ).toBeCloseTo(300 / Math.tan((35 * Math.PI) / 360), 8);
  });
});
