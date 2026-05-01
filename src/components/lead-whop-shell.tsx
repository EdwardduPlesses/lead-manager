"use client";

import { Theme } from "frosted-ui";
import type { ReactNode } from "react";
import { WhopIframeSdkProvider } from "@whop/react/iframe";

function Themed(props: { children: ReactNode }) {
  return (
    <Theme accentColor="gold" appearance="dark" className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col">{props.children}</div>
    </Theme>
  );
}

/**
 * When `NEXT_PUBLIC_WHOP_APP_ID` is set (Whop embed), wrap with the iframe SDK.
 * Otherwise render theme only so local builds and standalone hosting work.
 */
export function LeadWhopShell(props: { children: ReactNode }) {
  const appId = typeof process.env.NEXT_PUBLIC_WHOP_APP_ID === "string"
    ? process.env.NEXT_PUBLIC_WHOP_APP_ID.trim()
    : "";
  if (!appId) {
    return <Themed>{props.children}</Themed>;
  }
  return (
    <WhopIframeSdkProvider>
      <Themed>{props.children}</Themed>
    </WhopIframeSdkProvider>
  );
}
