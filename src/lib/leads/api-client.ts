import type { Interaction, Lead, LeadStore, PlannedAction } from "./types";

export async function apiFetchLeadManagerStore(): Promise<LeadStore> {
  const res = await fetch("/api/lead-manager/data", { cache: "no-store" });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || res.statusText);
  }
  return res.json() as Promise<LeadStore>;
}

export async function apiCreateLead(lead: Lead): Promise<Lead> {
  const res = await fetch("/api/lead-manager/leads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lead }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<Lead>;
}

export async function apiPatchLead(id: string, patch: Partial<Omit<Lead, "id" | "createdAt">>): Promise<Lead> {
  const res = await fetch(`/api/lead-manager/leads/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ patch }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as { lead: Lead };
  return data.lead;
}

export async function apiDeleteLead(id: string): Promise<void> {
  const res = await fetch(`/api/lead-manager/leads/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiPostInteraction(interaction: Interaction): Promise<void> {
  const res = await fetch("/api/lead-manager/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ interaction }),
  });
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiDeleteInteraction(id: string): Promise<void> {
  const res = await fetch(`/api/lead-manager/interactions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiPostPlannedActions(actions: PlannedAction[]): Promise<void> {
  const res = await fetch("/api/lead-manager/planned-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actions }),
  });
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}
