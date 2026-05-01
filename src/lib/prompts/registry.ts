import type { Interaction, Lead, LeadStore } from "@/lib/leads/types";
import { LEAD_STATUS_LABEL, PRIORITY_LABEL } from "@/lib/leads/types";
import { PDF_ITERATION_HINT, T } from "@/lib/prompts/templates";

export type PromptId = keyof typeof T | "lead_summarize";

export type PromptContextLead = {
  kind: "lead";
  lead: Lead;
  interactions: Interaction[];
};

export type PromptContextWeekly = {
  kind: "weekly";
  store: LeadStore;
  todayIso: string;
};

export type PromptContextPipeline = {
  kind: "pipeline";
  store: LeadStore;
  todayIso: string;
};

export type PromptContext = PromptContextLead | PromptContextWeekly | PromptContextPipeline;

const PERSONA_PREFIX = `You are helping a solopreneur using lead tracking and follow-ups. Use the context below, fill any remaining bracketed fields with reasonable specifics or ask me to clarify in chat. Prefer outputs that are ready to paste into DMs, email, or docs.\n\n`;

export const PROMPT_GROUP: Record<PromptId, string> = {
  m01_cold_dm: "Outreach & DMs",
  m01_followup_seq: "Outreach & DMs",
  m01_email_subjects: "Outreach & DMs",
  m01_email_body: "Outreach & DMs",
  m01_objection: "Outreach & DMs",
  m01_referral: "Outreach & DMs",
  m01_linkedin: "Outreach & DMs",
  m01_reengage: "Outreach & DMs",
  m02_proposal: "Proposal & pricing",
  m02_pricing_tiers: "Proposal & pricing",
  m02_scope: "Proposal & pricing",
  m02_price_increase: "Proposal & pricing",
  m02_value_justify: "Proposal & pricing",
  m02_contract: "Proposal & pricing",
  m02_upsell: "Proposal & pricing",
  m03_thread: "Content creation",
  m03_linkedin_post: "Content creation",
  m03_newsletter: "Content creation",
  m03_calendar: "Content creation",
  m03_repurpose: "Content creation",
  m03_hooks: "Content creation",
  m03_case_study: "Content creation",
  m03_youtube: "Content creation",
  m03_testimonial_req: "Content creation",
  m03_seo: "Content creation",
  m04_weekly_plan: "Weekly planning",
  m04_shutdown: "Weekly planning",
  m04_project_breakdown: "Weekly planning",
  m04_sop: "Weekly planning",
  m04_monthly_review: "Weekly planning",
  m04_decision: "Weekly planning",
  m04_energy: "Weekly planning",
  m04_90day: "Weekly planning",
  m05_onboarding: "Client communication",
  m05_project_update: "Client communication",
  m05_difficult: "Client communication",
  m05_wrapup: "Client communication",
  m05_boundary: "Client communication",
  m05_invoice: "Client communication",
  m05_checkin: "Client communication",
  m05_offboard: "Client communication",
  m06_stress: "Strategy & positioning",
  m06_niche: "Strategy & positioning",
  m06_competitor: "Strategy & positioning",
  m06_idea: "Strategy & positioning",
  m06_revenue: "Strategy & positioning",
  m06_brand: "Strategy & positioning",
  pipeline_improve: "Pipeline",
  pipeline_stuck: "Pipeline",
  pipeline_next: "Pipeline",
  lead_summarize: "This lead",
};

export const PROMPT_LABEL: Record<PromptId, string> = {
  m01_cold_dm: "Cold DM opener",
  m01_followup_seq: "3-message follow-up sequence",
  m01_email_subjects: "Cold email subject lines (×5)",
  m01_email_body: "Cold email body (<150 words)",
  m01_objection: "Objection handler reply",
  m01_referral: "Referral ask message",
  m01_linkedin: "LinkedIn connection note",
  m01_reengage: "Re-engagement (cold lead)",
  m02_proposal: "One-page proposal",
  m02_pricing_tiers: "3-tier pricing structure",
  m02_scope: "Scope of work",
  m02_price_increase: "Price increase announcement",
  m02_value_justify: "“Too expensive” reply",
  m02_contract: "Contract summary (plain English)",
  m02_upsell: "Soft upsell to existing client",
  m03_thread: "X / Twitter thread (7 tweets)",
  m03_linkedin_post: "LinkedIn insight post",
  m03_newsletter: "Newsletter issue (~600 words)",
  m03_calendar: "30-day content calendar",
  m03_repurpose: "Repurpose one piece → 5 formats",
  m03_hooks: "10 hook variations",
  m03_case_study: "Case study writer",
  m03_youtube: "YouTube / podcast outline + intro",
  m03_testimonial_req: "Testimonial request message",
  m03_seo: "SEO blog outline",
  m04_weekly_plan: "Weekly plan builder",
  m04_shutdown: "Daily shutdown routine",
  m04_project_breakdown: "Project breakdown",
  m04_sop: "SOP writer",
  m04_monthly_review: "Monthly business review",
  m04_decision: "Decision framework",
  m04_energy: "Energy audit",
  m04_90day: "90-day goal setter",
  m05_onboarding: "Onboarding welcome email",
  m05_project_update: "Weekly project update",
  m05_difficult: "Difficult client reply",
  m05_wrapup: "Project completion email",
  m05_boundary: "Boundary-setting message",
  m05_invoice: "Invoice follow-up (3 stages)",
  m05_checkin: "Past-client check-in",
  m05_offboard: "Off-boarding message",
  m06_stress: "Business model stress-test",
  m06_niche: "Niche positioning sharpener",
  m06_competitor: "Competitor gap analysis",
  m06_idea: "Idea validator (quick)",
  m06_revenue: "Revenue lever finder",
  m06_brand: "Personal brand audit",
  pipeline_improve: "Improve my pipeline",
  pipeline_stuck: "Find stuck leads",
  pipeline_next: "Next best actions (whole pipeline)",
  lead_summarize: "Summarize this lead (5 bullets)",
};

function footer(): string {
  return `\n\n---\n${PDF_ITERATION_HINT}`;
}

function leadSummary(lead: Lead): string {
  return [
    `Name: ${lead.name}`,
    `Platform: ${lead.platform}`,
    `Handle / link: ${lead.handleOrLink}`,
    `Status: ${LEAD_STATUS_LABEL[lead.status]}`,
    `First contact: ${lead.firstContactDate ?? "—"}`,
    `Last contacted: ${lead.lastContactedDate ?? "—"}`,
    `Next follow-up: ${lead.nextFollowUpDate ?? "—"}`,
    `Priority: ${PRIORITY_LABEL[lead.followUpPriority]}`,
    `Timezone (planning): ${lead.timezone}`,
    `Notes:\n${lead.notes || "—"}`,
  ].join("\n");
}

function timelineBlock(interactions: Interaction[]): string {
  if (!interactions.length) return "No logged interactions yet.";
  return interactions
    .slice(0, 12)
    .map((i) => `- ${i.occurredAt.slice(0, 10)} [${i.type}] ${i.summary}`)
    .join("\n");
}

function rosterBlock(leads: Lead[]): string {
  if (!leads.length) return "No leads in the list.";
  return leads
    .map(
      (l) =>
        `- ${l.name} | ${LEAD_STATUS_LABEL[l.status]} | next: ${l.nextFollowUpDate ?? "—"} | pri: ${PRIORITY_LABEL[l.followUpPriority]}`,
    )
    .join("\n");
}

function platformChannel(lead: Lead): string {
  const p = lead.platform.toLowerCase();
  if (p.includes("linkedin")) return "LinkedIn";
  if (p.includes("twitter") || p.includes("x")) return "Twitter/X";
  if (p.includes("instagram")) return "Instagram";
  return `${lead.platform} (pick the closest channel)`;
}

function nicheLine(lead: Lead): string {
  const n = lead.notes?.trim();
  if (n && n.length > 0) return `Infer role/niche and pain points from notes; if unclear, note what to ask them: ${n.slice(0, 400)}`;
  return "Add role/niche and pain point in the lead notes for best results — for now, infer cautiously from the handle/platform.";
}

function offerLine(lead: Lead): string {
  const n = lead.notes?.trim();
  return n && n.length > 80 ? `Use notes as context for my offer/value prop: ${n.slice(0, 600)}` : "[DESCRIBE YOUR OFFER — add to lead notes for richer context]";
}

/** Substitute m01/m02 bracket hints with lead-derived lines (still leaves some [BRACKET] where needed). */
function personalizeForLead(template: string, lead: Lead): string {
  const name = lead.name;
  const platform = platformChannel(lead);
  return template
    .replace(/\[NAME\]/g, name)
    .replace(/\[CLIENT NAME\]/g, name)
    .replace(/\[Twitter\/X \/ LinkedIn \/ Instagram\]/g, platform)
    .replace(/\[JOB TITLE\/NICHE\]/g, nicheLine(lead))
    .replace(/\[PAIN POINT\]/g, nicheLine(lead))
    .replace(/\[DESCRIBE YOUR OFFER\]/g, offerLine(lead))
    .replace(/\[DESCRIBE YOUR SERVICE\]/g, offerLine(lead))
    .replace(/\[DESCRIBE SERVICE\]/g, offerLine(lead))
    .replace(/\[DESCRIBE YOUR SERVICE\/OFFER\]/g, offerLine(lead))
    .replace(/\[IDEAL CLIENT DESCRIPTION\]/g, `Someone like this lead: ${lead.platform}, context in notes.`)
    .replace(/\[DESCRIBE PROBLEM\]/g, lead.notes?.trim() ? lead.notes!.slice(0, 500) : "[Their problem — add to notes]")
    .replace(/\[DESCRIBE SOLUTION\]/g, "[My proposed approach — add specifics or use notes]")
    .replace(/\[TIMELINE\]/g, lead.nextFollowUpDate ? `Next touch: ${lead.nextFollowUpDate}` : "[TIMELINE]")
    .replace(/\[PRICE\]/g, "[INVESTMENT]")
    .replace(/\[YOUR PRICE\]/g, "[YOUR QUOTED PRICE]")
    .replace(/\[YOUR SERVICE\]/g, offerLine(lead))
    .replace(/\[PASTE OBJECTION\]/g, "[Paste their latest objection here]")
    .replace(/\[JOB TITLE\]/g, "[ROLE — from research or notes]")
    .replace(/\[COMPANY\]/g, "[COMPANY if known]")
    .replace(/\[BRIEF DETAIL\]/g, "[Something specific they posted or did]")
    .replace(/\[YOUR REASON\]/g, `Thoughtful outreach after engaging on ${lead.platform}`)
    .replace(/\[YOUR OFFER\]/g, offerLine(lead))
    .replace(/\[TIMEFRAME\]/g, lead.lastContactedDate ? `since last contact (${lead.lastContactedDate})` : "[TIMEFRAME]")
    .replace(/\[CURRENT SERVICE\]/g, offerLine(lead))
    .replace(/\[NEW SERVICE\/ADD-ON\]/g, "[NEW OFFER]")
    .replace(/\[DESCRIBE PROJECT\]/g, lead.notes?.trim() ? lead.notes!.slice(0, 300) : "[PROJECT]")
    .replace(/\[DATE\]/g, lead.nextFollowUpDate ?? "[DATE]");
}

function fillContentForLead(template: string, lead: Lead): string {
  const note = lead.notes?.trim().slice(0, 500) || "this prospect";
  return template
    .replace("[YOUR NICHE]", nicheLine(lead))
    .replace("[DESCRIBE AUDIENCE]", `People like ${lead.name} (${lead.platform})`)
    .replace("[TOPIC/IDEA/LESSON]", note)
    .replace("[YOUR INSIGHT OR LESSON]", `Lesson tied to context: ${note}`)
    .replace("[TOPIC]", `Angle related to ${lead.name}`)
    .replace("[PASTE YOUR CONTENT]", `Notes / context to repurpose:\n${note}`)
    .replace("[NAME/ANONYMOUS]", lead.name)
    .replace("[DESCRIBE BEFORE]", "Infer from notes and interactions where possible.")
    .replace("[DESCRIBE YOUR WORK]", offerLine(lead))
    .replace("[SPECIFIC MEASURABLE RESULT]", "[Add measurable result if known]")
    .replace("[TARGET KEYWORD]", "[Primary keyword]")
    .replace("[AUDIENCE]", `Audience aligned with ${lead.platform}`)
    .replace("[CLIENT NAME]", lead.name)
    .replace("[PROJECT/SERVICE]", offerLine(lead))
    .replace("[DESCRIBE RESULT]", "[Result achieved]");
}

function leadHeader(lead: Lead, interactions: Interaction[]): string {
  return `--- Lead context ---\n${leadSummary(lead)}\n\n--- Recent interactions ---\n${timelineBlock(interactions)}\n\n--- Task ---\n`;
}

function weeklyHeader(store: LeadStore, todayIso: string): string {
  return `Today (local calendar): ${todayIso}\n\n--- Pipeline roster ---\n${rosterBlock(store.leads)}\n\n`;

}

function pipelineHeader(store: LeadStore, todayIso: string): string {
  const recent = [...store.interactions]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 15)
    .map((i) => {
      const ln = store.leads.find((l) => l.id === i.leadId)?.name ?? i.leadId;
      return `- ${i.occurredAt.slice(0, 10)} ${ln} [${i.type}] ${i.summary}`;
    })
    .join("\n");
  const hint = recent.length ? recent : "No recent interactions logged.";
  return `Today (local calendar): ${todayIso}\n\n--- Pipeline roster ---\n${rosterBlock(store.leads)}\n\n--- Recent interactions (sample) ---\n${hint}\n\n--- Task ---\n`;
}

function fillM04FromRoster(template: string, store: LeadStore, todayIso: string): string {
  const roster = rosterBlock(store.leads);
  return template
    .replace("[LIST GOALS]", `Prioritize follow-ups and deals from this roster:\n${roster}`)
    .replace("[PASTE TASK LIST]", roster)
    .replace("[LIST]", `[Infer from roster / next steps]\n${roster}`)
    .replace("[LIST EVERYTHING YOU DO]", `Include typical solopreneur work blocks plus one row per active lead if helpful:\n${roster}`)
    .replace("[MONTH]", todayIso.slice(0, 7))
    .replace("[DESCRIBE YOUR SERVICE/BUSINESS]", "[Use your real offer — roster is context only]")
    .replace("[TARGET CLIENT]", "[Describe ICP]")
    .replace("[PRICING MODEL]", "[How you charge]")
    .replace("[AMOUNT]", "[Approx revenue]")
    .replace("[DESCRIBE DECISION]", "[What you are deciding]")
    .replace("[LIST OPTIONS]", "[Options]")
    .replace("[ANY RELEVANT BACKGROUND]", `Pipeline snapshot:\n${roster}`)
    .replace("[DESCRIBE GOAL]", "[90-day goal]")
    .replace("[YOUR WHY]", "[Why it matters]")
    .replace("[DATE]", todayIso);
}

/** m03/m06: pipeline context; niche from aggregate */
function fillContentStrategy(template: string, store: LeadStore): string {
  const sample = store.leads
    .slice(0, 8)
    .map((l) => `${l.name} (${LEAD_STATUS_LABEL[l.status]})`)
    .join(", ");
  return template
    .replace("[YOUR NICHE]", sample ? `Solopreneur pipeline context: ${sample}. Refine niche from this.` : "[YOUR NICHE]")
    .replace("[DESCRIBE AUDIENCE]", "[Audience matching your pipeline]")
    .replace("[TOPIC/IDEA/LESSON]", "[Topic]")
    .replace("[YOUR INSIGHT OR LESSON]", "[Insight]")
    .replace("[TOPIC]", "[Topic]")
    .replace("[PASTE YOUR CONTENT]", "[Paste content]")
    .replace("[NAME/ANONYMOUS]", "[Name]")
    .replace("[DESCRIBE BEFORE]", "[Before]")
    .replace("[DESCRIBE YOUR WORK]", "[What you did]")
    .replace("[SPECIFIC MEASURABLE RESULT]", "[Result]")
    .replace("[TARGET KEYWORD]", "[Keyword]")
    .replace("[AUDIENCE]", "[Audience]")
    .replace("[X] minutes", "[15–20] minutes")
    .replace("[YouTube video / podcast episode]", "YouTube video or podcast episode")
    .replace("[conversational / authoritative / motivational]", "conversational")
    .replace("[HOW YOU CURRENTLY DESCRIBE WHAT YOU DO]", "[Current positioning]")
    .replace("[WHO YOU SERVE]", "[Audience]")
    .replace("[OUTCOME]", "[Main outcome]")
    .replace("[NAME OR DESCRIBE]", "[Competitor]")
    .replace("[DESCRIBE]", "[Details]")
    .replace("[PRICE RANGE]", "[If known]")
    .replace("[DESCRIBE OR PASTE EXAMPLES]", "[Messaging style]")
    .replace("[DESCRIBE YOUR IDEA]", "[Idea]")
    .replace("[LIST WITH PRICES]", "[Services + prices]")
    .replace("[NUMBER]", "[Number]")
    .replace("[LIST]", `Active leads: ${store.leads.length}. Top names: ${sample || "—"}`)
    .replace("[NAME OR HANDLE]", "[Your handle]")
    .replace("[PASTE BIO]", "[Bio]")
    .replace("[CLIENT NAME]", "[Pick a name from the roster above]")
    .replace("[PROJECT/SERVICE]", "[Project]")
    .replace("[DESCRIBE RESULT]", "[Result]");
}

function m05PipelineTemplate(template: string): string {
  return `${template}\n\n(Replace [CLIENT NAME] and bracketed fields using a specific contact from the roster above.)`;
}

export function buildPrompt(id: PromptId, ctx: PromptContext): string {
  if (id === "lead_summarize") {
    if (ctx.kind !== "lead") {
      const head =
        ctx.kind === "weekly"
          ? weeklyHeader(ctx.store, ctx.todayIso)
          : pipelineHeader(ctx.store, ctx.todayIso);
      return `${PERSONA_PREFIX}Open a lead for auto-filled context. Or paste details after this snapshot:\n\n${head}Summarize in 5 bullets: who they are, deal stage, risks, opportunity, next step.\n${footer()}`;
    }
    const { lead, interactions } = ctx;
    return `${PERSONA_PREFIX}${leadHeader(lead, interactions)}Summarize this lead in 5 bullets for my notes: who they are, where we are in the deal, risks, opportunity, and one concrete next step.\n${footer()}`;
  }

  if (ctx.kind === "lead") {
    const { lead, interactions } = ctx;
    const head = leadHeader(lead, interactions);
    if (!(id in T)) {
      return `${PERSONA_PREFIX}${head}This prompt is not available on the lead screen.\n${footer()}`;
    }
    const raw = T[id as keyof typeof T];
    if (id.startsWith("pipeline_")) {
      return `${PERSONA_PREFIX}${head}For pipeline-wide prompts, open the assistant from the Pipeline tab.\n${footer()}`;
    }
    if (id.startsWith("m01_") || id.startsWith("m02_") || id.startsWith("m05_")) {
      return `${PERSONA_PREFIX}${head}${personalizeForLead(raw, lead)}\n${footer()}`;
    }
    if (id.startsWith("m03_")) {
      return `${PERSONA_PREFIX}${head}${fillContentForLead(raw, lead)}\n${footer()}`;
    }
    if (id.startsWith("m04_") || id.startsWith("m06_")) {
      return `${PERSONA_PREFIX}${head}${raw}\n\nAnchor your answer to this lead and the interaction log above.\n${footer()}`;
    }
    return `${PERSONA_PREFIX}${head}${raw}\n${footer()}`;
  }

  if (ctx.kind === "weekly") {
    const { store, todayIso } = ctx;
    const head = weeklyHeader(store, todayIso);
    if (!(id in T)) {
      return `${PERSONA_PREFIX}${head}\n${footer()}`;
    }
    const raw = T[id as keyof typeof T];
    if (id.startsWith("m04_")) {
      return `${PERSONA_PREFIX}${head}${fillM04FromRoster(raw, store, todayIso)}\n${footer()}`;
    }
    if (id.startsWith("pipeline_")) {
      return `${PERSONA_PREFIX}${pipelineHeader(store, todayIso)}${raw}\n${footer()}`;
    }
    return `${PERSONA_PREFIX}${head}${raw}\n${footer()}`;
  }

  const { store, todayIso } = ctx;
  const head = pipelineHeader(store, todayIso);
  if (!(id in T)) {
    return `${PERSONA_PREFIX}${head}\n${footer()}`;
  }
  const raw = T[id as keyof typeof T];

  if (id.startsWith("m03_") || id.startsWith("m06_")) {
    return `${PERSONA_PREFIX}${head}${fillContentStrategy(raw, store)}\n${footer()}`;
  }
  if (id.startsWith("m05_")) {
    return `${PERSONA_PREFIX}${head}${m05PipelineTemplate(raw)}\n${footer()}`;
  }
  if (id.startsWith("m02_")) {
    return `${PERSONA_PREFIX}${head}${raw}\n\nUse the roster above for names and deal stages.\n${footer()}`;
  }
  if (id.startsWith("m01_")) {
    return `${PERSONA_PREFIX}${head}${raw}\n\nFill names from the roster, or open a lead for a pre-filled prompt.\n${footer()}`;
  }
  if (id.startsWith("m04_")) {
    return `${PERSONA_PREFIX}${head}${fillM04FromRoster(raw, store, todayIso)}\n${footer()}`;
  }
  return `${PERSONA_PREFIX}${head}${raw}\n${footer()}`;
}
