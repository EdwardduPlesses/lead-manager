"use client";

import { useState, type ReactElement } from "react";
import { Button, Dialog } from "frosted-ui";
import { PromptCopyDescription, PromptCopyPanel } from "@/components/prompt-copy-panel";

export function PromptCopyDialog(props: { title: string; body: string; trigger: ReactElement }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>{props.trigger}</Dialog.Trigger>
      <Dialog.Content size="3" className="max-w-[min(100vw-2rem,40rem)]">
        <Dialog.Title>{props.title}</Dialog.Title>
        <Dialog.Description>
          <PromptCopyDescription />
        </Dialog.Description>
        <PromptCopyPanel body={props.body} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Dialog.Close>
            <Button type="button" variant="soft" color="gray">
              Close
            </Button>
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
