/** Local-date helpers. All study days are local calendar days (YYYY-MM-DD). */
export function dayKey(d: Date | number = new Date()): string {
  const date = typeof d === "number" ? new Date(d) : d;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

/** Returns the last `n` day keys ending today, oldest first. */
export function lastDays(n: number, end: Date = new Date()): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(addDays(end, i - (n - 1))));
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatShortDay(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short" }).slice(0, 2);
}

export function startOfDay(d: Date = new Date()): number {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c.getTime();
}

export function endOfDay(d: Date = new Date()): number {
  const c = new Date(d);
  c.setHours(23, 59, 59, 999);
  return c.getTime();
}

export const DAY_MS = 86_400_000;
export const MIN_MS = 60_000;
