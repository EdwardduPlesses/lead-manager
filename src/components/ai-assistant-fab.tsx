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
        className="fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full border border-gold-primary/40 bg-gradient-to-br from-gold-bright/95 via-gold-primary to-gold-deep text-lg font-semibold text-black shadow-lg shadow-black/40 transition hover:brightness-110 active:scale-[0.98] sm:bottom-6 sm:right-6"
        style={{ marginBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        aria-label="Open AI assistant prompts"
      >
        ✦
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
                    <Text
                      size="1"
                      weight="bold"
                      className="mb-2 block uppercase tracking-wide text-foreground/65"
                    >
                      {g.label}
                    </Text>
                    <ul className="flex flex-col gap-1.5">
                      {g.ids.map((id) => (
                        <li key={id}>
                          <button
                            type="button"
                            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left text-sm text-foreground transition hover:border-gold-primary/35 hover:bg-gold-primary/[0.07]"
                            onClick={() => setPicked(id)}
                          >
                            <span className="font-medium">{PROMPT_LABEL[id]}</span>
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
