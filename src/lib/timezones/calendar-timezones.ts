const STORAGE_KEY = "agency-calendar-timezone";

export interface TimezoneOption {
  value: string;
  label: string;
}

export const CALENDAR_TIMEZONE_PRESETS: TimezoneOption[] = [
  { value: "America/New_York", label: "Eastern (ET)" },
  { value: "America/Chicago", label: "Central (CT)" },
  { value: "America/Denver", label: "Mountain (MT)" },
  { value: "America/Los_Angeles", label: "Pacific (PT)" },
  { value: "America/Phoenix", label: "Arizona" },
  { value: "America/Anchorage", label: "Alaska" },
  { value: "Pacific/Honolulu", label: "Hawaii" },
  { value: "UTC", label: "UTC" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Paris", label: "Paris" },
  { value: "Asia/Tokyo", label: "Tokyo (GMT+9)" },
  { value: "Asia/Seoul", label: "Seoul (GMT+9)" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Australia/Sydney", label: "Sydney" },
];

export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "America/New_York";
  }
}

export function getStoredCalendarTimezone(): string {
  if (typeof window === "undefined") {
    return getBrowserTimezone();
  }

  try {
    return localStorage.getItem(STORAGE_KEY) ?? getBrowserTimezone();
  } catch {
    return getBrowserTimezone();
  }
}

export function storeCalendarTimezone(timezone: string) {
  try {
    localStorage.setItem(STORAGE_KEY, timezone);
  } catch {
    // ignore quota / private mode
  }
}

export function buildCalendarTimezoneOptions(): TimezoneOption[] {
  const browser = getBrowserTimezone();
  const options = [...CALENDAR_TIMEZONE_PRESETS];

  if (!options.some((option) => option.value === browser)) {
    options.unshift({
      value: browser,
      label: `Local — ${browser.replace(/_/g, " ")}`,
    });
  }

  return options;
}

export function getTimezoneShortName(timezone: string, reference = new Date()): string {
  return (
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "short",
    })
      .formatToParts(reference)
      .find((part) => part.type === "timeZoneName")?.value ?? timezone
  );
}
