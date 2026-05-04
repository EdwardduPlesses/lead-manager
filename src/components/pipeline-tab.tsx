"use client";

import Link from "next/link";
import { Badge, Card, Heading, Text } from "frosted-ui";
import { useLeadManager } from "@/lib/leads/context";
import type { Lead, LeadStatus } from "@/lib/leads/types";
import { LEAD_STATUS_LABEL } from "@/lib/leads/types";
import {
  isOverdue,
  sortLeadsForTodayQueue,
  todayIsoLocal,
} from "@/lib/leads/selectors";
import { useWhopExperienceIdFromPath } from "@/lib/navigation/experience-paths";

export function PipelineTab() {
  const lm = useLeadManager();
  const today = todayIsoLocal();
  const experienceId = useWhopExperienceIdFromPath();
  const leadHref = (id: string) =>
    experienceId ? `/experiences/${experienceId}/leads/${id}` : `/leads/${id}`;
  const byStatus: Record<LeadStatus, Lead[]> = {
    lead_found: [],
    qualified: [],
    contacted: [],
    replied: [],
    interested: [],
    offer_sent: [],
    negotiating: [],
    deal_accepted: [],
    in_production: [],
    launched: [],
    scaling: [],
  };
  for (const lead of lm.leads) {
    byStatus[lead.status].push(lead);
  }

  const orderedQueue = sortLeadsForTodayQueue(
    lm.leads.filter((l) => l.status !== "launched" && l.status !== "scaling"),
    today,
  ).slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <section>
        <Heading size="4" className="mb-2 text-foreground">
          Today&apos;s queue
        </Heading>
        <Text size="2" color="gray" className=" mb-3 block">
          Suggested order: overdue, then priority, then soonest follow-up.
        </Text>
        {orderedQueue.length === 0 ? (
          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <Text color="gray">No active leads yet. Add one to get started.</Text>
          </Card>
        ) : (
          <ul className="flex flex-col gap-2">
            {orderedQueue.map((lead) => (
              <li key={lead.id}>
                <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={leadHref(lead.id)} className="min-w-0 flex-1">
                      <Text weight="medium" className="truncate text-foreground hover:text-gold-bright">
                        {lead.name}
                      </Text>
                      <Text size="2" color="gray" className="block truncate">
                        {lead.platform} · Next: {lead.nextFollowUpDate ?? "—"}
                      </Text>
                    </Link>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {isOverdue(lead, today) ? (
                        <Badge color="ruby">Overdue</Badge>
                      ) : lead.nextFollowUpDate === today ? (
                        <Badge color="gold">Due today</Badge>
                      ) : null}
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Text size="2" color="gray" className="mb-4 max-w-xl">
        Use the pipeline to move creators from lead discovery to launch. AI suggestions are assistive; validate outputs before
        outreach or collaboration decisions.
      </Text>

      <section className="flex min-w-0 flex-col gap-4">
        <Heading size="4" className="text-foreground">
          By status
        </Heading>
        <div className="flex min-w-0 gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3 xl:grid-cols-6">
          {(
            [
              "lead_found",
              "qualified",
              "contacted",
              "replied",
              "interested",
              "offer_sent",
              "negotiating",
              "deal_accepted",
              "in_production",
              "launched",
              "scaling",
            ] as LeadStatus[]
          ).map((st) => (
            <Card
              key={st}
              size="2"
              variant="surface"
              className="lead-card-surface w-[min(100%,280px)] shrink-0 border border-gold-primary/10 sm:w-auto"
            >
              <Text weight="bold" size="2" className="mb-2 block text-foreground">
                {LEAD_STATUS_LABEL[st]}
              </Text>
              <Text size="2" color="gray" className="mb-3 block">
                {byStatus[st].length} lead(s)
              </Text>
              <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                {byStatus[st].map((lead) => (
                  <li key={lead.id}>
                    <Link
                      href={leadHref(lead.id)}
                      className="block rounded-lg border border-white/5 bg-black/20 px-2 py-2 transition hover:border-gold-primary/25"
                    >
                      <Text size="2" className="truncate text-foreground">
                        {lead.name}
                      </Text>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {isOverdue(lead, today) && st !== "launched" && st !== "scaling" ? (
                          <Badge color="ruby" size="1">
                            Overdue
                          </Badge>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
