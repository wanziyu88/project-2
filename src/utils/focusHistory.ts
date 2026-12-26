export type FocusMode = "up" | "down";

export type FocusRecord = {
  id: string;
  title: string;
  mode: FocusMode;
  elapsedMs: number;
  finishedAt: number;
  note: string;
};

export const focusHistoryKey = "gt-forest-focus-history";

export function readFocusHistory(): FocusRecord[] {
  const parsed: unknown = JSON.parse(localStorage.getItem(focusHistoryKey) ?? "[]");
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is FocusRecord =>
      item &&
      typeof item.id === "string" &&
      typeof item.title === "string" &&
      Number.isFinite(item.elapsedMs) &&
      Number.isFinite(item.finishedAt) &&
      typeof item.note === "string",
  );
}

