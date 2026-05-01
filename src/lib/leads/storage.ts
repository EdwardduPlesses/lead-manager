import type { Lead, LeadStore } from "./types";

const STORAGE_KEY = "operance-lead-manager-v1";

export function emptyStore(): LeadStore {
  return { leads: [], interactions: [], plannedActions: [] };
}

export function loadLeadStore(): LeadStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<LeadStore>;
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      interactions: Array.isArray(parsed.interactions) ? parsed.interactions : [],
      plannedActions: Array.isArray(parsed.plannedActions) ? parsed.plannedActions : [],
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

export function buildLead(input: Omit<Lead, "id" | "createdAt" | "updatedAt">): Lead {
  const t = nowIsoUtc();
  return {
    ...input,
    id: newLeadId(),
    createdAt: t,
    updatedAt: t,
  };
}

export function touchLead(lead: Lead): Lead {
  return { ...lead, updatedAt: nowIsoUtc() };
}
