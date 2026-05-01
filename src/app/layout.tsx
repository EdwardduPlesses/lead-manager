import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { LeadWhopShell } from "@/components/lead-whop-shell";
import { LeadManagerProvider } from "@/lib/leads/context";
import "frosted-ui/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Manager",
  description: "AI-assisted follow-up for solopreneurs. Plan who to contact and what to say next.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hdrs = await headers();
  const whopUserToken = hdrs.get("x-whop-user-token");

  return (
    <html lang="en" className="h-full dark" style={{ colorScheme: "dark" }} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col antialiased">
        <LeadWhopShell>
          <LeadManagerProvider whopUserToken={whopUserToken}>{children}</LeadManagerProvider>
        </LeadWhopShell>
      </body>
    </html>
  );
}
