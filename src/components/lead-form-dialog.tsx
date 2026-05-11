"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactElement } from "react";
import { Button, Dialog, Select, Text, TextField } from "frosted-ui";
import { LeadDatePicker } from "@/components/lead-date-picker";
import { TimezoneSearchCombobox } from "@/components/timezone-combobox";
import {
  getTimezoneSelectOptions,
  isPresetLeadPlatform,
  LEAD_PLATFORM_OPTIONS,
  PLATFORM_NONE,
  PLATFORM_OTHER,
  timezoneOptionsWithCurrent,
} from "@/lib/leads/lead-form-presets";
import type { FollowUpPriority, Lead, LeadStatus } from "@/lib/leads/types";
import {
  LEAD_STATUS_LABEL,
  PRIORITY_LABEL,
  STATUSES_IN_PIPELINE,
} from "@/lib/leads/types";
import { useLeadManager } from "@/lib/leads/context";

const defaultTz =
  typeof Intl !== "undefined"
    ? (Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC")
    : "UTC";

type LeadFormDialogProps = {
  trigger: ReactElement;
  mode: "create" | "edit";
  lead?: Lead | null;
};

export function LeadFormDialog(props: LeadFormDialogProps) {
  const { addLead, updateLead } = useLeadManager();
  const [open, setOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const nameLabelId = useId();
  const handleLabelId = useId();
  const notesLabelId = useId();
  const platformLabelId = useId();
  const tzLabelId = useId();

  const [name, setName] = useState("");
  const [platformChoice, setPlatformChoice] = useState<string>(PLATFORM_NONE);
  const [platformCustom, setPlatformCustom] = useState("");
  const [handleOrLink, setHandleOrLink] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<LeadStatus>("new");
  const [firstContactDate, setFirstContactDate] = useState("");
  const [lastContactedDate, setLastContactedDate] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [followUpPriority, setFollowUpPriority] = useState<FollowUpPriority>("medium");
  const [timezone, setTimezone] = useState(defaultTz);

  const tzSelectOptions = useMemo(() => timezoneOptionsWithCurrent(timezone, getTimezoneSelectOptions()), [timezone]);

  function syncPlatformFromString(saved: string) {
    const p = saved.trim();
    if (!p) {
      setPlatformChoice(PLATFORM_NONE);
      setPlatformCustom("");
      return;
    }
    if (isPresetLeadPlatform(p)) {
      setPlatformChoice(p);
      setPlatformCustom("");
      return;
    }
    setPlatformChoice(PLATFORM_OTHER);
    setPlatformCustom(saved);
  }

  function resolvedPlatform(): string {
    if (platformChoice === PLATFORM_NONE) return "";
    if (platformChoice === PLATFORM_OTHER) return platformCustom.trim();
    return platformChoice;
  }

  function applyPropsToForm(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) return;
    if (props.mode === "edit" && props.lead) {
      const l = props.lead;
      setName(l.name);
      syncPlatformFromString(l.platform);
      setHandleOrLink(l.handleOrLink);
      setNotes(l.notes);
      setStatus(l.status);
      setFirstContactDate(l.firstContactDate ?? "");
      setLastContactedDate(l.lastContactedDate ?? "");
      setNextFollowUpDate(l.nextFollowUpDate ?? "");
      setFollowUpPriority(l.followUpPriority);
      setTimezone(l.timezone.trim() || defaultTz);
      return;
    }
    setName("");
    setPlatformChoice(PLATFORM_NONE);
    setPlatformCustom("");
    setHandleOrLink("");
    setNotes("");
    setStatus("new");
    setFirstContactDate("");
    setLastContactedDate("");
    setNextFollowUpDate("");
    setFollowUpPriority("medium");
    setTimezone(defaultTz);
  }

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => nameInputRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [open]);

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const payload = {
      name: trimmed,
      platform: resolvedPlatform(),
      handleOrLink: handleOrLink.trim(),
      notes: notes.trim(),
      status,
      firstContactDate: firstContactDate.trim() || null,
      lastContactedDate: lastContactedDate.trim() || null,
      nextFollowUpDate: nextFollowUpDate.trim() || null,
      followUpPriority,
      timezone: timezone.trim() || defaultTz,
    };
    if (props.mode === "create") await addLead(payload);
    else if (props.lead) await updateLead(props.lead.id, payload);
    setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={applyPropsToForm}>
      <Dialog.Trigger>{props.trigger}</Dialog.Trigger>
      <Dialog.Content
        size="3"
        className="max-h-[min(100dvh-2rem,720px)] w-[min(100vw-1.5rem,28rem)] max-w-none overflow-y-auto"
      >
        <Dialog.Title>{props.mode === "create" ? "Add lead" : "Edit lead"}</Dialog.Title>
        <Dialog.Description>
          <Text size="2" color="gray">
            Only name is required. Choose platform and timezone from the lists, or use Other when needed.
          </Text>
        </Dialog.Description>
        <div className="mt-4 flex flex-col gap-4">
          <div>
            <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
              <span id={nameLabelId}>Name</span>
              <span className="font-normal text-gray-500"> (required)</span>
            </Text>
            <TextField.Root className="lead-field w-full">
              <TextField.Input
                ref={nameInputRef}
                aria-labelledby={nameLabelId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name or display name"
                autoComplete="name"
              />
            </TextField.Root>
          </div>

          <div>
            <Text id={platformLabelId} size="2" weight="medium" className="mb-2 block text-foreground/80">
              Platform
            </Text>
            <Select.Root
              value={platformChoice}
              onValueChange={(v) => {
                const next = v ?? PLATFORM_NONE;
                setPlatformChoice(next);
                if (next !== PLATFORM_OTHER) setPlatformCustom("");
              }}
            >
              <Select.Trigger className="w-full min-h-10" aria-labelledby={platformLabelId} />
              <Select.Content>
                {LEAD_PLATFORM_OPTIONS.map((opt) => (
                  <Select.Item key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
            {platformChoice === PLATFORM_OTHER ? (
              <TextField.Root className="lead-field mt-2 w-full">
                <TextField.Input
                  value={platformCustom}
                  onChange={(e) => setPlatformCustom(e.target.value)}
                  placeholder="e.g. Slack, newsletter, referral…"
                  aria-label="Custom platform"
                />
              </TextField.Root>
            ) : null}
          </div>

          <div>
            <Text id={handleLabelId} size="2" weight="medium" className="mb-2 block text-foreground/80">
              Handle or link
            </Text>
            <TextField.Root className="lead-field w-full">
              <TextField.Input
                aria-labelledby={handleLabelId}
                value={handleOrLink}
                onChange={(e) => setHandleOrLink(e.target.value)}
                placeholder="@username or URL"
                autoCapitalize="off"
                autoCorrect="off"
              />
            </TextField.Root>
          </div>

          <div>
            <Text id={notesLabelId} size="2" weight="medium" className="mb-2 block text-foreground/80">
              Notes <span className="font-normal text-gray-500">(optional)</span>
            </Text>
            <TextAreaInput
              aria-labelledby={notesLabelId}
              value={notes}
              onChange={setNotes}
              placeholder="Context, how you met, offer discussed…"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
                Status
              </Text>
              <Select.Root
                value={status}
                onValueChange={(v) => v != null && setStatus(v as LeadStatus)}
              >
                <Select.Trigger className="w-full min-h-10" />
                <Select.Content>
                  {STATUSES_IN_PIPELINE.map((s) => (
                    <Select.Item key={s} value={s}>
                      {LEAD_STATUS_LABEL[s]}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </div>
            <div>
              <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
                Priority
              </Text>
              <Select.Root
                value={followUpPriority}
                onValueChange={(v) => v != null && setFollowUpPriority(v as FollowUpPriority)}
              >
                <Select.Trigger className="w-full min-h-10" />
                <Select.Content>
                  {(["high", "medium", "low"] as const).map((p) => (
                    <Select.Item key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select.Root>
            </div>
          </div>

          <div>
            <Text id={tzLabelId} size="2" weight="medium" className="mb-2 block text-foreground/80">
              Planning timezone
            </Text>
            <Text size="1" color="gray" className="mb-2 block leading-snug">
              Follow-up dates for this lead are interpreted in this zone.
            </Text>
            <TimezoneSearchCombobox
              value={timezone}
              onValueChange={setTimezone}
              options={tzSelectOptions}
              inputAriaLabelledBy={tzLabelId}
            />
          </div>

          <div className="border-t border-[var(--hairline)] pt-4">
            <Text size="2" weight="medium" className="mb-3 block text-foreground/80">
              Dates <span className="font-normal text-gray-500">(optional)</span>
            </Text>
            <div className="flex flex-col gap-4">
              <LeadDatePicker
                label="First contact date"
                optionalSuffix="(optional)"
                value={firstContactDate}
                onChange={setFirstContactDate}
                allowClear
              />
              <LeadDatePicker
                label="Last contacted"
                optionalSuffix="(optional)"
                value={lastContactedDate}
                onChange={setLastContactedDate}
                allowClear
              />
              <LeadDatePicker
                label="Next follow-up"
                optionalSuffix="(optional)"
                value={nextFollowUpDate}
                onChange={setNextFollowUpDate}
                allowClear
              />
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Dialog.Close>
            <Button type="button" variant="soft" color="gray">
              Cancel
            </Button>
          </Dialog.Close>
          <Button type="button" color="gold" onClick={submit} disabled={!name.trim()}>
            Save
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function TextAreaInput(props: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <textarea
      aria-labelledby={props["aria-labelledby"]}
      className="w-full min-h-22 rounded-xl border border-[var(--hairline)] bg-transparent px-3 py-2 text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--hairline-gold)] sm:min-h-18 sm:text-sm"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      placeholder={props.placeholder}
    />
  );
}
