"use client";

import { useMemo, useState } from "react";
import { Button, Heading, Tabs, Text } from "frosted-ui";
import { AiAssistantFab } from "@/components/ai-assistant-fab";
import { LeadFormDialog } from "@/components/lead-form-dialog";
import { PipelineTab } from "@/components/pipeline-tab";
import { PlanTab } from "@/components/plan-tab";
import { useLeadManager } from "@/lib/leads/context";
import type { PromptContext } from "@/lib/prompts/registry";
import type { AiSurface } from "@/lib/prompts/surfaces";
import { todayIsoLocal } from "@/lib/leads/selectors";

type MainTab = "pipeline" | "plan";

export function LeadApp() {
  const { ready, leads, interactions, plannedActions } = useLeadManager();
  const [tab, setTab] = useState<MainTab>("pipeline");
  const [planSub, setPlanSub] = useState<"week" | "timeline">("week");

  const surface: AiSurface =
    tab === "pipeline" ? "pipeline" : planSub === "week" ? "plan-week" : "plan-timeline";

  const assistantContext: PromptContext = useMemo(() => {
    const store = { leads, interactions, plannedActions };
    const todayIso = todayIsoLocal();
    if (surface === "plan-week") {
      return { kind: "weekly", store, todayIso };
    }
    return { kind: "pipeline", store, todayIso };
  }, [leads, interactions, plannedActions, surface]);

  if (!ready) {
    return (
      <div className="lead-app-shell mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16">
        <Text color="gray">Loading workspace…</Text>
      </div>
    );
  }

  return (
    <div className="lead-app-shell relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-6 overflow-x-hidden px-4 py-5 sm:gap-7 sm:px-6 sm:py-6">
      <header className="flex flex-col gap-3 border-b border-gold-primary/20 pb-4 sm:pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Heading size="6" className="text-gold-primary">
              Lead Manager
            </Heading>
            <Text size="2" color="gray" className="leading-snug">
              AI-assisted follow-up for solopreneurs. Know who to contact, when, and what to say next.
            </Text>
          </div>
          <LeadFormDialog
            mode="create"
            trigger={
              <Button type="button" color="gold" size="3" className="shrink-0">
                Add lead
              </Button>
            }
          />
        </div>
      </header>

      <Tabs.Root value={tab} onValueChange={(v) => setTab(v as MainTab)} className="flex min-h-0 flex-1 flex-col">
        <div className="-mx-1 rounded-2xl border border-gold-primary/15 bg-black/[0.15] p-1 dark:bg-white/[0.04]">
          <Tabs.List
            size="2"
            className="w-full min-w-0 max-w-full justify-start gap-0 overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] sm:max-w-xl [&::-webkit-scrollbar]:hidden"
          >
            <Tabs.Trigger value="pipeline" className="shrink-0">
              Pipeline
            </Tabs.Trigger>
            <Tabs.Trigger value="plan" className="shrink-0">
              Plan
            </Tabs.Trigger>
          </Tabs.List>
        </div>
        <Tabs.Content value="pipeline" className="min-h-0 flex-1 pt-2">
          <PipelineTab />
        </Tabs.Content>
        <Tabs.Content value="plan" className="min-h-0 flex-1 pt-2">
          <PlanTab planSub={planSub} onPlanSubChange={setPlanSub} />
        </Tabs.Content>
      </Tabs.Root>

      <Text size="1" color="gray" className="max-w-md pb-20 text-center sm:pb-6 sm:text-left">
        Tap the gold assistant button to copy prompts (The AI Solopreneur System). Nothing is sent from this app.
      </Text>

      <AiAssistantFab surface={surface} context={assistantContext} />
    </div>
  );
}
