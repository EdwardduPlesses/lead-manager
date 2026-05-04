import type { Interaction, Lead, LeadStore, PlannedAction, Product, ProductRevenue } from "./types";

/** Whop sends this on the document request; client `fetch` must repeat it for API routes. */
const WHOP_USER_TOKEN_HEADER = "x-whop-user-token";

export function leadManagerFetchInit(
  whopUserToken: string | null | undefined,
  init?: RequestInit,
): RequestInit {
  const hdrs = new Headers(init?.headers);
  if (whopUserToken?.trim()) hdrs.set(WHOP_USER_TOKEN_HEADER, whopUserToken.trim());
  return { credentials: "include", ...init, headers: hdrs };
}

export async function apiFetchLeadManagerStore(whopUserToken?: string | null): Promise<LeadStore> {
  const res = await fetch(
    "/api/lead-manager/data",
    leadManagerFetchInit(whopUserToken, { cache: "no-store" }),
  );
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || res.statusText);
  }
  return res.json() as Promise<LeadStore>;
}

export async function apiCreateLead(lead: Lead, whopUserToken?: string | null): Promise<Lead> {
  const res = await fetch(
    "/api/lead-manager/leads",
    leadManagerFetchInit(whopUserToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lead }),
    }),
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<Lead>;
}

export async function apiPatchLead(
  id: string,
  patch: Partial<Omit<Lead, "id" | "createdAt">>,
  whopUserToken?: string | null,
): Promise<Lead> {
  const res = await fetch(
    `/api/lead-manager/leads/${encodeURIComponent(id)}`,
    leadManagerFetchInit(whopUserToken, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patch }),
    }),
  );
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as { lead: Lead };
  return data.lead;
}

export async function apiDeleteLead(id: string, whopUserToken?: string | null): Promise<void> {
  const res = await fetch(
    `/api/lead-manager/leads/${encodeURIComponent(id)}`,
    leadManagerFetchInit(whopUserToken, { method: "DELETE" }),
  );
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiPostInteraction(
  interaction: Interaction,
  whopUserToken?: string | null,
): Promise<void> {
  const res = await fetch(
    "/api/lead-manager/interactions",
    leadManagerFetchInit(whopUserToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interaction }),
    }),
  );
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiDeleteInteraction(id: string, whopUserToken?: string | null): Promise<void> {
  const res = await fetch(
    `/api/lead-manager/interactions/${encodeURIComponent(id)}`,
    leadManagerFetchInit(whopUserToken, { method: "DELETE" }),
  );
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiPostPlannedActions(
  actions: PlannedAction[],
  whopUserToken?: string | null,
): Promise<void> {
  const res = await fetch(
    "/api/lead-manager/planned-actions",
    leadManagerFetchInit(whopUserToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actions }),
    }),
  );
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiCreateProduct(
  product: Product,
  whopUserToken?: string | null,
): Promise<Product> {
  const res = await fetch(
    "/api/lead-manager/products",
    leadManagerFetchInit(whopUserToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product }),
    }),
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<Product>;
}

export async function apiPatchProduct(
  id: string,
  patch: Partial<Omit<Product, "id" | "createdAt">>,
  whopUserToken?: string | null,
): Promise<Product> {
  const res = await fetch(
    `/api/lead-manager/products/${encodeURIComponent(id)}`,
    leadManagerFetchInit(whopUserToken, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patch }),
    }),
  );
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as { product: Product };
  return data.product;
}

export async function apiDeleteProduct(id: string, whopUserToken?: string | null): Promise<void> {
  const res = await fetch(
    `/api/lead-manager/products/${encodeURIComponent(id)}`,
    leadManagerFetchInit(whopUserToken, { method: "DELETE" }),
  );
  if (res.status === 204) return;
  if (!res.ok) throw new Error(await res.text());
}

export async function apiCreateProductRevenue(
  row: ProductRevenue,
  whopUserToken?: string | null,
): Promise<ProductRevenue> {
  const res = await fetch(
    "/api/lead-manager/product-revenue",
    leadManagerFetchInit(whopUserToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ row }),
    }),
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<ProductRevenue>;
}
