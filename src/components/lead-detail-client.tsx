"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Button,
  Dialog,
  Select,
  Text,
  TextField,
} from "frosted-ui";
import { AiAssistantFab } from "@/components/ai-assistant-fab";
import { LeadDatePicker } from "@/components/lead-date-picker";
import { LeadFormDialog } from "@/components/lead-form-dialog";
import { useLeadManager } from "@/lib/leads/context";
import type { InteractionType, LeadStatus } from "@/lib/leads/types";
import {
  LEAD_STATUS_LABEL,
  PRIORITY_LABEL,
  STATUSES_IN_PIPELINE,
} from "@/lib/leads/types";
import {
  interactionsForLead,
  isOverdue,
  todayIsoLocal,
} from "@/lib/leads/selectors";
import { usePipelineHref } from "@/lib/navigation/experience-paths";

type Props = { leadId: string };

const INTERACTION_TONE: Record<InteractionType, "info" | "warm" | "cool" | "success" | "default"> = {
  dm: "info",
  call: "warm",
  comment: "cool",
  email: "success",
  other: "default",
  system: "default",
};

export function LeadDetailClient(props: Props) {
  const router = useRouter();
  const lm = useLeadManager();
  const pipelineHref = usePipelineHref();
  const lead = useMemo(
    () => lm.leads.find((l) => l.id === props.leadId),
    [lm.leads, props.leadId],
  );
  const interactions = useMemo(
    () => (lead ? interactionsForLead(lm.interactions, lead.id) : []),
    [lm.interactions, lead],
  );

  const [logOpen, setLogOpen] = useState(false);
  const [logType, setLogType] = useState<InteractionType>("dm");
  const [logSummary, setLogSummary] = useState("");

  const today = todayIsoLocal();

  if (!lm.ready) {
    return (
      <div className="lead-app-shell mx-auto max-w-3xl px-4 py-10">
        <Text color="gray">Loading…</Text>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="lead-app-shell mx-auto flex max-w-3xl flex-col gap-4 px-4 py-10">
        <h2 className="font-display text-2xl text-[var(--ink)]">
          Lead not found
        </h2>
        <Link
          href={pipelineHref}
          className="text-sm text-[var(--gold)] hover:underline"
        >
          ← Back to pipeline
        </Link>
      </div>
    );
  }

  async function submitLog() {
    if (!lead) return;
    const s = logSummary.trim();
    if (!s) return;
    await lm.addInteraction({ leadId: lead.id, type: logType, summary: s });
    setLogSummary("");
    setLogOpen(false);
  }

  const ctxLead = { kind: "lead" as const, lead, interactions };

  return (
    <div className="lead-app-shell relative mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-6 pb-28 sm:px-8 sm:py-8 sm:pb-20">
      {/* Breadcrumb / back */}
      <div className="flex items-center justify-between">
        <Link
          href={pipelineHref}
          className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--gold)] transition-colors"
        >
          <span aria-hidden="true">←</span>
          <span>Pipeline</span>
        </Link>
        <span className="eyebrow">Lead Profile</span>
      </div>

      {/* Editorial header */}
      <header className="flex flex-col gap-4 border-b border-[var(--hairline)] pb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex flex-col gap-1.5">
            <h1 className="font-display text-[clamp(1.75rem,4.5vw,2.5rem)] leading-tight tracking-tight text-[var(--ink)]">
              {lead.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-muted)]">
              <span>{lead.platform || "—"}</span>
              {lead.handleOrLink ? (
                <>
                  <span className="text-[var(--ink-faint)]">·</span>
                  <span className="font-mono text-xs truncate">
                    {lead.handleOrLink}
                  </span>
                </>
              ) : null}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {isOverdue(lead, today) ? (
                <span className="atelier-chip" data-tone="overdue">
                  Overdue
                </span>
              ) : null}
              <span className="atelier-chip">{LEAD_STATUS_LABEL[lead.status]}</span>
              <span className="atelier-chip" data-tone="gold">
                {PRIORITY_LABEL[lead.followUpPriority]} priority
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="atelier-btn-gold"
              onClick={() => void lm.markContactedToday(lead.id)}
            >
              Mark contacted today
            </button>
            <LeadFormDialog
              mode="edit"
              lead={lead}
              trigger={
                <button type="button" className="atelier-btn-ghost">
                  Edit
                </button>
              }
            />
            <DeleteLeadButton
              name={lead.name}
              onConfirm={async () => {
                await lm.deleteLead(lead.id);
                router.push(pipelineHref);
              }}
            />
          </div>
        </div>
      </header>

      {/* Quick fields */}
      <section className="atelier-card-elevated p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-lg text-[var(--ink)]">
            Quick fields
          </h2>
          <span className="eyebrow">Status & dates</span>
        </div>
        <QuickFields leadId={lead.id} />
      </section>

      {/* Assistant call-out */}
      <section className="atelier-section flex items-start gap-3" data-tone="warm">
        <span className="text-2xl text-[var(--gold)] leading-none">✦</span>
        <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
          Open the assistant for outreach, pricing, and client message prompts
          pre-filled with this lead. Nothing is sent from this app.
        </p>
      </section>

      {/* Notes */}
      {lead.notes ? (
        <section className="atelier-card p-5">
          <span className="eyebrow mb-2 block">Notes</span>
          <p className="whitespace-pre-wrap text-[0.95rem] text-[var(--ink-soft)] leading-relaxed">
            {lead.notes}
          </p>
        </section>
      ) : null}

      {/* Timeline */}
      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="eyebrow">Activity</span>
            <h2 className="font-display text-2xl text-[var(--ink)]">
              Timeline
            </h2>
          </div>
          <Dialog.Root open={logOpen} onOpenChange={setLogOpen}>
            <Dialog.Trigger>
              <button type="button" className="atelier-btn-ghost">
                Log interaction
              </button>
            </Dialog.Trigger>
            <Dialog.Content size="3" className="max-w-md">
              <Dialog.Title>Log interaction</Dialog.Title>
              <div className="mt-3 flex flex-col gap-3">
                <div>
                  <Text size="2" weight="medium" className="mb-2 block">
                    Type
                  </Text>
                  <Select.Root
                    value={logType}
                    onValueChange={(v) => setLogType(v as InteractionType)}
                  >
                    <Select.Trigger className="w-full" />
                    <Select.Content>
                      {(["dm", "call", "comment", "email", "other"] as const).map(
                        (t) => (
                          <Select.Item key={t} value={t}>
                            {t}
                          </Select.Item>
                        ),
                      )}
                    </Select.Content>
                  </Select.Root>
                </div>
                <TextField.Root className="lead-field w-full">
                  <TextField.Input
                    value={logSummary}
                    onChange={(e) => setLogSummary(e.target.value)}
                    placeholder="What happened?"
                  />
                </TextField.Root>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <Dialog.Close>
                  <Button type="button" variant="soft" color="gray">
                    Cancel
                  </Button>
                </Dialog.Close>
                <Button
                  type="button"
                  color="gold"
                  onClick={submitLog}
                  disabled={!logSummary.trim()}
                >
                  Save
                </Button>
              </div>
            </Dialog.Content>
          </Dialog.Root>
        </div>

        {interactions.length === 0 ? (
          <div className="atelier-card px-5 py-6 text-center text-sm text-[var(--ink-muted)]">
            No interactions yet. Log the first touch with{" "}
            <span className="text-[var(--gold)]">Log interaction</span>.
          </div>
        ) : (
          <ol className="relative flex flex-col gap-3 pl-5 before:absolute before:left-[8px] before:top-2 before:bottom-2 before:w-px before:bg-[var(--hairline-strong)]">
            {interactions.map((ev) => (
              <li key={ev.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[18px] top-3.5 size-[7px] rounded-full ring-2 ring-[var(--bg)]"
                  style={{
                    background:
                      ev.type === "system"
                        ? "var(--ink-faint)"
                        : "var(--gold)",
                  }}
                />
                <div className="atelier-card px-4 py-3 flex flex-col gap-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="atelier-chip" data-tone={INTERACTION_TONE[ev.type]}>
                      {ev.type}
                    </span>
                    <span className="tabular text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      {format(new Date(ev.occurredAt), "PPp")}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
                    {ev.summary}
                  </p>
                  {ev.type !== "system" ? (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => void lm.deleteInteraction(ev.id)}
                        className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] hover:text-[var(--status-overdue)] transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Meta footer */}
      <div className="atelier-rule mt-4" aria-hidden="true" />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] uppercase tracking-wider text-[var(--ink-muted)] tabular">
        <span>Created · {format(new Date(lead.createdAt), "PPp")}</span>
        <span>Updated · {format(new Date(lead.updatedAt), "PPp")}</span>
        <span>TZ · {lead.timezone}</span>
      </div>

      <AiAssistantFab surface="lead" context={ctxLead} />
    </div>
  );
}

function QuickFields(props: { leadId: string }) {
  const { leads, updateLead } = useLeadManager();
  const lead = leads.find((l) => l.id === props.leadId);
  if (!lead) return null;

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      <div>
        <Text size="2" weight="medium" className="mb-2 block text-[var(--ink-soft)]">
          Status
        </Text>
        <Select.Root
          value={lead.status}
          onValueChange={(v) =>
            void updateLead(lead.id, { status: v as LeadStatus })
          }
        >
          <Select.Trigger className="w-full" />
          <Select.Content>
            {STATUSES_IN_PIPELINE.map((s) => (
              <Select.Item key={s} value={s}>
                {LEAD_STATUS_LABEL[s]}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </div>
      <LeadDatePicker
        label="Next follow-up"
        value={lead.nextFollowUpDate ?? ""}
        onChange={(v) =>
          void updateLead(lead.id, { nextFollowUpDate: v || null })
        }
        allowClear
      />
      <LeadDatePicker
        label="Last contacted"
        value={lead.lastContactedDate ?? ""}
        onChange={(v) =>
          void updateLead(lead.id, { lastContactedDate: v || null })
        }
        allowClear
      />
    </div>
  );
}

function DeleteLeadButton(props: {
  name: string;
  onConfirm: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <button
          type="button"
          className="atelier-btn-ghost"
          style={{ color: "var(--status-overdue)" }}
        >
          Delete
        </button>
      </Dialog.Trigger>
      <Dialog.Content size="2">
        <Dialog.Title>Delete lead?</Dialog.Title>
        <Dialog.Description>
          <Text size="2" color="gray">
            Remove {props.name} and related timeline entries. This cannot be
            undone.
          </Text>
        </Dialog.Description>
        <div className="mt-4 flex justify-end gap-2">
          <Dialog.Close>
            <Button type="button" variant="soft" color="gray">
              Cancel
            </Button>
          </Dialog.Close>
          <Button
            type="button"
            color="ruby"
            onClick={() =>
              void Promise.resolve(props.onConfirm()).then(() => setOpen(false))
            }
          >
            Delete
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
