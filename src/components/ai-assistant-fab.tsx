"use client";

import { useMemo, useState } from "react";
import { Button, Dialog, Text } from "frosted-ui";
import { PromptCopyDescription, PromptCopyPanel } from "@/components/prompt-copy-panel";
import { buildPrompt, PROMPT_GROUP, PROMPT_LABEL, type PromptContext, type PromptId } from "@/lib/prompts/registry";
import { promptsForSurface, type AiSurface } from "@/lib/prompts/surfaces";

function surfaceSubtitle(surface: AiSurface): string {
  switch (surface) {
    case "pipeline":
      return "Pipeline, strategy, content, and offers";
    case "plan-week":
      return "Weekly planning & productivity";
    case "plan-timeline":
      return "Review, retention, and prioritization";
    case "lead":
      return "Outreach, pricing, and client messages";
    default:
      return "";
  }
}

export function AiAssistantFab(props: { surface: AiSurface; context: PromptContext }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<PromptId | null>(null);

  const ids = useMemo(() => promptsForSurface(props.surface), [props.surface]);

  const grouped = useMemo(() => {
    const order: string[] = [];
    const m = new Map<string, PromptId[]>();
    for (const id of ids) {
      const g = PROMPT_GROUP[id];
      if (!m.has(g)) {
        m.set(g, []);
        order.push(g);
      }
      m.get(g)!.push(id);
    }
    return order.map((label) => ({ label, ids: m.get(label)! }));
  }, [ids]);

  const body = picked ? buildPrompt(picked, props.context) : "";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setPicked(null);
        }}
        className="atelier-fab"
        aria-label="Open AI assistant prompts"
      >
        <span aria-hidden="true">✦</span>
      </button>
      <Dialog.Root
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setPicked(null);
        }}
      >
        <Dialog.Content size="3" className="max-h-[min(92vh,640px)] max-w-[min(100vw-2rem,28rem)]">
          {!picked ? (
            <>
              <Dialog.Title>AI assistant</Dialog.Title>
              <Dialog.Description>
                <Text size="2" color="gray" className="block">
                  {surfaceSubtitle(props.surface)}. Copy a prompt for ChatGPT or Claude—nothing is sent from this app.
                </Text>
              </Dialog.Description>
              <div className="mt-3 max-h-[min(65vh,480px)] space-y-5 overflow-y-auto pr-1">
                {grouped.map((g) => (
                  <div key={g.label}>
                    <span className="eyebrow mb-2 block">{g.label}</span>
                    <ul className="flex flex-col gap-1.5">
                      {g.ids.map((id) => (
                        <li key={id}>
                          <button
                            type="button"
                            className="group w-full flex items-center justify-between gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-left text-sm text-[var(--ink)] transition hover:border-[var(--hairline-gold)] hover:bg-[var(--surface-2)]"
                            onClick={() => setPicked(id)}
                          >
                            <span className="font-medium">{PROMPT_LABEL[id]}</span>
                            <span
                              aria-hidden="true"
                              className="text-[var(--ink-faint)] group-hover:text-[var(--gold)] transition-colors"
                            >
                              →
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <Dialog.Title>{PROMPT_LABEL[picked]}</Dialog.Title>
              <Dialog.Description>
                <PromptCopyDescription />
              </Dialog.Description>
              <PromptCopyPanel body={body} />
              <div className="mt-4 flex flex-wrap justify-between gap-2">
                <Button type="button" variant="soft" color="gray" onClick={() => setPicked(null)}>
                  Back
                </Button>
                <Dialog.Close>
                  <Button type="button" variant="soft" color="gray">
                    Close
                  </Button>
                </Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
