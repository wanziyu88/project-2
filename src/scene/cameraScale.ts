export function preservedFov(width: number, height: number) {
  const reference =
    width >= 1500
      ? 355
      : width <= 700
        ? Math.min(300, width * 0.8)
        : width <= 1000
          ? 330
          : width <= 1200
            ? 285
            : 315;
  return (
    (2 *
      Math.atan((Math.tan((35 * Math.PI) / 360) * height) / reference) *
      180) /
    Math.PI
  );
}
