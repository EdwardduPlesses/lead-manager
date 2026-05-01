import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { FollowUpPriority, Interaction, InteractionType, Lead, LeadStatus, LeadStore, PlannedAction } from "./types";
import type { LeadManagerScope } from "./server-scope";

type DbLeadRow = {
  id: string;
  whop_user_id: string;
  experience_id: string;
  name: string;
  platform: string;
  handle_or_link: string;
  notes: string;
  status: string;
  first_contact_date: string | null;
  last_contacted_date: string | null;
  next_follow_up_date: string | null;
  follow_up_priority: string;
  timezone: string;
  created_at: string;
  updated_at: string;
};

type DbInteractionRow = {
  id: string;
  lead_id: string;
  occurred_at: string;
  type: string;
  summary: string | null;
};

type DbPlannedActionRow = {
  id: string;
  lead_id: string;
  action_type: string;
  suggested_date: string | null;
  priority: string | null;
  message_angle: string | null;
  notes: string | null;
  source: string;
  created_at: string;
};

function mapLead(row: DbLeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
    platform: row.platform,
    handleOrLink: row.handle_or_link,
    notes: row.notes,
    status: row.status as LeadStatus,
    firstContactDate: row.first_contact_date,
    lastContactedDate: row.last_contacted_date,
    nextFollowUpDate: row.next_follow_up_date,
    followUpPriority: row.follow_up_priority as FollowUpPriority,
    timezone: row.timezone,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapInteraction(row: DbInteractionRow): Interaction {
  return {
    id: row.id,
    leadId: row.lead_id,
    occurredAt: row.occurred_at,
    type: row.type as InteractionType,
    summary: row.summary ?? "",
  };
}

function mapPlanned(row: DbPlannedActionRow): PlannedAction {
  return {
    id: row.id,
    leadId: row.lead_id,
    actionType: row.action_type,
    suggestedDate: row.suggested_date,
    priority: row.priority,
    messageAngle: row.message_angle,
    notes: row.notes,
    source: row.source as PlannedAction["source"],
    createdAt: row.created_at,
  };
}

export async function supabaseFetchStore(scope: LeadManagerScope): Promise<LeadStore> {
  const db = getSupabaseAdmin();
  const { data: leadRows, error: le } = await db
    .from("lm_leads")
    .select("*")
    .eq("whop_user_id", scope.userId)
    .eq("experience_id", scope.experienceId)
    .order("updated_at", { ascending: false });
  if (le) throw le;
  const leads = (leadRows as DbLeadRow[] | null)?.map(mapLead) ?? [];
  const leadIds = leads.map((l) => l.id);
  if (leadIds.length === 0) {
    return { leads: [], interactions: [], plannedActions: [] };
  }

  const { data: intRows, error: ie } = await db.from("lm_interactions").select("*").in("lead_id", leadIds);
  if (ie) throw ie;
  const interactions = (intRows as DbInteractionRow[] | null)?.map(mapInteraction) ?? [];

  const { data: paRows, error: pe } = await db.from("lm_planned_actions").select("*").in("lead_id", leadIds);
  if (pe) throw pe;
  const plannedActions = (paRows as DbPlannedActionRow[] | null)?.map(mapPlanned) ?? [];

  return { leads, interactions, plannedActions };
}

export async function supabaseInsertLead(scope: LeadManagerScope, lead: Lead): Promise<Lead> {
  const db = getSupabaseAdmin();
  const row = {
    id: lead.id,
    whop_user_id: scope.userId,
    experience_id: scope.experienceId,
    name: lead.name,
    platform: lead.platform,
    handle_or_link: lead.handleOrLink,
    notes: lead.notes,
    status: lead.status,
    first_contact_date: lead.firstContactDate,
    last_contacted_date: lead.lastContactedDate,
    next_follow_up_date: lead.nextFollowUpDate,
    follow_up_priority: lead.followUpPriority,
    timezone: lead.timezone,
    created_at: lead.createdAt,
    updated_at: lead.updatedAt,
  };
  const { error } = await db.from("lm_leads").insert(row);
  if (error) throw error;
  return lead;
}

export async function supabaseUpdateLead(
  scope: LeadManagerScope,
  id: string,
  patch: Partial<Omit<Lead, "id" | "createdAt">>,
): Promise<Lead> {
  const db = getSupabaseAdmin();
  const prev = await supabaseGetLead(scope, id);
  if (!prev) throw new Error("Lead not found");
  const next: Lead = {
    ...prev,
    ...patch,
    id: prev.id,
    createdAt: prev.createdAt,
    updatedAt: new Date().toISOString(),
  };
  const row: Record<string, unknown> = {
    name: next.name,
    platform: next.platform,
    handle_or_link: next.handleOrLink,
    notes: next.notes,
    status: next.status,
    first_contact_date: next.firstContactDate,
    last_contacted_date: next.lastContactedDate,
    next_follow_up_date: next.nextFollowUpDate,
    follow_up_priority: next.followUpPriority,
    timezone: next.timezone,
    updated_at: next.updatedAt,
  };
  const { error } = await db
    .from("lm_leads")
    .update(row)
    .eq("id", id)
    .eq("whop_user_id", scope.userId)
    .eq("experience_id", scope.experienceId);
  if (error) throw error;
  return next;
}

export async function supabaseGetLead(scope: LeadManagerScope, id: string): Promise<Lead | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("lm_leads")
    .select("*")
    .eq("id", id)
    .eq("whop_user_id", scope.userId)
    .eq("experience_id", scope.experienceId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return mapLead(data as DbLeadRow);
}

export async function supabaseDeleteLead(scope: LeadManagerScope, id: string): Promise<void> {
  const db = getSupabaseAdmin();
  const { error } = await db
    .from("lm_leads")
    .delete()
    .eq("id", id)
    .eq("whop_user_id", scope.userId)
    .eq("experience_id", scope.experienceId);
  if (error) throw error;
}

export async function supabaseInsertInteraction(scope: LeadManagerScope, row: Interaction): Promise<void> {
  const db = getSupabaseAdmin();
  await assertLeadOwned(scope, row.leadId);
  const { error } = await db.from("lm_interactions").insert({
    id: row.id,
    lead_id: row.leadId,
    occurred_at: row.occurredAt,
    type: row.type,
    summary: row.summary,
  });
  if (error) throw error;
}

export async function supabaseDeleteInteraction(scope: LeadManagerScope, id: string): Promise<void> {
  const db = getSupabaseAdmin();
  const { data: intr, error: e1 } = await db.from("lm_interactions").select("lead_id").eq("id", id).maybeSingle();
  if (e1) throw e1;
  if (!intr) return;
  await assertLeadOwned(scope, (intr as { lead_id: string }).lead_id);
  const { error } = await db.from("lm_interactions").delete().eq("id", id);
  if (error) throw error;
}

export async function supabaseInsertPlannedActions(scope: LeadManagerScope, rows: PlannedAction[]): Promise<void> {
  if (!rows.length) return;
  const db = getSupabaseAdmin();
  for (const r of rows) {
    await assertLeadOwned(scope, r.leadId);
  }
  const payload = rows.map((r) => ({
    id: r.id,
    lead_id: r.leadId,
    action_type: r.actionType,
    suggested_date: r.suggestedDate,
    priority: r.priority,
    message_angle: r.messageAngle,
    notes: r.notes,
    source: r.source,
    created_at: r.createdAt,
  }));
  const { error } = await db.from("lm_planned_actions").insert(payload);
  if (error) throw error;
}

async function assertLeadOwned(scope: LeadManagerScope, leadId: string): Promise<void> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("lm_leads")
    .select("id")
    .eq("id", leadId)
    .eq("whop_user_id", scope.userId)
    .eq("experience_id", scope.experienceId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Lead not found for scope");
}
