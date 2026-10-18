import {
  smoothstep,
  rippleEnvelope,
  MAX_RIPPLE_DISPLACEMENT,
  waterHeight,
  waterMotionMask,
} from "./habitat";

export const RIPPLE_CAPACITY = 36;
export const STROKE_INTERVAL = 1 / 12;
export const RIPPLE_WIDTH = 0.44;
export const RIPPLE_SPEED = 1.1;

export type WaterPoint = [number, number];
export type WaterStroke = {
  start: WaterPoint;
  end: WaterPoint;
  strength: number;
};
export type WaterEvent = WaterStroke & { time: number };

export function strokeDisplacement(
  positionX: number,
  positionZ: number,
  time: number,
  events: readonly WaterEvent[],
) {
  let accumulated = 0;
  for (const event of events) {
    const age = time - event.time;
    const envelope =
      rippleEnvelope(age) * smoothstep(0, 0.1, age) * event.strength;
    if (!envelope) continue;
    const segmentX = event.end[0] - event.start[0];
    const segmentZ = event.end[1] - event.start[1];
    const along = Math.max(
      0,
      Math.min(
        1,
        ((positionX - event.start[0]) * segmentX +
          (positionZ - event.start[1]) * segmentZ) /
          Math.max(segmentX * segmentX + segmentZ * segmentZ, 0.000001),
      ),
    );
    const distance = Math.hypot(
      positionX - event.start[0] - along * segmentX,
      positionZ - event.start[1] - along * segmentZ,
    );
    const offset = distance - age * RIPPLE_SPEED;
    const width = RIPPLE_WIDTH + age * 0.045;
    accumulated +=
      Math.cos(offset * 9.5) *
      Math.exp((-offset * offset) / (width * width)) *
      envelope;
  }
  return (accumulated / (1 + Math.abs(accumulated))) * MAX_RIPPLE_DISPLACEMENT;
}

export function animatedWaterHeight(
  positionX: number,
  positionZ: number,
  time: number,
  events: readonly WaterEvent[],
) {
  return (
    waterHeight(positionX, positionZ) +
    strokeDisplacement(positionX, positionZ, time, events) *
      waterMotionMask(positionX, positionZ)
  );
}

export class WaterStrokeSampler {
  private previous: WaterPoint | null = null;
  private anchor: WaterPoint | null = null;
  private previousTime = 0;
  private emittedTime = 0;
  private speed = 0;

  reset(point: WaterPoint | null = null, time = 0) {
    this.previous = point;
    this.anchor = point;
    this.previousTime = time;
    this.emittedTime = time;
    this.speed = 0;
  }

  move(point: WaterPoint, time: number): WaterStroke | null {
    if (!this.previous || !this.anchor) {
      this.reset(point, time);
      return null;
    }
    const elapsed = Math.max(1 / 240, time - this.previousTime);
    const distance = Math.hypot(
      point[0] - this.previous[0],
      point[1] - this.previous[1],
    );
    const measuredSpeed = Math.min(7, distance / elapsed);
    this.speed += (measuredSpeed - this.speed) * (1 - Math.exp(-elapsed * 18));
    this.previous = point;
    this.previousTime = time;
    if (time - this.emittedTime < STROKE_INTERVAL) return null;
    return this.flush();
  }

  flush(): WaterStroke | null {
    if (
      !this.anchor ||
      !this.previous ||
      Math.hypot(
        this.previous[0] - this.anchor[0],
        this.previous[1] - this.anchor[1],
      ) < 0.015
    )
      return null;
    const stroke = {
      start: this.anchor,
      end: this.previous,
      strength: 0.35 + 0.65 * smoothstep(0.15, 4.5, this.speed),
    };
    this.anchor = this.previous;
    this.emittedTime = this.previousTime;
    return stroke;
  }
}
