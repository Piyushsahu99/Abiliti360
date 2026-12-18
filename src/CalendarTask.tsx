import { useCopy } from "./copy";
import { CalendarPlus } from "lucide-react";

// Only server-defined preset task names are allowed in the calendar file.
export function CalendarTask({
  task,
}: {
  task: { key: string; due: string; title: string };
}) {
  const copy = useCopy();

  if (
    !/^[a-f0-9]{16}$/.test(task.key) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(task.due) ||
    !/^[-a-zA-Z ]{1,40}$/.test(task.title)
  )
    return null;
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Abiliti360//Tasks//EN",
    "BEGIN:VEVENT",
    "UID:" + task.key + "@abiliti360.amplify.app",
    "DTSTAMP:" + stamp,
    "DTSTART;VALUE=DATE:" + task.due.replaceAll("-", ""),
    "SUMMARY:" + task.title,
    "CLASS:PRIVATE",
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + task.title,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  return (
    <a
      className="secondary"
      aria-label={copy("Save to calendar") + " · " + task.title}
      download={"task-" + task.due + ".ics"}
      href={
        "data:text/calendar;charset=utf-8," +
        encodeURIComponent(lines.join("\r\n"))
      }
    >
      <CalendarPlus size={17} aria-hidden />
      {copy("Save to calendar")}
    </a>
  );
}
