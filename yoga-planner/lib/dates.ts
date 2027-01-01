// Small date helpers. Days are stored as local "YYYY-MM-DD" strings.

export function dayKey(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** `count` day keys starting `offset` days from today. */
export function dayRange(offset: number, count: number, today = new Date()): string[] {
  return Array.from({ length: count }, (_, i) => dayKey(addDays(today, offset + i)));
}

export function dayName(key: string, style: "long" | "short" = "long"): string {
  return fromKey(key).toLocaleDateString("en-GB", { weekday: style });
}

export function dayDate(key: string): string {
  return fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
