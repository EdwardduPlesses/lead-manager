import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  FollowUpPriority,
  Interaction,
  InteractionType,
  Lead,
  LeadStore,
  PlannedAction,
  Product,
  ProductRevenue,
  ProductStatus,
  ProductType,
} from "./types";
import { normalizeLeadStatus } from "./types";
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
  status_timestamps: Record<string, string> | null;
  status_notes: Record<string, string> | null;
  next_action_suggestion: string | null;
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

type DbProductRow = {
  id: string;
  creator_id: string;
  name: string;
  type: string;
  audience: string;
  core_promise: string;
  transformation: string;
  pricing: string;
  status: string;
  blueprint_json: Record<string, unknown> | null;
  content_json: Record<string, unknown> | null;
  assets_json: Record<string, unknown> | null;
  status_timestamps: Record<string, string> | null;
  status_notes: Record<string, string> | null;
  revision_history: Product["revisionHistory"] | null;
  created_at: string;
  updated_at: string;
};

type DbProductRevenueRow = {
  id: string;
  product_id: string;
  creator_name: string;
  price: number;
  units_sold: number;
  revenue: number;
  your_cut: number;
  date: string;
};

function mapLead(row: DbLeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
    platform: row.platform,
    handleOrLink: row.handle_or_link,
    notes: row.notes,
    status: normalizeLeadStatus(row.status),
    firstContactDate: row.first_contact_date,
    lastContactedDate: row.last_contacted_date,
    nextFollowUpDate: row.next_follow_up_date,
    followUpPriority: row.follow_up_priority as FollowUpPriority,
    timezone: row.timezone,
    statusTimestamps: row.status_timestamps ?? {},
    statusNotes: row.status_notes ?? {},
    nextActionSuggestion: row.next_action_suggestion,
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

function mapProduct(row: DbProductRow): Product {
  return {
    id: row.id,
    creatorId: row.creator_id,
    name: row.name,
    type: row.type as ProductType,
    audience: row.audience,
    corePromise: row.core_promise,
    transformation: row.transformation,
    pricing: row.pricing,
    status: row.status as ProductStatus,
    blueprintJson: row.blueprint_json ?? {},
    contentJson: row.content_json ?? {},
    assetsJson: row.assets_json ?? {},
    statusTimestamps: row.status_timestamps ?? {},
    statusNotes: row.status_notes ?? {},
    revisionHistory: row.revision_history ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProductRevenue(row: DbProductRevenueRow): ProductRevenue {
  return {
    id: row.id,
    productId: row.product_id,
    creatorName: row.creator_name,
    price: Number(row.price),
    unitsSold: Number(row.units_sold),
    revenue: Number(row.revenue),
    yourCut: Number(row.your_cut),
    date: row.date,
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
    return { leads: [], interactions: [], plannedActions: [], products: [], productRevenue: [] };
  }

  const { data: intRows, error: ie } = await db.from("lm_interactions").select("*").in("lead_id", leadIds);
  if (ie) throw ie;
  const interactions = (intRows as DbInteractionRow[] | null)?.map(mapInteraction) ?? [];

  const { data: paRows, error: pe } = await db.from("lm_planned_actions").select("*").in("lead_id", leadIds);
  if (pe) throw pe;
  const plannedActions = (paRows as DbPlannedActionRow[] | null)?.map(mapPlanned) ?? [];

  const { data: productRows, error: prde } = await db
    .from("products")
    .select("*")
    .in("creator_id", leadIds)
    .order("updated_at", { ascending: false });
  if (prde) throw prde;
  const products = (productRows as DbProductRow[] | null)?.map(mapProduct) ?? [];
  const productIds = products.map((p) => p.id);

  let productRevenue: ProductRevenue[] = [];
  if (productIds.length > 0) {
    const { data: revRows, error: re } = await db
      .from("product_revenue")
      .select("*")
      .in("product_id", productIds)
      .order("date", { ascending: false });
    if (re) throw re;
    productRevenue = (revRows as DbProductRevenueRow[] | null)?.map(mapProductRevenue) ?? [];
  }

  return { leads, interactions, plannedActions, products, productRevenue };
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
    status_timestamps: lead.statusTimestamps,
    status_notes: lead.statusNotes,
    next_action_suggestion: lead.nextActionSuggestion,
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
    status_timestamps: next.statusTimestamps,
    status_notes: next.statusNotes,
    next_action_suggestion: next.nextActionSuggestion,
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

export async function supabaseInsertProduct(scope: LeadManagerScope, product: Product): Promise<Product> {
  const db = getSupabaseAdmin();
  await assertLeadOwned(scope, product.creatorId);
  const { error } = await db.from("products").insert({
    id: product.id,
    creator_id: product.creatorId,
    name: product.name,
    type: product.type,
    audience: product.audience,
    core_promise: product.corePromise,
    transformation: product.transformation,
    pricing: product.pricing,
    status: product.status,
    blueprint_json: product.blueprintJson,
    content_json: product.contentJson,
    assets_json: product.assetsJson,
    status_timestamps: product.statusTimestamps,
    status_notes: product.statusNotes,
    revision_history: product.revisionHistory,
    created_at: product.createdAt,
    updated_at: product.updatedAt,
  });
  if (error) throw error;
  return product;
}

export async function supabaseUpdateProduct(
  scope: LeadManagerScope,
  id: string,
  patch: Partial<Omit<Product, "id" | "createdAt">>,
): Promise<Product> {
  const prev = await supabaseGetProduct(scope, id);
  if (!prev) throw new Error("Product not found");
  const next: Product = {
    ...prev,
    ...patch,
    id: prev.id,
    createdAt: prev.createdAt,
    updatedAt: new Date().toISOString(),
  };
  const db = getSupabaseAdmin();
  const { error } = await db
    .from("products")
    .update({
      creator_id: next.creatorId,
      name: next.name,
      type: next.type,
      audience: next.audience,
      core_promise: next.corePromise,
      transformation: next.transformation,
      pricing: next.pricing,
      status: next.status,
      blueprint_json: next.blueprintJson,
      content_json: next.contentJson,
      assets_json: next.assetsJson,
      status_timestamps: next.statusTimestamps,
      status_notes: next.statusNotes,
      revision_history: next.revisionHistory,
      updated_at: next.updatedAt,
    })
    .eq("id", id);
  if (error) throw error;
  return next;
}

export async function supabaseGetProduct(scope: LeadManagerScope, id: string): Promise<Product | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const product = mapProduct(data as DbProductRow);
  await assertLeadOwned(scope, product.creatorId);
  return product;
}

export async function supabaseDeleteProduct(scope: LeadManagerScope, id: string): Promise<void> {
  const product = await supabaseGetProduct(scope, id);
  if (!product) return;
  const db = getSupabaseAdmin();
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) throw error;
}

export async function supabaseInsertProductRevenue(
  scope: LeadManagerScope,
  row: ProductRevenue,
): Promise<ProductRevenue> {
  const product = await supabaseGetProduct(scope, row.productId);
  if (!product) throw new Error("Product not found");
  const db = getSupabaseAdmin();
  const { error } = await db.from("product_revenue").insert({
    id: row.id,
    product_id: row.productId,
    creator_name: row.creatorName,
    price: row.price,
    units_sold: row.unitsSold,
    revenue: row.revenue,
    your_cut: row.yourCut,
    date: row.date,
  });
  if (error) throw error;
  return row;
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
