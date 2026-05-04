import type { Lead, LeadStore, Product, ProductRevenue } from "./types";
import { normalizeLeadStatus } from "./types";

export type LeadInput = Omit<
  Lead,
  "id" | "createdAt" | "updatedAt" | "statusTimestamps" | "statusNotes" | "nextActionSuggestion"
> &
  Partial<Pick<Lead, "statusTimestamps" | "statusNotes" | "nextActionSuggestion">>;

export type ProductInput = Omit<
  Product,
  "id" | "createdAt" | "updatedAt" | "statusTimestamps" | "statusNotes" | "revisionHistory"
> &
  Partial<Pick<Product, "statusTimestamps" | "statusNotes" | "revisionHistory">>;

const STORAGE_KEY = "operance-lead-manager-v1";

export function emptyStore(): LeadStore {
  return { leads: [], interactions: [], plannedActions: [], products: [], productRevenue: [] };
}

export function loadLeadStore(): LeadStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<LeadStore>;
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads.map(normalizeLead) : [],
      interactions: Array.isArray(parsed.interactions) ? parsed.interactions : [],
      plannedActions: Array.isArray(parsed.plannedActions) ? parsed.plannedActions : [],
      products: Array.isArray(parsed.products) ? parsed.products.map(normalizeProduct) : [],
      productRevenue: Array.isArray(parsed.productRevenue) ? parsed.productRevenue : [],
    };
  } catch {
    return emptyStore();
  }
}

export function saveLeadStore(store: LeadStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // quota
  }
}

export function nowIsoUtc(): string {
  return new Date().toISOString();
}

export function newLeadId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `lead-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function newEntityId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function buildLead(input: LeadInput): Lead {
  const t = nowIsoUtc();
  return {
    ...input,
    id: newLeadId(),
    statusTimestamps: input.statusTimestamps ?? { [input.status]: t },
    statusNotes: input.statusNotes ?? {},
    nextActionSuggestion: input.nextActionSuggestion ?? null,
    createdAt: t,
    updatedAt: t,
  };
}

export function touchLead(lead: Lead): Lead {
  return { ...lead, updatedAt: nowIsoUtc() };
}

export function buildProduct(input: ProductInput): Product {
  const t = nowIsoUtc();
  return {
    ...input,
    id: newEntityId(),
    statusTimestamps: input.statusTimestamps ?? { [input.status]: t },
    statusNotes: input.statusNotes ?? {},
    revisionHistory: input.revisionHistory ?? [],
    createdAt: t,
    updatedAt: t,
  };
}

export function touchProduct(product: Product): Product {
  return { ...product, updatedAt: nowIsoUtc() };
}

export function buildProductRevenue(
  input: Omit<ProductRevenue, "id" | "revenue"> & { revenue?: number },
): ProductRevenue {
  return {
    ...input,
    id: newEntityId(),
    revenue: input.revenue ?? input.price * input.unitsSold,
  };
}

function normalizeLead(lead: Lead): Lead {
  const status = normalizeLeadStatus(lead.status);
  return {
    ...lead,
    status,
    statusTimestamps: lead.statusTimestamps ?? {},
    statusNotes: lead.statusNotes ?? {},
    nextActionSuggestion: lead.nextActionSuggestion ?? null,
  };
}

function normalizeProduct(product: Product): Product {
  return {
    ...product,
    blueprintJson: product.blueprintJson ?? {},
    contentJson: product.contentJson ?? {},
    assetsJson: product.assetsJson ?? {},
    statusTimestamps: product.statusTimestamps ?? {},
    statusNotes: product.statusNotes ?? {},
    revisionHistory: product.revisionHistory ?? [],
  };
}
