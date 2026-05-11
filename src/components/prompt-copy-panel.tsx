"use client";

import { useCallback, useState } from "react";
import { Button, Text } from "frosted-ui";

export function PromptCopyPanel(props: { body: string }) {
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
    <>
      <div className="mt-3 max-h-[min(60vh,420px)] w-full overflow-auto rounded-xl border border-[var(--hairline-gold)] bg-[var(--surface-2)] p-3">
        <textarea
          readOnly
          className="min-h-[240px] w-full resize-none border-0 bg-transparent text-[13px] leading-relaxed text-[var(--ink)] outline-none focus:outline-none"
          value={props.body}
        />
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button type="button" color="gold" onClick={copy}>
          {copied ? "Copied ✓" : "Copy prompt"}
        </Button>
      </div>
    </>
  );
}

export function PromptCopyDescription() {
  return (
    <Text size="2" color="gray">
      Copy this prompt into ChatGPT or Claude. No data is sent from this app.
    </Text>
  );
}
