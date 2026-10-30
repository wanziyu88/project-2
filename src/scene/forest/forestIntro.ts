import { hash } from "./forestState";
export type IntroUnit = {
  id: string;
  task: string;
  x: number;
  ground: boolean;
};
export function introSchedule(units: IntroUnit[]) {
  const result = new Map<string, number>();
  const lo = Math.min(...units.map((u) => u.x)),
    hi = Math.max(...units.map((u) => u.x));
  for (const u of units) {
    const band = Math.min(
      7,
      Math.floor(((u.x - lo) / Math.max(0.001, hi - lo)) * 8),
    );
    result.set(u.id, band * 0.15 + ((hash(u.id) % 1000) / 1000) * 0.1);
  }
  for (const u of units) {
    if (!u.ground)
      result.set(
        u.id,
        Math.max(
          result.get(u.id)!,
          (result.get(`${u.task}/ground`) ?? 0) + 0.1,
        ),
      );
  }
  return result;
}
