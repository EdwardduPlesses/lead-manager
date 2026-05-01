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
  hydrated: boolean;
  leads: Lead[];
  interactions: Interaction[];
  plannedActions: PlannedAction[];
  addLead: (input: Omit<Lead, "id" | "createdAt" | "updatedAt">) => Lead;
  updateLead: (id: string, patch: Partial<Omit<Lead, "id" | "createdAt">>) => void;
  deleteLead: (id: string) => void;
  addInteraction: (input: {
    leadId: string;
    type: InteractionType;
    summary: string;
    occurredAtIso?: string;
  }) => void;
  deleteInteraction: (id: string) => void;
  markContactedToday: (leadId: string) => void;
  addPlannedActions: (rows: Omit<PlannedAction, "id" | "createdAt">[]) => void;
};

const LeadManagerContext = createContext<LeadManagerContextValue | null>(null);

export function LeadManagerProvider(props: { children: ReactNode }) {
  const [state, setState] = useState<LeadStore>(() => emptyStore());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Client-only: read persisted store after mount (SSR snapshot is empty).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage once
    setState(loadLeadStore());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveLeadStore(state);
  }, [state, hydrated]);

  const addLead = useCallback((input: Omit<Lead, "id" | "createdAt" | "updatedAt">) => {
    const lead = buildLead(input);
    setState((s) => ({ ...s, leads: [...s.leads, lead] }));
    return lead;
  }, []);

  const updateLead = useCallback((id: string, patch: Partial<Omit<Lead, "id" | "createdAt">>) => {
    setState((s) => ({
      ...s,
      leads: s.leads.map((l) => (l.id === id ? touchLead({ ...l, ...patch }) : l)),
    }));
  }, []);

  const deleteLead = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      leads: s.leads.filter((l) => l.id !== id),
      interactions: s.interactions.filter((i) => i.leadId !== id),
      plannedActions: s.plannedActions.filter((p) => p.leadId !== id),
    }));
  }, []);

  const addInteraction = useCallback(
    (input: { leadId: string; type: InteractionType; summary: string; occurredAtIso?: string }) => {
      const row: Interaction = {
        id: newEntityId(),
        leadId: input.leadId,
        type: input.type,
        summary: input.summary,
        occurredAt: input.occurredAtIso ?? nowIsoUtc(),
      };
      setState((s) => ({ ...s, interactions: [...s.interactions, row] }));
    },
    [],
  );

  const deleteInteraction = useCallback((id: string) => {
    setState((s) => ({ ...s, interactions: s.interactions.filter((i) => i.id !== id) }));
  }, []);

  const markContactedToday = useCallback((leadId: string) => {
    const day = new Date().toISOString().slice(0, 10);
    setState((s) => ({
      ...s,
      leads: s.leads.map((l) =>
        l.id === leadId ? touchLead({ ...l, lastContactedDate: day }) : l,
      ),
      interactions: [
        ...s.interactions,
        {
          id: newEntityId(),
          leadId,
          type: "system" as const,
          summary: "Marked contacted (today)",
          occurredAt: nowIsoUtc(),
        },
      ],
    }));
  }, []);

  const addPlannedActions = useCallback((rows: Omit<PlannedAction, "id" | "createdAt">[]) => {
    const t = nowIsoUtc();
    const next: PlannedAction[] = rows.map((r) => ({ ...r, id: newEntityId(), createdAt: t }));
    setState((s) => ({ ...s, plannedActions: [...s.plannedActions, ...next] }));
  }, []);

  const value = useMemo(
    () => ({
      hydrated,
      leads: state.leads,
      interactions: state.interactions,
      plannedActions: state.plannedActions,
      addLead,
      updateLead,
      deleteLead,
      addInteraction,
      deleteInteraction,
      markContactedToday,
      addPlannedActions,
    }),
    [
      hydrated,
      state.leads,
      state.interactions,
      state.plannedActions,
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
