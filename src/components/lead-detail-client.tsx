"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Badge,
  Button,
  Card,
  Dialog,
  Heading,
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

export function LeadDetailClient(props: Props) {
  const router = useRouter();
  const lm = useLeadManager();
  const pipelineHref = usePipelineHref();
  const lead = useMemo(() => lm.leads.find((l) => l.id === props.leadId), [lm.leads, props.leadId]);
  const interactions = useMemo(
    () => (lead ? interactionsForLead(lm.interactions, lead.id) : []),
    [lm.interactions, lead],
  );
  const products = useMemo(
    () => (lead ? lm.products.filter((p) => p.creatorId === lead.id) : []),
    [lm.products, lead],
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
        <Heading size="5">Lead not found</Heading>
        <Link href={pipelineHref} className="text-sm text-gold-bright hover:underline">
          Back to pipeline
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
    <div className="lead-app-shell relative mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-5 pb-24 sm:px-6 sm:py-6 sm:pb-20">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={pipelineHref} className="mb-2 inline-block text-sm text-gold-bright hover:underline">
            ← Pipeline
          </Link>
          <Heading size="6" className="text-gold-primary">
            {lead.name}
          </Heading>
          <Text size="2" color="gray">
            {lead.platform}
            {lead.handleOrLink ? ` · ${lead.handleOrLink}` : ""}
          </Text>
          <div className="mt-2 flex flex-wrap gap-2">
            {isOverdue(lead, today) ? <Badge color="ruby">Overdue</Badge> : null}
            <Badge color="gray">{LEAD_STATUS_LABEL[lead.status]}</Badge>
            <Badge color="gold">{PRIORITY_LABEL[lead.followUpPriority]} priority</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {lead.status === "deal_accepted" ? (
            <Button
              type="button"
              color="gold"
              onClick={() =>
                void lm.addProduct({
                  creatorId: lead.id,
                  name: `${lead.name} Product`,
                  type: "PDF",
                  audience: lead.notes,
                  corePromise: "Solve one clear audience problem with a simple digital product.",
                  transformation: "Move from audience pain to a packaged product outcome.",
                  pricing: "",
                  status: "Idea",
                  blueprintJson: {},
                  contentJson: {
                    definition: {
                      painPoints: lead.notes,
                      contentStyle: "Minimal, premium, practical",
                      desiredOutcome: "Launch a simple creator product",
                    },
                  },
                  assetsJson: {},
                })
              }
            >
              Create product
            </Button>
          ) : null}
          <Button type="button" color="gold" variant="soft" onClick={() => void lm.markContactedToday(lead.id)}>
            Mark contacted today
          </Button>
          <LeadFormDialog
            mode="edit"
            lead={lead}
            trigger={
              <Button type="button" variant="soft" color="gray">
                Edit
              </Button>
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

      <Card size="3" variant="surface" className="lead-card-surface border border-gold-primary/15">
        <Heading size="3" className="mb-3 text-foreground">
          Quick fields
        </Heading>
        <QuickFields leadId={lead.id} />
      </Card>

      <section className="rounded-xl border border-gold-primary/12 bg-gold-primary/[0.04] px-4 py-3">
        <Text size="2" color="gray" className="leading-snug">
          Open the assistant (✦) for outreach, pricing, and collaboration prompts pre-filled with this creator.
        </Text>
      </section>

      {lead.notes ? (
        <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
          <Text weight="medium" className="mb-1 text-foreground/85">
            Notes
          </Text>
          <Text size="2" className="whitespace-pre-wrap text-foreground">
            {lead.notes}
          </Text>
        </Card>
      ) : null}

      <section>
        <Heading size="4" className="mb-3 text-foreground">
          Linked products
        </Heading>
        {products.length === 0 ? (
          <Card size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
            <Text color="gray">
              {lead.status === "deal_accepted"
                ? "No product yet. Use Create product to pre-fill the Product Engine."
                : "Products appear here once a deal is accepted and production starts."}
            </Text>
          </Card>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {products.map((product) => (
              <Card key={product.id} size="2" variant="surface" className="lead-card-surface border border-gold-primary/10">
                <Text weight="medium" className="text-foreground">
                  {product.name}
                </Text>
                <Text size="2" color="gray" className="block">
                  {product.type} · {product.status}
                </Text>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Heading size="4" className="text-foreground">
            Timeline
          </Heading>
          <Dialog.Root open={logOpen} onOpenChange={setLogOpen}>
            <Dialog.Trigger>
              <Button type="button" size="2" variant="soft" color="gold">
                Log interaction
              </Button>
            </Dialog.Trigger>
            <Dialog.Content size="3" className="max-w-md">
              <Dialog.Title>Log interaction</Dialog.Title>
              <div className="mt-3 flex flex-col gap-3">
                <div>
                  <Text size="2" weight="medium" className="mb-2 block">
                    Type
                  </Text>
                  <Select.Root value={logType} onValueChange={(v) => setLogType(v as InteractionType)}>
                    <Select.Trigger className="w-full" />
                    <Select.Content>
                      {(["dm", "call", "comment", "email", "other"] as const).map((t) => (
                        <Select.Item key={t} value={t}>
                          {t}
                        </Select.Item>
                      ))}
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
                <Button type="button" color="gold" onClick={submitLog} disabled={!logSummary.trim()}>
                  Save
                </Button>
              </div>
            </Dialog.Content>
          </Dialog.Root>
        </div>
        {interactions.length === 0 ? (
          <Text color="gray">No interactions yet.</Text>
        ) : (
          <ul className="flex flex-col gap-2">
            {interactions.map((ev) => (
              <li key={ev.id}>
                <Card size="2" variant="surface" className="lead-card-surface border border-white/10">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Text size="2" className="text-foreground">
                        {format(new Date(ev.occurredAt), "PPpp")}
                      </Text>
                      <Text size="2" color="gray">
                        [{ev.type}] {ev.summary}
                      </Text>
                    </div>
                    {ev.type !== "system" ? (
                      <Button
                        type="button"
                        size="1"
                        variant="ghost"
                        color="gray"
                        onClick={() => void lm.deleteInteraction(ev.id)}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Text size="1" color="gray">
        Created {format(new Date(lead.createdAt), "PPpp")} · Updated {format(new Date(lead.updatedAt), "PPpp")} ·
        Planning TZ: {lead.timezone}
      </Text>

      <AiAssistantFab surface="lead" context={ctxLead} />
    </div>
  );
}

function QuickFields(props: { leadId: string }) {
  const { leads, updateLead } = useLeadManager();
  const lead = leads.find((l) => l.id === props.leadId);
  if (!lead) return null;

  const statusNote = lead.statusNotes?.[lead.status] ?? "";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Text size="2" weight="medium" className="mb-2 block">
          Status
        </Text>
        <Select.Root
          value={lead.status}
          onValueChange={(v) => void updateLead(lead.id, { status: v as LeadStatus })}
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
      <LeadDatePicker label="Next follow-up" value={lead.nextFollowUpDate ?? ""} onChange={(v) => void updateLead(lead.id, { nextFollowUpDate: v || null })} allowClear />
      <LeadDatePicker label="Last contacted" value={lead.lastContactedDate ?? ""} onChange={(v) => void updateLead(lead.id, { lastContactedDate: v || null })} allowClear />
      <div>
        <Text size="2" weight="medium" className="mb-2 block">
          Status note
        </Text>
        <textarea
          value={statusNote}
          onChange={(e) =>
            void updateLead(lead.id, {
              statusNotes: { ...lead.statusNotes, [lead.status]: e.target.value },
            })
          }
          className="min-h-20 w-full rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm text-foreground outline-none focus:border-gold-primary/40"
          placeholder="What changed at this stage?"
        />
      </div>
      <div>
        <Text size="2" weight="medium" className="mb-2 block">
          Next action suggestion
        </Text>
        <TextField.Root className="lead-field w-full">
          <TextField.Input
            value={lead.nextActionSuggestion ?? ""}
            onChange={(e) => void updateLead(lead.id, { nextActionSuggestion: e.target.value || null })}
            placeholder="e.g. Send offer outline Friday"
          />
        </TextField.Root>
      </div>
    </div>
  );
}

function DeleteLeadButton(props: { name: string; onConfirm: () => void | Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <Button type="button" color="ruby" variant="soft" size="2">
          Delete
        </Button>
      </Dialog.Trigger>
      <Dialog.Content size="2">
        <Dialog.Title>Delete lead?</Dialog.Title>
        <Dialog.Description>
          <Text size="2" color="gray">
            Remove {props.name} and related timeline entries. This cannot be undone.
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
            onClick={() => void Promise.resolve(props.onConfirm()).then(() => setOpen(false))}
          >
            Delete
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
