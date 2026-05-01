"use client";

import Link from "next/link";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Badge, Card, Heading, Tabs, Text } from "frosted-ui";
import { ImportWeeklyPlanDialog } from "@/components/import-weekly-plan-dialog";
import { PromptCopyDialog } from "@/components/prompt-copy-dialog";
import { buildPrompt, PROMPT_LABEL, type PromptId } from "@/lib/prompts/registry";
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

const WEEKLY_PROMPTS: PromptId[] = [
  "weekly.build_plan",
  "weekly.prioritize",
  "weekly.going_cold",
  "weekly.daily_schedule",
];

function Section(props: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <Heading size="4" className="text-gold-primary">
          {props.title}
        </Heading>
        {props.hint ? (
          <Text size="2" color="gray" className="mt-1 block">
            {props.hint}
          </Text>
        ) : null}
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
      <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
        <Text color="gray">{props.empty}</Text>
      </Card>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {props.leads.map((lead) => (
        <li key={lead.id}>
          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <Link href={leadHref(lead.id)} className="min-w-0 flex-1">
                <Text weight="medium" className="text-foreground hover:text-gold-bright">
                  {lead.name}
                </Text>
                <Text size="2" color="gray">
                  {lead.platform} · Next: {lead.nextFollowUpDate ?? "—"}
                </Text>
              </Link>
              <div className="flex flex-wrap gap-1">
                {isOverdue(lead, props.today) ? <Badge color="ruby">Overdue</Badge> : null}
                {lead.followUpPriority === "high" ? (
                  <Badge color="gold" size="1">
                    High
                  </Badge>
                ) : null}
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function PlanWeekPanel() {
  const lm = useLeadManager();
  const today = todayIsoLocal();
  const store = { leads: lm.leads, interactions: lm.interactions, plannedActions: lm.plannedActions };

  const active = lm.leads.filter(isActiveLead);
  const overdue = active.filter((l) => isOverdue(l, today));
  const dueWeek = active.filter((l) => !isOverdue(l, today) && isDueThisWeek(l, today));
  const recent = active.filter((l) => recentlyContacted(l, today));
  const queue = sortLeadsForTodayQueue(active, today);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Text size="2" color="gray">
          Local date: <span className="text-foreground">{format(parseISO(today), "PPP")}</span>
        </Text>
        <div className="flex flex-wrap gap-2">
          {WEEKLY_PROMPTS.map((id) => (
            <PromptCopyDialog
              key={id}
              title={PROMPT_LABEL[id]}
              body={buildPrompt(id, { kind: "weekly", store, todayIso: today })}
              trigger={
                <button
                  type="button"
                  className="rounded-lg border border-gold-primary/30 bg-gold-primary/10 px-3 py-2 text-xs font-medium text-gold-bright"
                >
                  {PROMPT_LABEL[id]}
                </button>
              }
            />
          ))}
          <ImportWeeklyPlanDialog
            trigger={
              <button
                type="button"
                className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-medium text-foreground"
              >
                Import CSV plan
              </button>
            }
          />
        </div>
      </div>

      <Section title="Overdue" hint="Next follow-up date is before today.">
        <LeadList leads={overdue} today={today} empty="Nothing overdue." />
      </Section>

      <Section title="Due this week" hint="Follow-ups scheduled for the current calendar week.">
        <LeadList leads={dueWeek} today={today} empty="No follow-ups due this week." />
      </Section>

      <Section title="Recently contacted" hint="Touched in the last 7 days.">
        <LeadList leads={recent} today={today} empty="No recent contact logged." />
      </Section>

      <Section title="Suggested daily actions" hint="Ordered for execution.">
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

  const leadName = (id: string) => lm.leads.find((l) => l.id === id)?.name ?? id;

  return (
    <div className="flex flex-col gap-8">
      <Section title="Upcoming follow-ups" hint="Next touch scheduled today or later.">
        <LeadList leads={upcoming} today={today} empty="No upcoming dates set." />
      </Section>

      <Section
        title="Cold leads"
        hint={`No contact in ~14+ days (and not won/lost).`}
      >
        <LeadList leads={cold} today={today} empty="No cold leads by this rule." />
      </Section>

      <Section title="Past interactions" hint="Latest across all leads.">
        {pastInteractions.length === 0 ? (
          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <Text color="gray">Log interactions from a lead&apos;s detail page.</Text>
          </Card>
        ) : (
          <ul className="flex flex-col gap-2">
            {pastInteractions.map((ev) => (
              <li key={ev.id}>
                <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
                  <Text size="2" className="text-foreground">
                    {format(new Date(ev.occurredAt), "MMM d, yyyy HH:mm")} —{" "}
                    <Link href={leadHref(ev.leadId)} className="text-gold-bright hover:underline">
                      {leadName(ev.leadId)}
                    </Link>
                  </Text>
                  <Text size="2" color="gray">
                    [{ev.type}] {ev.summary}
                  </Text>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

export function PlanTab() {
  const [sub, setSub] = useState<"week" | "timeline">("week");
  return (
    <Tabs.Root
      value={sub}
      onValueChange={(v) => setSub(v as "week" | "timeline")}
      className="flex flex-col gap-6"
    >
      <div className="-mx-1 rounded-2xl border border-gold-primary/15 bg-black/[0.15] p-1 dark:bg-white/[0.04]">
        <Tabs.List size="2" className="w-full min-w-0 justify-start">
          <Tabs.Trigger value="week" className="shrink-0">
            Week view
          </Tabs.Trigger>
          <Tabs.Trigger value="timeline" className="shrink-0">
            Timeline
          </Tabs.Trigger>
        </Tabs.List>
      </div>
      <Tabs.Content value="week">
        <PlanWeekPanel />
      </Tabs.Content>
      <Tabs.Content value="timeline">
        <PlanTimelinePanel />
      </Tabs.Content>
    </Tabs.Root>
  );
}
