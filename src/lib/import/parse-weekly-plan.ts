export type ParsedWeeklyPlanRow = {
  lead_name: string;
  action_type: string;
  suggested_date: string | null;
  priority: string | null;
  message_angle: string | null;
  notes: string | null;
};

export type ParseWeeklyPlanResult = {
  rows: ParsedWeeklyPlanRow[];
  errors: string[];
};

const REQUIRED = [
  "lead_name",
  "action_type",
  "suggested_date",
  "priority",
  "message_angle",
  "notes",
] as const;

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((c === "," && !inQuotes) || c === "\r") {
      if (c === "\r") continue;
      out.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseWeeklyPlanCsv(text: string): ParseWeeklyPlanResult {
  const errors: string[] = [];
  const rows: ParsedWeeklyPlanRow[] = [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) {
    errors.push("Empty paste.");
    return { rows, errors };
  }

  const headerCells = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const missing = REQUIRED.filter((k) => !headerCells.includes(k));
  if (missing.length) {
    errors.push(`Missing columns: ${missing.join(", ")}`);
    return { rows, errors };
  }

  const idx = (k: string) => headerCells.indexOf(k);

  for (let r = 1; r < lines.length; r++) {
    const cells = parseCsvLine(lines[r]);
    const get = (k: (typeof REQUIRED)[number]) => {
      const i = idx(k);
      return cells[i] != null ? String(cells[i]).trim() : "";
    };
    const leadName = get("lead_name");
    if (!leadName) continue;

    const dateRaw = get("suggested_date");
    let suggested_date: string | null = null;
    if (dateRaw) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) suggested_date = dateRaw;
      else errors.push(`Row ${r + 1}: invalid suggested_date "${dateRaw}" (use yyyy-MM-dd)`);
    }

    rows.push({
      lead_name: leadName,
      action_type: get("action_type") || "follow_up",
      suggested_date,
      priority: get("priority") || null,
      message_angle: get("message_angle") || null,
      notes: get("notes") || null,
    });
  }

  return { rows, errors };
}
