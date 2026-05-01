"use client";

import { useState, type ReactElement } from "react";
import { Button, Dialog, Select, Text, TextField } from "frosted-ui";
import { LeadDatePicker } from "@/components/lead-date-picker";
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
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("");
  const [handleOrLink, setHandleOrLink] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<LeadStatus>("new");
  const [firstContactDate, setFirstContactDate] = useState("");
  const [lastContactedDate, setLastContactedDate] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [followUpPriority, setFollowUpPriority] = useState<FollowUpPriority>("medium");
  const [timezone, setTimezone] = useState(defaultTz);

  function applyPropsToForm(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) return;
    if (props.mode === "edit" && props.lead) {
      const l = props.lead;
      setName(l.name);
      setPlatform(l.platform);
      setHandleOrLink(l.handleOrLink);
      setNotes(l.notes);
      setStatus(l.status);
      setFirstContactDate(l.firstContactDate ?? "");
      setLastContactedDate(l.lastContactedDate ?? "");
      setNextFollowUpDate(l.nextFollowUpDate ?? "");
      setFollowUpPriority(l.followUpPriority);
      setTimezone(l.timezone);
      return;
    }
    setName("");
    setPlatform("");
    setHandleOrLink("");
    setNotes("");
    setStatus("new");
    setFirstContactDate("");
    setLastContactedDate("");
    setNextFollowUpDate("");
    setFollowUpPriority("medium");
    setTimezone(defaultTz);
  }

  async function submit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const payload = {
      name: trimmed,
      platform: platform.trim(),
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
            Capture context and follow-up dates. Times use your planning timezone.
          </Text>
        </Dialog.Description>
        <div className="mt-4 flex flex-col gap-4">
          <TextField.Root className="lead-field w-full">
            <TextField.Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          </TextField.Root>
          <TextField.Root className="lead-field w-full">
            <TextField.Input
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="Platform (e.g. X, IG, Whop)"
            />
          </TextField.Root>
          <TextField.Root className="lead-field w-full">
            <TextField.Input
              value={handleOrLink}
              onChange={(e) => setHandleOrLink(e.target.value)}
              placeholder="Handle or contact link"
            />
          </TextField.Root>
          <TextField.Root className="lead-field w-full">
            <TextAreaInput value={notes} onChange={setNotes} placeholder="Notes / backstory" />
          </TextField.Root>
          <div>
            <Text size="2" weight="medium" className="mb-2 block text-foreground/80">
              Status
            </Text>
            <Select.Root value={status} onValueChange={(v) => setStatus(v as LeadStatus)}>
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
              Follow-up priority
            </Text>
            <Select.Root
              value={followUpPriority}
              onValueChange={(v) => setFollowUpPriority(v as FollowUpPriority)}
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
          <TextField.Root className="lead-field w-full">
            <TextField.Input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="IANA timezone"
            />
          </TextField.Root>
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
}) {
  return (
    <textarea
      className="w-full min-h-[5.5rem] rounded-[0.75rem] border border-white/10 bg-transparent px-3 py-2 text-base text-foreground outline-none placeholder:text-gray-500 focus:border-gold-primary/40 sm:min-h-[4.5rem] sm:text-sm"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      placeholder={props.placeholder}
    />
  );
}
