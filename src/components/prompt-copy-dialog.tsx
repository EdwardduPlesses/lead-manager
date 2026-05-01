"use client";

import { useCallback, useState, type ReactElement } from "react";
import { Button, Dialog, Text } from "frosted-ui";

export function PromptCopyDialog(props: { title: string; body: string; trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(props.body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [props.body]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>{props.trigger}</Dialog.Trigger>
      <Dialog.Content size="3" className="max-w-[min(100vw-2rem,40rem)]">
        <Dialog.Title>{props.title}</Dialog.Title>
        <Dialog.Description>
          <Text size="2" color="gray">
            Copy this prompt into ChatGPT or Claude. No data is sent from this app.
          </Text>
        </Dialog.Description>
        <div className="mt-3 max-h-[min(60vh,420px)] w-full overflow-auto rounded-xl border border-gold-primary/15 bg-black/30 p-3">
          <textarea
            readOnly
            className="min-h-[240px] w-full resize-none border-0 bg-transparent text-[13px] leading-relaxed text-foreground outline-none focus:outline-none"
            value={props.body}
          />
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Dialog.Close>
            <Button type="button" variant="soft" color="gray">
              Close
            </Button>
          </Dialog.Close>
          <Button type="button" color="gold" onClick={copy}>
            {copied ? "Copied" : "Copy prompt"}
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
