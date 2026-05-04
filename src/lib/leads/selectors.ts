import {
  differenceInCalendarDays,
  endOfWeek,
  format,
  parseISO,
  startOfDay,
  startOfWeek,
} from "date-fns";
import type { Interaction, Lead, LeadStatus } from "./types";

export const COLD_DAYS_THRESHOLD = 14;

export function todayIsoLocal(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function isClosedStatus(status: LeadStatus): boolean {
  return status === "launched" || status === "scaling";
}

export function isActiveLead(lead: Lead): boolean {
  return !isClosedStatus(lead.status);
}

export function calendarBefore(a: string, b: string): boolean {
  return a < b;
}

export function isOverdue(lead: Lead, today: string): boolean {
  if (isClosedStatus(lead.status)) return false;
  const d = lead.nextFollowUpDate;
  return d != null && d !== "" && calendarBefore(d, today);
}

export function isDueToday(lead: Lead, today: string): boolean {
  return lead.nextFollowUpDate === today;
}

export function weekBoundsLocal(now: Date): { start: string; end: string } {
  const start = startOfWeek(now, { weekStartsOn: 0 });
  const end = endOfWeek(now, { weekStartsOn: 0 });
  return {
    start: format(start, "yyyy-MM-dd"),
    end: format(end, "yyyy-MM-dd"),
  };
}

export function isDueThisWeek(lead: Lead, today: string): boolean {
  if (isClosedStatus(lead.status)) return false;
  const d = lead.nextFollowUpDate;
  if (!d) return false;
  const { start, end } = weekBoundsLocal(parseISO(today));
  return !calendarBefore(d, start) && !calendarBefore(end, d);
}

function daysSinceCalendarDate(iso: string | null, fromDay: Date): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  try {
    const ref = startOfDay(parseISO(iso));
    return differenceInCalendarDays(startOfDay(fromDay), ref);
  } catch {
    return null;
  }
}

export function isColdLead(lead: Lead, today: string): boolean {
  if (isClosedStatus(lead.status)) return false;
  const t = parseISO(today);
  const last = lead.lastContactedDate ?? lead.firstContactDate;
  const days = daysSinceCalendarDate(last, t);
  if (days == null) return false;
  return days >= COLD_DAYS_THRESHOLD;
}

export function isStuckLead(lead: Lead, today: string): boolean {
  if (isClosedStatus(lead.status)) return false;
  if (!["replied", "interested", "offer_sent", "negotiating"].includes(lead.status)) return false;
  return isOverdue(lead, today);
}

export function recentlyContacted(lead: Lead, today: string, withinDays = 7): boolean {
  const d = lead.lastContactedDate;
  if (!d) return false;
  try {
    const ref = parseISO(d);
    const t = parseISO(today);
    const diff = differenceInCalendarDays(startOfDay(t), startOfDay(ref));
    return diff >= 0 && diff <= withinDays;
  } catch {
    return false;
  }
}

export function sortLeadsForTodayQueue(leads: Lead[], today: string): Lead[] {
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return [...leads].sort((a, b) => {
    const od = Number(isOverdue(b, today)) - Number(isOverdue(a, today));
    if (od !== 0) return od;
    const p = priorityOrder[a.followUpPriority] - priorityOrder[b.followUpPriority];
    if (p !== 0) return p;
    const an = a.nextFollowUpDate ?? "9999-99-99";
    const bn = b.nextFollowUpDate ?? "9999-99-99";
    return an.localeCompare(bn);
  });
}

export function upcomingFollowUps(leads: Lead[], today: string): Lead[] {
  return leads
    .filter((l) => isActiveLead(l) && l.nextFollowUpDate && !calendarBefore(l.nextFollowUpDate, today))
    .sort((a, b) => (a.nextFollowUpDate ?? "").localeCompare(b.nextFollowUpDate ?? ""));
}

export function interactionsForLead(interactions: Interaction[], leadId: string): Interaction[] {
  return interactions
    .filter((i) => i.leadId === leadId)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}
