"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { AiAssistantFab } from "@/components/ai-assistant-fab";
import { LeadFormDialog } from "@/components/lead-form-dialog";
import { PipelineTab } from "@/components/pipeline-tab";
import { PlanTab } from "@/components/plan-tab";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLeadManager } from "@/lib/leads/context";
import type { PromptContext } from "@/lib/prompts/registry";
import type { AiSurface } from "@/lib/prompts/surfaces";
import {
  isActiveLead,
  isDueToday,
  isOverdue,
  todayIsoLocal,
} from "@/lib/leads/selectors";

type MainTab = "pipeline" | "plan";

export function LeadApp() {
  const { ready, leads, interactions, plannedActions } = useLeadManager();
  const [tab, setTab] = useState<MainTab>("pipeline");
  const [planSub, setPlanSub] = useState<"week" | "timeline">("week");

  const surface: AiSurface =
    tab === "pipeline"
      ? "pipeline"
      : planSub === "week"
        ? "plan-week"
        : "plan-timeline";

  const assistantContext: PromptContext = useMemo(() => {
    const store = { leads, interactions, plannedActions };
    const todayIso = todayIsoLocal();
    if (surface === "plan-week") {
      return { kind: "weekly", store, todayIso };
    }
    return { kind: "pipeline", store, todayIso };
  }, [leads, interactions, plannedActions, surface]);

  const today = todayIsoLocal();
  const stats = useMemo(() => {
    const active = leads.filter(isActiveLead);
    const overdue = active.filter((l) => isOverdue(l, today)).length;
    const dueToday = active.filter((l) => isDueToday(l, today)).length;
    const won = leads.filter((l) => l.status === "won").length;
    return { active: active.length, overdue, dueToday, won };
  }, [leads, today]);

  if (!ready) {
    return (
      <div className="lead-app-shell mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16">
        <div className="flex flex-col items-center gap-3">
          <div className="brand-wordmark text-2xl">Lead Manager</div>
          <p className="text-sm text-[var(--ink-muted)]">Preparing your atelier…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="lead-app-shell relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-7 overflow-x-hidden px-4 py-5 sm:gap-9 sm:px-8 sm:py-8">
      <Masthead today={today} />

      {/* Hero stat band */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <StatTile eyebrow="Active" value={stats.active} tone="default" />
        <StatTile
          eyebrow="Overdue"
          value={stats.overdue}
          tone={stats.overdue > 0 ? "overdue" : "default"}
        />
        <StatTile eyebrow="Due today" value={stats.dueToday} tone="gold" />
        <StatTile eyebrow="Closed won" value={stats.won} tone="default" />
      </section>

      {/* Section toolbar — tabs left, add lead right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="atelier-tabs">
          <button
            type="button"
            className="atelier-tab"
            data-active={tab === "pipeline"}
            onClick={() => setTab("pipeline")}
          >
            Pipeline
          </button>
          <button
            type="button"
            className="atelier-tab"
            data-active={tab === "plan"}
            onClick={() => setTab("plan")}
          >
            Plan
          </button>
        </div>
        <LeadFormDialog
          mode="create"
          trigger={
            <button type="button" className="atelier-btn-gold">
              <span aria-hidden="true">＋</span>
              <span>New lead</span>
            </button>
          }
        />
      </div>

      <div className="min-h-0 flex-1 pb-24 sm:pb-8">
        {tab === "pipeline" ? (
          <PipelineTab />
        ) : (
          <PlanTab planSub={planSub} onPlanSubChange={setPlanSub} />
        )}
      </div>

      <FootNote />

      {/* Mobile floating nav (hidden ≥ sm via CSS) */}
      <nav className="atelier-mobile-nav" aria-label="Primary">
        <button
          type="button"
          data-active={tab === "pipeline"}
          onClick={() => setTab("pipeline")}
        >
          Pipeline
        </button>
        <button
          type="button"
          data-active={tab === "plan"}
          onClick={() => setTab("plan")}
        >
          Plan
        </button>
      </nav>

      <AiAssistantFab surface={surface} context={assistantContext} />
    </div>
  );
}

function Masthead(props: { today: string }) {
  let dateLabel: string | null = null;
  try {
    dateLabel = format(parseISO(props.today), "EEEE, MMMM d");
  } catch {
    /* ignore */
  }

  return (
    <header className="flex flex-col gap-5 border-b border-[var(--hairline)] pb-7">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex flex-col gap-1.5">
          <span className="eyebrow">The AI Solopreneur System</span>
          <h1 className="brand-wordmark text-[clamp(2.4rem,7vw,3.5rem)] leading-[0.95]">
            Lead Manager
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {dateLabel ? (
          <span className="text-sm text-[var(--ink-soft)]">
            <span className="text-[var(--gold)] mr-1.5" aria-hidden="true">
              ✦
            </span>
            {dateLabel}
          </span>
        ) : null}
        <span className="hidden h-3 w-px bg-[var(--hairline-strong)] sm:inline-block" />
        <p className="text-sm text-[var(--ink-muted)] max-w-md leading-snug">
          AI-assisted follow-up. Know who to contact, when, and what to say next.
        </p>
      </div>
    </header>
  );
}

function StatTile(props: {
  eyebrow: string;
  value: number;
  tone: "default" | "gold" | "overdue";
}) {
  return (
    <div className="atelier-stat">
      <span className="eyebrow">{props.eyebrow}</span>
      <span
        className="atelier-stat-value"
        data-tone={props.tone === "default" ? undefined : props.tone}
      >
        {props.value.toLocaleString()}
      </span>
    </div>
  );
}

function FootNote() {
  return (
    <p className="mt-4 text-center text-xs text-[var(--ink-muted)] sm:text-left">
      Tap the gold ✦ assistant to copy prompts for ChatGPT or Claude. Nothing
      leaves this app.
    </p>
  );
}
