"use client";

import Link from "next/link";
import { useLeadManager } from "@/lib/leads/context";
import type { Lead, LeadStatus } from "@/lib/leads/types";
import { LEAD_STATUS_LABEL } from "@/lib/leads/types";
import {
  isOverdue,
  sortLeadsForTodayQueue,
  todayIsoLocal,
} from "@/lib/leads/selectors";
import { useWhopExperienceIdFromPath } from "@/lib/navigation/experience-paths";

const STATUS_TONE: Record<LeadStatus, string> = {
  new: "var(--status-info)",
  contacted: "var(--gold)",
  follow_up: "var(--status-warm)",
  negotiating: "var(--status-cool)",
  won: "var(--status-success)",
  lost: "var(--ink-faint)",
};

export function PipelineTab() {
  const lm = useLeadManager();
  const today = todayIsoLocal();
  const experienceId = useWhopExperienceIdFromPath();
  const leadHref = (id: string) =>
    experienceId ? `/experiences/${experienceId}/leads/${id}` : `/leads/${id}`;

  const byStatus: Record<LeadStatus, Lead[]> = {
    new: [],
    contacted: [],
    follow_up: [],
    negotiating: [],
    won: [],
    lost: [],
  };
  for (const lead of lm.leads) {
    byStatus[lead.status].push(lead);
  }

  const orderedQueue = sortLeadsForTodayQueue(
    lm.leads.filter((l) => l.status !== "won" && l.status !== "lost"),
    today,
  ).slice(0, 5);

  return (
    <div className="flex flex-col gap-10">
      {/* Today's queue */}
      <section className="flex flex-col gap-4">
        <SectionHead
          eyebrow="N°01"
          title="Today's queue"
          caption="Suggested order: overdue, then priority, then soonest follow-up."
        />
        {orderedQueue.length === 0 ? (
          <EmptyCard>
            No active leads yet. Begin with the gold{" "}
            <span className="text-[var(--gold)] font-medium">New lead</span> button.
          </EmptyCard>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {orderedQueue.map((lead, idx) => (
              <li key={lead.id}>
                <Link
                  href={leadHref(lead.id)}
                  className="atelier-card atelier-card-interactive group flex items-center gap-4 px-4 py-3.5 sm:px-5"
                >
                  <span className="font-display text-lg tabular text-[var(--ink-faint)] w-6 shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[0.95rem] font-medium text-[var(--ink)] group-hover:text-[var(--gold)] transition-colors">
                        {lead.name}
                      </span>
                      {lead.followUpPriority === "high" ? (
                        <span
                          className="size-1.5 rounded-full bg-[var(--gold)] shrink-0"
                          aria-label="High priority"
                        />
                      ) : null}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                      <span className="truncate">
                        {lead.platform || "—"}
                      </span>
                      <span className="text-[var(--ink-faint)]">·</span>
                      <span className="tabular truncate">
                        Next: {lead.nextFollowUpDate ?? "—"}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isOverdue(lead, today) ? (
                      <span className="atelier-chip" data-tone="overdue">
                        Overdue
                      </span>
                    ) : lead.nextFollowUpDate === today ? (
                      <span className="atelier-chip" data-tone="gold">
                        Due today
                      </span>
                    ) : null}
                    <span
                      aria-hidden="true"
                      className="text-[var(--ink-faint)] group-hover:text-[var(--gold)] transition-colors"
                    >
                      →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Pipeline by status — kanban */}
      <section className="flex flex-col gap-4">
        <SectionHead
          eyebrow="N°02"
          title="Pipeline"
          caption="Every lead grouped by stage. Slide horizontally on mobile."
        />
        <div className="-mx-1 px-1 flex min-w-0 gap-3 overflow-x-auto pb-2 no-scrollbar sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3 xl:grid-cols-6">
          {(
            [
              "new",
              "contacted",
              "follow_up",
              "negotiating",
              "won",
              "lost",
            ] as LeadStatus[]
          ).map((st) => (
            <StatusColumn
              key={st}
              status={st}
              leads={byStatus[st]}
              today={today}
              leadHref={leadHref}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHead(props: {
  eyebrow: string;
  title: string;
  caption?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="eyebrow text-[var(--gold)]">{props.eyebrow}</span>
      <h2 className="font-display text-2xl sm:text-[1.625rem] leading-tight tracking-tight text-[var(--ink)]">
        {props.title}
      </h2>
      {props.caption ? (
        <p className="text-sm text-[var(--ink-muted)] max-w-xl">
          {props.caption}
        </p>
      ) : null}
    </div>
  );
}

function StatusColumn(props: {
  status: LeadStatus;
  leads: Lead[];
  today: string;
  leadHref: (id: string) => string;
}) {
  const tone = STATUS_TONE[props.status];
  return (
    <div className="atelier-card w-[min(78vw,280px)] shrink-0 sm:w-auto flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full"
            style={{ background: tone }}
          />
          <span className="text-[0.8125rem] font-semibold tracking-wide text-[var(--ink)]">
            {LEAD_STATUS_LABEL[props.status]}
          </span>
        </div>
        <span className="tabular text-xs text-[var(--ink-muted)]">
          {props.leads.length}
        </span>
      </div>
      {props.leads.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--hairline)] py-4 text-center text-xs text-[var(--ink-muted)]">
          Empty
        </div>
      ) : (
        <ul className="flex max-h-64 flex-col gap-1.5 overflow-y-auto pr-1">
          {props.leads.map((lead) => (
            <li key={lead.id}>
              <Link
                href={props.leadHref(lead.id)}
                className="block rounded-lg border border-[var(--hairline)] px-3 py-2 transition hover:border-[var(--hairline-gold)] hover:bg-[var(--surface-2)]"
              >
                <span className="block truncate text-sm text-[var(--ink)]">
                  {lead.name}
                </span>
                {isOverdue(lead, props.today) &&
                props.status !== "won" &&
                props.status !== "lost" ? (
                  <span className="mt-1 inline-block atelier-chip" data-tone="overdue">
                    Overdue
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyCard(props: { children: React.ReactNode }) {
  return (
    <div className="atelier-card px-5 py-6 text-sm text-[var(--ink-muted)]">
      {props.children}
    </div>
  );
}
