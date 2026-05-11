"use client";

import { useMemo, useState, type ReactElement } from "react";
import { Button, Dialog, Text } from "frosted-ui";
import { parseWeeklyPlanCsv } from "@/lib/import/parse-weekly-plan";
import type { FollowUpPriority } from "@/lib/leads/types";
import { useLeadManager } from "@/lib/leads/context";

function normalizePriority(raw: string | null): FollowUpPriority | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (s === "high" || s === "h") return "high";
  if (s === "low" || s === "l") return "low";
  if (s === "medium" || s === "med" || s === "m") return "medium";
  return null;
}

type Props = { trigger: ReactElement };

export function ImportWeeklyPlanDialog(props: Props) {
  const { leads, updateLead, addPlannedActions, addInteraction, refresh, useRemote } = useLeadManager();
  const [open, setOpen] = useState(false);
  const [paste, setPaste] = useState("");
  const [applied, setApplied] = useState(false);

  const parsed = useMemo(() => parseWeeklyPlanCsv(paste), [paste]);

  const previewRows = useMemo(() => {
    return parsed.rows.map((r) => {
      const match = leads.find((l) => l.name.trim().toLowerCase() === r.lead_name.trim().toLowerCase());
      return { row: r, matchedId: match?.id ?? null };
    });
  }, [parsed.rows, leads]);

  async function apply() {
    const actions: Parameters<typeof addPlannedActions>[0] = [];
    try {
      for (const { row, matchedId } of previewRows) {
        if (!matchedId) continue;
        const np = normalizePriority(row.priority);
        const patch: Parameters<typeof updateLead>[1] = {};
        if (row.suggested_date) patch.nextFollowUpDate = row.suggested_date;
        if (np) patch.followUpPriority = np;
        if (Object.keys(patch).length) await updateLead(matchedId, patch);
        actions.push({
          leadId: matchedId,
          actionType: row.action_type,
          suggestedDate: row.suggested_date,
          priority: row.priority,
          messageAngle: row.message_angle,
          notes: row.notes,
          source: "ai_import",
        });
        await addInteraction({
          leadId: matchedId,
          type: "system",
          summary: `Import: ${row.action_type}${row.suggested_date ? ` by ${row.suggested_date}` : ""}`,
        });
      }
      if (actions.length) await addPlannedActions(actions);
      if (useRemote) await refresh();
    } catch (e) {
      console.error(e);
      return;
    }
    setApplied(true);
    setPaste("");
    window.setTimeout(() => setApplied(false), 2500);
  }

  const unmatched = previewRows.filter((x) => !x.matchedId).length;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>{props.trigger}</Dialog.Trigger>
      <Dialog.Content size="3" className="max-w-[min(100vw-1.5rem,36rem)]">
        <Dialog.Title>Import weekly plan (CSV)</Dialog.Title>
        <Dialog.Description>
          <Text size="2" color="gray">
            Paste CSV with headers: lead_name, action_type, suggested_date, priority, message_angle, notes.
            Dates as yyyy-MM-dd. Leads are matched by name (case-insensitive).
          </Text>
        </Dialog.Description>
        {parsed.errors.length ? (
          <ul className="mt-2 list-inside list-disc text-sm text-amber-600 dark:text-amber-400">
            {parsed.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        ) : null}
        <textarea
          className="lead-field mt-3 min-h-[140px] w-full resize-y rounded-xl border border-[var(--hairline)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--ink)] outline-none focus:border-[var(--hairline-gold)]"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="Paste CSV here..."
        />
        {parsed.rows.length > 0 ? (
          <Text size="2" color="gray" className="mt-2">
            {parsed.rows.length} row(s), {unmatched} unmatched name(s).
          </Text>
        ) : null}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Dialog.Close>
            <Button type="button" variant="soft" color="gray">
              Close
            </Button>
          </Dialog.Close>
          <Button
            type="button"
            color="gold"
            onClick={() => void apply()}
            disabled={!parsed.rows.length || !!parsed.errors.length}
          >
            {applied ? "Applied" : "Apply to leads"}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
