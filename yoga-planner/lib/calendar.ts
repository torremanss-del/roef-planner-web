// Writes the week as a standard .ics file for Apple, Google or Outlook.
import { getPose } from "./data.ts";
import { holdLabel, sessionSeconds } from "./engine.ts";
import type { Session } from "./engine.ts";
import { fromKey } from "./dates.ts";

export interface CalendarItem {
  day: string;
  time: string;
  session: Session;
}

function icsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

/** Lines may be at most 75 bytes long; longer ones continue after a space. */
function icsFold(line: string): string {
  const encoder = new TextEncoder();
  let out = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

function icsStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
}

export function weekCalendar(items: CalendarItem[], now = new Date()): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Yoga Planner//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const { day, time, session } of items) {
    const [h, m] = time.split(":").map(Number);
    const start = fromKey(day);
    start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + sessionSeconds(session.items) * 1000);
    const poses = session.items.map((i) => getPose(i.poseId).name + ", " + holdLabel(i.seconds)).join("\n");
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + day + "@yoga-planner",
      "DTSTAMP:" + icsStamp(now),
      "DTSTART:" + icsStamp(start),
      "DTEND:" + icsStamp(end),
      "SUMMARY:" + icsText("Yoga: " + session.name),
      "DESCRIPTION:" + icsText(poses),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(icsFold).join("\r\n") + "\r\n";
}

export function downloadWeek(items: CalendarItem[]) {
  const url = URL.createObjectURL(new Blob([weekCalendar(items)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "yoga-week.ics";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
