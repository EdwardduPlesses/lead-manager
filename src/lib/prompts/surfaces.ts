import type { PromptId } from "@/lib/prompts/registry";

export type AiSurface = "pipeline" | "plan-week" | "plan-timeline" | "lead";

const M01: PromptId[] = [
  "m01_cold_dm",
  "m01_followup_seq",
  "m01_email_subjects",
  "m01_email_body",
  "m01_objection",
  "m01_referral",
  "m01_linkedin",
  "m01_reengage",
];

const M02: PromptId[] = [
  "m02_proposal",
  "m02_pricing_tiers",
  "m02_scope",
  "m02_price_increase",
  "m02_value_justify",
  "m02_contract",
  "m02_upsell",
];

const M03: PromptId[] = [
  "m03_thread",
  "m03_linkedin_post",
  "m03_newsletter",
  "m03_calendar",
  "m03_repurpose",
  "m03_hooks",
  "m03_case_study",
  "m03_youtube",
  "m03_testimonial_req",
  "m03_seo",
];

const M04: PromptId[] = [
  "m04_weekly_plan",
  "m04_shutdown",
  "m04_project_breakdown",
  "m04_sop",
  "m04_monthly_review",
  "m04_decision",
  "m04_energy",
  "m04_90day",
];

const M05: PromptId[] = [
  "m05_onboarding",
  "m05_project_update",
  "m05_difficult",
  "m05_wrapup",
  "m05_boundary",
  "m05_invoice",
  "m05_checkin",
  "m05_offboard",
];

const M06: PromptId[] = [
  "m06_stress",
  "m06_niche",
  "m06_competitor",
  "m06_idea",
  "m06_revenue",
  "m06_brand",
];

const PIPELINE: PromptId[] = ["pipeline_improve", "pipeline_stuck", "pipeline_next"];

/** Prompts listed in the assistant FAB per screen. */
export const PROMPTS_BY_SURFACE: Record<AiSurface, PromptId[]> = {
  pipeline: [...PIPELINE, ...M06, ...M03, ...M02],
  "plan-week": [...M04],
  "plan-timeline": [
    "pipeline_stuck",
    "pipeline_next",
    "m04_monthly_review",
    "m04_decision",
    "m04_energy",
    "m05_project_update",
    "m05_checkin",
    "m06_revenue",
  ],
  lead: [...M01, ...M02, ...M05, "lead_summarize"],
};

export function promptsForSurface(surface: AiSurface): PromptId[] {
  return PROMPTS_BY_SURFACE[surface];
}
