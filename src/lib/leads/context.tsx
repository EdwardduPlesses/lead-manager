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
  apiDeleteInteraction,
  apiDeleteLead,
  apiFetchLeadManagerStore,
  apiPatchLead,
  apiPostInteraction,
  apiPostPlannedActions,
} from "./api-client";
import {
  buildLead,
  emptyStore,
  loadLeadStore,
  newEntityId,
  nowIsoUtc,
  saveLeadStore,
  touchLead,
} from "./storage";
import type { Interaction, InteractionType, Lead, LeadStore, PlannedAction } from "./types";

type LeadManagerContextValue = {
  /** True after initial load attempt (remote or local). */
  ready: boolean;
  /** Data loaded from Supabase via API; false means localStorage mode. */
  useRemote: boolean;
  leads: Lead[];
  interactions: Interaction[];
  plannedActions: PlannedAction[];
  refresh: () => Promise<void>;
  addLead: (input: Omit<Lead, "id" | "createdAt" | "updatedAt">) => Promise<Lead>;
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
};

const LeadManagerContext = createContext<LeadManagerContextValue | null>(null);

export function LeadManagerProvider(props: { children: ReactNode }) {
  const [state, setState] = useState<LeadStore>(() => emptyStore());
  const [ready, setReady] = useState(false);
  const [useRemote, setUseRemote] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await apiFetchLeadManagerStore();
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
  }, []);

  useEffect(() => {
    if (!ready || useRemote) return;
    saveLeadStore(state);
  }, [state, ready, useRemote]);

  const refresh = useCallback(async () => {
    if (useRemote) {
      const data = await apiFetchLeadManagerStore();
      setState(data);
    } else {
      setState(loadLeadStore());
    }
  }, [useRemote]);

  const addLead = useCallback(
    async (input: Omit<Lead, "id" | "createdAt" | "updatedAt">) => {
      const lead = buildLead(input);
      if (useRemote) {
        const saved = await apiCreateLead(lead);
        setState((s) => ({ ...s, leads: [...s.leads, saved] }));
        return saved;
      }
      setState((s) => ({ ...s, leads: [...s.leads, lead] }));
      return lead;
    },
    [useRemote],
  );

  const updateLead = useCallback(
    async (id: string, patch: Partial<Omit<Lead, "id" | "createdAt">>) => {
      if (useRemote) {
        const lead = await apiPatchLead(id, patch);
        setState((s) => ({
          ...s,
          leads: s.leads.map((l) => (l.id === id ? lead : l)),
        }));
        return;
      }
      setState((s) => ({
        ...s,
        leads: s.leads.map((l) => (l.id === id ? touchLead({ ...l, ...patch }) : l)),
      }));
    },
    [useRemote],
  );

  const deleteLead = useCallback(
    async (id: string) => {
      if (useRemote) {
        await apiDeleteLead(id);
      }
      setState((s) => ({
        ...s,
        leads: s.leads.filter((l) => l.id !== id),
        interactions: s.interactions.filter((i) => i.leadId !== id),
        plannedActions: s.plannedActions.filter((p) => p.leadId !== id),
      }));
    },
    [useRemote],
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
        await apiPostInteraction(row);
      }
      setState((s) => ({ ...s, interactions: [...s.interactions, row] }));
    },
    [useRemote],
  );

  const deleteInteraction = useCallback(
    async (id: string) => {
      if (useRemote) {
        await apiDeleteInteraction(id);
      }
      setState((s) => ({ ...s, interactions: s.interactions.filter((i) => i.id !== id) }));
    },
    [useRemote],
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
        const lead = await apiPatchLead(leadId, { lastContactedDate: day });
        await apiPostInteraction(row);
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
    [useRemote],
  );

  const addPlannedActions = useCallback(
    async (rows: Omit<PlannedAction, "id" | "createdAt">[]) => {
      const t = nowIsoUtc();
      const next: PlannedAction[] = rows.map((r) => ({ ...r, id: newEntityId(), createdAt: t }));
      if (useRemote) {
        await apiPostPlannedActions(next);
      }
      setState((s) => ({ ...s, plannedActions: [...s.plannedActions, ...next] }));
    },
    [useRemote],
  );

  const value = useMemo(
    () => ({
      ready,
      useRemote,
      leads: state.leads,
      interactions: state.interactions,
      plannedActions: state.plannedActions,
      refresh,
      addLead,
      updateLead,
      deleteLead,
      addInteraction,
      deleteInteraction,
      markContactedToday,
      addPlannedActions,
    }),
    [
      ready,
      useRemote,
      state.leads,
      state.interactions,
      state.plannedActions,
      refresh,
      addLead,
      updateLead,
      deleteLead,
      addInteraction,
      deleteInteraction,
      markContactedToday,
      addPlannedActions,
    ],
  );

  return <LeadManagerContext.Provider value={value}>{props.children}</LeadManagerContext.Provider>;
}

export function useLeadManager(): LeadManagerContextValue {
  const v = useContext(LeadManagerContext);
  if (!v) throw new Error("useLeadManager must be used within LeadManagerProvider");
  return v;
}
