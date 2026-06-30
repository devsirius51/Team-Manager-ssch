function parseLocalDateTime(localDateTime: string) {
  const [datePart, timePart = "00:00"] = localDateTime.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  return { year, month, day, hour, minute };
}

function normalizeHour24(hour: number): number {
  return ((hour % 24) + 24) % 24;
}

function getZonedParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");

  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: normalizeHour24(read("hour")),
    minute: read("minute"),
  };
}

/** Format a UTC instant as `YYYY-MM-DDTHH:mm` wall time in `timeZone`. */
export function zonedUtcIsoToLocalDateTime(iso: string, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(iso));
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  const hour = String(normalizeHour24(Number(read("hour")))).padStart(2, "0");

  return `${read("year")}-${read("month")}-${read("day")}T${hour}:${read("minute")}`;
}

/** Default picker value: one hour from now, on the hour, in the given timezone. */
export function defaultLocalDateTimeInTimezone(timeZone: string): string {
  const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
  const formatted = zonedUtcIsoToLocalDateTime(oneHourFromNow.toISOString(), timeZone);
  const { year, month, day, hour } = parseLocalDateTime(formatted);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00`;
}

/** Convert a wall-clock local datetime in `timeZone` to a UTC ISO string. */
export function zonedLocalDateTimeToUtcIso(
  localDateTime: string,
  timeZone: string,
): string {
  const desired = parseLocalDateTime(localDateTime);
  let utc = new Date(
    Date.UTC(desired.year, desired.month - 1, desired.day, desired.hour, desired.minute),
  );

  for (let attempt = 0; attempt < 6; attempt++) {
    const actual = getZonedParts(utc, timeZone);
    const diffMs =
      Date.UTC(desired.year, desired.month - 1, desired.day, desired.hour, desired.minute) -
      Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute);
    if (diffMs === 0) break;
    utc = new Date(utc.getTime() + diffMs);
  }

  return utc.toISOString();
}

/** Keep the same instant when switching timezone; returns new local datetime string. */
export function convertLocalDateTimeBetweenTimezones(
  localDateTime: string,
  fromTimeZone: string,
  toTimeZone: string,
): string {
  if (!localDateTime.trim() || fromTimeZone === toTimeZone) {
    return localDateTime;
  }

  const utcIso = zonedLocalDateTimeToUtcIso(localDateTime, fromTimeZone);
  return zonedUtcIsoToLocalDateTime(utcIso, toTimeZone);
}
