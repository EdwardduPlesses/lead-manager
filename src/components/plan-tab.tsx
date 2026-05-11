"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { ImportWeeklyPlanDialog } from "@/components/import-weekly-plan-dialog";
import { useLeadManager } from "@/lib/leads/context";
import type { Lead } from "@/lib/leads/types";
import {
  isActiveLead,
  isColdLead,
  isDueThisWeek,
  isOverdue,
  recentlyContacted,
  sortLeadsForTodayQueue,
  todayIsoLocal,
  upcomingFollowUps,
} from "@/lib/leads/selectors";
import { useWhopExperienceIdFromPath } from "@/lib/navigation/experience-paths";

type Tone = "default" | "overdue" | "warm" | "info" | "success" | "cool";

function Section(props: {
  eyebrow: string;
  title: string;
  caption?: string;
  tone?: Tone;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const tone = props.tone ?? "default";
  return (
    <section
      className="atelier-section flex flex-col gap-3"
      data-tone={tone === "default" ? undefined : tone}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="eyebrow">{props.eyebrow}</span>
          <h3 className="font-display text-xl sm:text-2xl leading-tight tracking-tight text-[var(--ink)]">
            {props.title}
          </h3>
          {props.caption ? (
            <p className="text-sm text-[var(--ink-muted)] max-w-xl">
              {props.caption}
            </p>
          ) : null}
        </div>
        {props.action}
      </div>
      {props.children}
    </section>
  );
}

function LeadList(props: { leads: Lead[]; today: string; empty: string }) {
  const experienceId = useWhopExperienceIdFromPath();
  const leadHref = (id: string) =>
    experienceId ? `/experiences/${experienceId}/leads/${id}` : `/leads/${id}`;
  if (!props.leads.length) {
    return (
      <div className="atelier-card px-4 py-4 text-sm text-[var(--ink-muted)]">
        {props.empty}
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {props.leads.map((lead) => (
        <li key={lead.id}>
          <Link
            href={leadHref(lead.id)}
            className="atelier-card atelier-card-interactive flex items-center gap-3 px-4 py-3 group"
          >
            <div className="min-w-0 flex-1">
              <span className="block truncate text-[0.95rem] font-medium text-[var(--ink)] group-hover:text-[var(--gold)] transition-colors">
                {lead.name}
              </span>
              <span className="block truncate text-xs text-[var(--ink-muted)] tabular">
                {lead.platform || "—"} · Next: {lead.nextFollowUpDate ?? "—"}
              </span>
            </div>
            <div className="flex shrink-0 flex-wrap gap-1.5">
              {isOverdue(lead, props.today) ? (
                <span className="atelier-chip" data-tone="overdue">
                  Overdue
                </span>
              ) : null}
              {lead.followUpPriority === "high" ? (
                <span className="atelier-chip" data-tone="gold">
                  High
                </span>
              ) : null}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PlanWeekPanel() {
  const lm = useLeadManager();
  const today = todayIsoLocal();

  const active = lm.leads.filter(isActiveLead);
  const overdue = active.filter((l) => isOverdue(l, today));
  const dueWeek = active.filter(
    (l) => !isOverdue(l, today) && isDueThisWeek(l, today),
  );
  const recent = active.filter((l) => recentlyContacted(l, today));
  const queue = sortLeadsForTodayQueue(active, today);

  let dateLabel = today;
  try {
    dateLabel = format(parseISO(today), "PPP");
  } catch {
    /* ignore */
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <span className="eyebrow">Local date</span>
          <span className="font-display text-base text-[var(--ink)] tabular">
            {dateLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block text-xs text-[var(--ink-muted)] max-w-[18rem] text-right">
            Weekly planning prompts live in the assistant (✦).
          </span>
          <ImportWeeklyPlanDialog
            trigger={
              <button type="button" className="atelier-btn-ghost">
                Import CSV plan
              </button>
            }
          />
        </div>
      </div>

      <Section
        eyebrow="Alert"
        tone="overdue"
        title="Overdue"
        caption="Next follow-up date is before today."
      >
        <LeadList leads={overdue} today={today} empty="Nothing overdue. Excellent." />
      </Section>

      <Section
        eyebrow="This week"
        tone="warm"
        title="Due this week"
        caption="Follow-ups scheduled for the current calendar week."
      >
        <LeadList leads={dueWeek} today={today} empty="No follow-ups due this week." />
      </Section>

      <Section
        eyebrow="Momentum"
        tone="info"
        title="Recently contacted"
        caption="Touched in the last 7 days."
      >
        <LeadList leads={recent} today={today} empty="No recent contact logged." />
      </Section>

      <Section
        eyebrow="Today"
        tone="success"
        title="Suggested daily actions"
        caption="Ordered for execution."
      >
        <LeadList leads={queue} today={today} empty="Add leads to build your queue." />
      </Section>
    </div>
  );
}

function PlanTimelinePanel() {
  const lm = useLeadManager();
  const today = todayIsoLocal();
  const experienceId = useWhopExperienceIdFromPath();
  const leadHref = (id: string) =>
    experienceId ? `/experiences/${experienceId}/leads/${id}` : `/leads/${id}`;
  const active = lm.leads.filter(isActiveLead);
  const upcoming = upcomingFollowUps(active, today);
  const cold = active.filter((l) => isColdLead(l, today));

  const pastInteractions = [...lm.interactions]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 40);

  const leadName = (id: string) =>
    lm.leads.find((l) => l.id === id)?.name ?? id;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-[var(--ink-muted)] -mb-2">
        Review and retention prompts: open the assistant (✦) on Timeline.
      </p>

      <Section
        eyebrow="Ahead"
        tone="info"
        title="Upcoming follow-ups"
        caption="Next touch scheduled today or later."
      >
        <LeadList leads={upcoming} today={today} empty="No upcoming dates set." />
      </Section>

      <Section
        eyebrow="Quiet"
        tone="cool"
        title="Cold leads"
        caption="No contact in ~14+ days (and not won/lost)."
      >
        <LeadList leads={cold} today={today} empty="No cold leads by this rule." />
      </Section>

      <Section
        eyebrow="Ledger"
        title="Past interactions"
        caption="Latest across all leads."
      >
        {pastInteractions.length === 0 ? (
          <div className="atelier-card px-4 py-4 text-sm text-[var(--ink-muted)]">
            Log interactions from a lead&apos;s detail page.
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {pastInteractions.map((ev) => (
              <li key={ev.id}>
                <div className="atelier-card px-4 py-3 flex flex-col gap-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      href={leadHref(ev.leadId)}
                      className="text-sm font-medium text-[var(--ink)] hover:text-[var(--gold)] transition-colors"
                    >
                      {leadName(ev.leadId)}
                    </Link>
                    <span className="tabular text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      {format(new Date(ev.occurredAt), "MMM d, HH:mm")}
                    </span>
                  </div>
                  <span className="text-sm text-[var(--ink-soft)]">
                    <span className="mr-2 atelier-chip" data-tone="info">
                      {ev.type}
                    </span>
                    {ev.summary}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

type PlanTabProps = {
  planSub: "week" | "timeline";
  onPlanSubChange: (v: "week" | "timeline") => void;
};

export function PlanTab(props: PlanTabProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="atelier-tabs self-start">
        <button
          type="button"
          className="atelier-tab"
          data-active={props.planSub === "week"}
          onClick={() => props.onPlanSubChange("week")}
        >
          Week view
        </button>
        <button
          type="button"
          className="atelier-tab"
          data-active={props.planSub === "timeline"}
          onClick={() => props.onPlanSubChange("timeline")}
        >
          Timeline
        </button>
      </div>
      {props.planSub === "week" ? <PlanWeekPanel /> : <PlanTimelinePanel />}
    </div>
  );
}
