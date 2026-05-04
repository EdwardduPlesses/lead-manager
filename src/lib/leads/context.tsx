"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiCreateLead,
  apiCreateProduct,
  apiCreateProductRevenue,
  apiDeleteInteraction,
  apiDeleteLead,
  apiDeleteProduct,
  apiFetchLeadManagerStore,
  apiPatchLead,
  apiPatchProduct,
  apiPostInteraction,
  apiPostPlannedActions,
} from "./api-client";
import {
  buildProduct,
  buildProductRevenue,
  buildLead,
  emptyStore,
  type LeadInput,
  loadLeadStore,
  newEntityId,
  nowIsoUtc,
  saveLeadStore,
  touchLead,
  touchProduct,
  type ProductInput,
} from "./storage";
import type {
  Interaction,
  InteractionType,
  Lead,
  LeadStore,
  PlannedAction,
  Product,
  ProductRevenue,
} from "./types";

type LeadManagerContextValue = {
  /** True after initial load attempt (remote or local). */
  ready: boolean;
  /** Data loaded from Supabase via API; false means localStorage mode. */
  useRemote: boolean;
  leads: Lead[];
  interactions: Interaction[];
  plannedActions: PlannedAction[];
  products: Product[];
  productRevenue: ProductRevenue[];
  refresh: () => Promise<void>;
  addLead: (input: LeadInput) => Promise<Lead>;
  updateLead: (id: string, patch: Partial<Omit<Lead, "id" | "createdAt">>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  addInteraction: (input: {
    leadId: string;
    type: InteractionType;
    summary: string;
    occurredAtIso?: string;
  }) => Promise<void>;
  deleteInteraction: (id: string) => Promise<void>;
  markContactedToday: (leadId: string) => Promise<void>;
  addPlannedActions: (rows: Omit<PlannedAction, "id" | "createdAt">[]) => Promise<void>;
  addProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, patch: Partial<Omit<Product, "id" | "createdAt">>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addProductRevenue: (
    input: Omit<ProductRevenue, "id" | "revenue"> & { revenue?: number },
  ) => Promise<ProductRevenue>;
};

const LeadManagerContext = createContext<LeadManagerContextValue | null>(null);

export function LeadManagerProvider(props: {
  children: ReactNode;
  /** From RSC `headers().get("x-whop-user-token")` — forwarded on every API `fetch`. */
  whopUserToken?: string | null;
}) {
  const whopUserToken = props.whopUserToken ?? null;
  const [state, setState] = useState<LeadStore>(() => emptyStore());
  const [ready, setReady] = useState(false);
  const [useRemote, setUseRemote] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await apiFetchLeadManagerStore(whopUserToken);
        if (!cancelled) {
          setState(data);
          setUseRemote(true);
        }
      } catch {
        if (!cancelled) {
          setState(loadLeadStore());
          setUseRemote(false);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [whopUserToken]);

  useEffect(() => {
    if (!ready || useRemote) return;
    saveLeadStore(state);
  }, [state, ready, useRemote]);

  const refresh = useCallback(async () => {
    if (useRemote) {
      const data = await apiFetchLeadManagerStore(whopUserToken);
      setState(data);
    } else {
      setState(loadLeadStore());
    }
  }, [useRemote, whopUserToken]);

  const addLead = useCallback(
    async (input: LeadInput) => {
      const lead = buildLead(input);
      if (useRemote) {
        const saved = await apiCreateLead(lead, whopUserToken);
        setState((s) => ({ ...s, leads: [...s.leads, saved] }));
        return saved;
      }
      setState((s) => ({ ...s, leads: [...s.leads, lead] }));
      return lead;
    },
    [useRemote, whopUserToken],
  );

  const updateLead = useCallback(
    async (id: string, patch: Partial<Omit<Lead, "id" | "createdAt">>) => {
      const prev = state.leads.find((l) => l.id === id);
      const enrichedPatch =
        prev && patch.status && patch.status !== prev.status
          ? {
              ...patch,
              statusTimestamps: {
                ...prev.statusTimestamps,
                [patch.status]: new Date().toISOString(),
              },
            }
          : patch;
      if (useRemote) {
        const lead = await apiPatchLead(id, enrichedPatch, whopUserToken);
        setState((s) => ({
          ...s,
          leads: s.leads.map((l) => (l.id === id ? lead : l)),
        }));
        return;
      }
      setState((s) => ({
        ...s,
        leads: s.leads.map((l) => (l.id === id ? touchLead({ ...l, ...enrichedPatch }) : l)),
      }));
    },
    [state.leads, useRemote, whopUserToken],
  );

  const deleteLead = useCallback(
    async (id: string) => {
      if (useRemote) {
        await apiDeleteLead(id, whopUserToken);
      }
      setState((s) => ({
        ...s,
        leads: s.leads.filter((l) => l.id !== id),
        interactions: s.interactions.filter((i) => i.leadId !== id),
        plannedActions: s.plannedActions.filter((p) => p.leadId !== id),
        products: s.products.filter((p) => p.creatorId !== id),
        productRevenue: s.productRevenue.filter((r) =>
          s.products.some((p) => p.id === r.productId && p.creatorId !== id),
        ),
      }));
    },
    [useRemote, whopUserToken],
  );

  const addInteraction = useCallback(
    async (input: {
      leadId: string;
      type: InteractionType;
      summary: string;
      occurredAtIso?: string;
    }) => {
      const row: Interaction = {
        id: newEntityId(),
        leadId: input.leadId,
        type: input.type,
        summary: input.summary,
        occurredAt: input.occurredAtIso ?? nowIsoUtc(),
      };
      if (useRemote) {
        await apiPostInteraction(row, whopUserToken);
      }
      setState((s) => ({ ...s, interactions: [...s.interactions, row] }));
    },
    [useRemote, whopUserToken],
  );

  const deleteInteraction = useCallback(
    async (id: string) => {
      if (useRemote) {
        await apiDeleteInteraction(id, whopUserToken);
      }
      setState((s) => ({ ...s, interactions: s.interactions.filter((i) => i.id !== id) }));
    },
    [useRemote, whopUserToken],
  );

  const markContactedToday = useCallback(
    async (leadId: string) => {
      const day = new Date().toISOString().slice(0, 10);
      const row: Interaction = {
        id: newEntityId(),
        leadId,
        type: "system",
        summary: "Marked contacted (today)",
        occurredAt: nowIsoUtc(),
      };
      if (useRemote) {
        const lead = await apiPatchLead(leadId, { lastContactedDate: day }, whopUserToken);
        await apiPostInteraction(row, whopUserToken);
        setState((s) => ({
          ...s,
          leads: s.leads.map((l) => (l.id === leadId ? lead : l)),
          interactions: [...s.interactions, row],
        }));
        return;
      }
      setState((s) => ({
        ...s,
        leads: s.leads.map((l) =>
          l.id === leadId ? touchLead({ ...l, lastContactedDate: day }) : l,
        ),
        interactions: [...s.interactions, row],
      }));
    },
    [useRemote, whopUserToken],
  );

  const addPlannedActions = useCallback(
    async (rows: Omit<PlannedAction, "id" | "createdAt">[]) => {
      const t = nowIsoUtc();
      const next: PlannedAction[] = rows.map((r) => ({ ...r, id: newEntityId(), createdAt: t }));
      if (useRemote) {
        await apiPostPlannedActions(next, whopUserToken);
      }
      setState((s) => ({ ...s, plannedActions: [...s.plannedActions, ...next] }));
    },
    [useRemote, whopUserToken],
  );

  const addProduct = useCallback(
    async (input: ProductInput) => {
      const product = buildProduct(input);
      if (useRemote) {
        const saved = await apiCreateProduct(product, whopUserToken);
        setState((s) => ({ ...s, products: [...s.products, saved] }));
        return saved;
      }
      setState((s) => ({ ...s, products: [...s.products, product] }));
      return product;
    },
    [useRemote, whopUserToken],
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Omit<Product, "id" | "createdAt">>) => {
      const prev = state.products.find((p) => p.id === id);
      const enrichedPatch =
        prev && patch.status && patch.status !== prev.status
          ? {
              ...patch,
              statusTimestamps: {
                ...prev.statusTimestamps,
                [patch.status]: new Date().toISOString(),
              },
              revisionHistory: [
                ...prev.revisionHistory,
                {
                  id: newEntityId(),
                  status: patch.status,
                  note: `Moved to ${patch.status}`,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : patch;
      if (useRemote) {
        const product = await apiPatchProduct(id, enrichedPatch, whopUserToken);
        setState((s) => ({
          ...s,
          products: s.products.map((p) => (p.id === id ? product : p)),
        }));
        return;
      }
      setState((s) => ({
        ...s,
        products: s.products.map((p) => (p.id === id ? touchProduct({ ...p, ...enrichedPatch }) : p)),
      }));
    },
    [state.products, useRemote, whopUserToken],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (useRemote) {
        await apiDeleteProduct(id, whopUserToken);
      }
      setState((s) => ({
        ...s,
        products: s.products.filter((p) => p.id !== id),
        productRevenue: s.productRevenue.filter((r) => r.productId !== id),
      }));
    },
    [useRemote, whopUserToken],
  );

  const addProductRevenue = useCallback(
    async (input: Omit<ProductRevenue, "id" | "revenue"> & { revenue?: number }) => {
      const row = buildProductRevenue(input);
      if (useRemote) {
        const saved = await apiCreateProductRevenue(row, whopUserToken);
        setState((s) => ({ ...s, productRevenue: [...s.productRevenue, saved] }));
        return saved;
      }
      setState((s) => ({ ...s, productRevenue: [...s.productRevenue, row] }));
      return row;
    },
    [useRemote, whopUserToken],
  );

  const value = useMemo(
    () => ({
      ready,
      useRemote,
      leads: state.leads,
      interactions: state.interactions,
      plannedActions: state.plannedActions,
      products: state.products,
      productRevenue: state.productRevenue,
      refresh,
      addLead,
      updateLead,
      deleteLead,
      addInteraction,
      deleteInteraction,
      markContactedToday,
      addPlannedActions,
      addProduct,
      updateProduct,
      deleteProduct,
      addProductRevenue,
    }),
    [
      ready,
      useRemote,
      state.leads,
      state.interactions,
      state.plannedActions,
      state.products,
      state.productRevenue,
      refresh,
      addLead,
      updateLead,
      deleteLead,
      addInteraction,
      deleteInteraction,
      markContactedToday,
      addPlannedActions,
      addProduct,
      updateProduct,
      deleteProduct,
      addProductRevenue,
    ],
  );

  return <LeadManagerContext.Provider value={value}>{props.children}</LeadManagerContext.Provider>;
}

export function useLeadManager(): LeadManagerContextValue {
  const v = useContext(LeadManagerContext);
  if (!v) throw new Error("useLeadManager must be used within LeadManagerProvider");
  return v;
}
