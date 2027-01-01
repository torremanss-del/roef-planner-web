// Small date helpers. Days are stored as local "YYYY-MM-DD" strings.

function dayKey(date) {
  const two = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + two(date.getMonth() + 1) + "-" + two(date.getDate());
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function fromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** `count` day keys starting `offset` days from today. */
function dayRange(offset, count, today = new Date()) {
  return Array.from({ length: count }, (_, i) => dayKey(addDays(today, offset + i)));
}

function dayName(key, style = "long") {
  return fromKey(key).toLocaleDateString("en-GB", { weekday: style });
}

function dayDate(key) {
  return fromKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

