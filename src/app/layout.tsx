import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Fraunces, Manrope } from "next/font/google";
import { LeadWhopShell } from "@/components/lead-whop-shell";
import { LeadManagerProvider } from "@/lib/leads/context";
import "frosted-ui/styles.css";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["opsz", "SOFT"],
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lead Manager — Atelier",
  description:
    "AI-assisted follow-up for solopreneurs. Plan who to contact and what to say next.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0b09" },
  ],
};

const themeBootScript = `
(function() {
  try {
    var stored = localStorage.getItem('lm-theme');
    var theme = stored === 'light' || stored === 'dark'
      ? stored
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var d = document.documentElement;
    var c = d.classList;
    c.remove('light','dark');
    c.add(theme);
    d.setAttribute('data-theme', theme);
    d.style.colorScheme = theme;
  } catch (e) {
    var d = document.documentElement;
    d.classList.add('dark');
    d.setAttribute('data-theme', 'dark');
    d.style.colorScheme = 'dark';
  }
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hdrs = await headers();
  const whopUserToken = hdrs.get("x-whop-user-token");

  return (
    <html
      lang="en"
      className={`h-full ${fraunces.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeBootScript }}
        />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <LeadWhopShell>
          <LeadManagerProvider whopUserToken={whopUserToken}>
            {children}
          </LeadManagerProvider>
        </LeadWhopShell>
      </body>
    </html>
  );
}
