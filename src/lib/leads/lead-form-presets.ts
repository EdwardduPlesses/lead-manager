/** Sentinel: platform not chosen yet (stored as empty string). */
export const PLATFORM_NONE = "__none__";

/** Sentinel: free-text platform (stored value comes from custom field). */
export const PLATFORM_OTHER = "__other__";

export const LEAD_PLATFORM_OPTIONS: { value: string; label: string }[] = [
  { value: PLATFORM_NONE, label: "Select platform…" },
  { value: "Whop", label: "Whop" },
  { value: "X", label: "X (Twitter)" },
  { value: "Instagram", label: "Instagram" },
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "TikTok", label: "TikTok" },
  { value: "YouTube", label: "YouTube" },
  { value: "Facebook", label: "Facebook" },
  { value: "Discord", label: "Discord" },
  { value: "Email", label: "Email" },
  { value: "Phone / SMS", label: "Phone / SMS" },
  { value: "Threads", label: "Threads" },
  { value: "Reddit", label: "Reddit" },
  { value: PLATFORM_OTHER, label: "Other…" },
];

const PRESET_VALUES = new Set(
  LEAD_PLATFORM_OPTIONS.map((o) => o.value).filter((v) => v !== PLATFORM_NONE && v !== PLATFORM_OTHER),
);

export function isPresetLeadPlatform(value: string): boolean {
  return PRESET_VALUES.has(value);
}

const POPULAR_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Toronto",
  "America/Vancouver",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
];

function safeTimezoneLabel(zone: string): string {
  try {
    const d = new Date();
    const fmt = new Intl.DateTimeFormat(undefined, {
      timeZone: zone,
      timeZoneName: "shortGeneric",
    });
    const parts = fmt.formatToParts(d);
    const tzName = parts.find((p) => p.type === "timeZoneName")?.value;
    const pretty = zone.replace(/_/g, " ");
    return tzName ? `${pretty} (${tzName})` : pretty;
  } catch {
    return zone.replace(/_/g, " ");
  }
}

export type TimezoneOption = { value: string; label: string };

let cachedOptions: TimezoneOption[] | null = null;

export function getTimezoneSelectOptions(): TimezoneOption[] {
  if (cachedOptions) return cachedOptions;
  let zones: string[];
  try {
    zones = typeof Intl !== "undefined" && "supportedValuesOf" in Intl ? Intl.supportedValuesOf("timeZone") : [];
  } catch {
    zones = [];
  }
  if (zones.length === 0) {
    zones = ["UTC", ...POPULAR_TIMEZONES.filter((z) => z !== "UTC")];
  }
  const popularSet = new Set(POPULAR_TIMEZONES);
  const popularOrdered = POPULAR_TIMEZONES.filter((z) => zones.includes(z));
  const rest = zones.filter((z) => !popularSet.has(z)).sort((a, b) => safeTimezoneLabel(a).localeCompare(safeTimezoneLabel(b)));
  const ordered = [...popularOrdered, ...rest];
  cachedOptions = ordered.map((value) => ({ value, label: safeTimezoneLabel(value) }));
  return cachedOptions;
}

/** Ensures the current value appears (e.g. legacy DB rows). */
export function timezoneOptionsWithCurrent(current: string, base?: TimezoneOption[]): TimezoneOption[] {
  const list = base ?? getTimezoneSelectOptions();
  const trimmed = current.trim();
  if (!trimmed || list.some((o) => o.value === trimmed)) return list;
  return [{ value: trimmed, label: `${trimmed.replace(/_/g, " ")} (custom)` }, ...list];
}
