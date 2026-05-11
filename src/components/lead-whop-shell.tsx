"use client";

import { Theme } from "frosted-ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { WhopIframeSdkProvider } from "@whop/react/iframe";

type ThemeMode = "light" | "dark";

type ThemeCtx = {
  theme: ThemeMode;
  toggle: () => void;
  setTheme: (t: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeCtx | null>(null);

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useAppTheme must be used inside LeadWhopShell");
  return ctx;
}

function readInitialTheme(): ThemeMode {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

function ThemedInner(props: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
    try {
      localStorage.setItem("lm-theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const setTheme = useCallback((t: ThemeMode) => setThemeState(t), []);
  const toggle = useCallback(
    () => setThemeState((t) => (t === "dark" ? "light" : "dark")),
    [],
  );

  const value = useMemo(() => ({ theme, toggle, setTheme }), [theme, toggle, setTheme]);

  return (
    <ThemeContext.Provider value={value}>
      <Theme
        accentColor="gold"
        appearance="inherit"
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col">{props.children}</div>
      </Theme>
    </ThemeContext.Provider>
  );
}

/**
 * When `NEXT_PUBLIC_WHOP_APP_ID` is set (Whop embed), wrap with the iframe SDK.
 * Otherwise render theme only so local builds and standalone hosting work.
 */
export function LeadWhopShell(props: { children: ReactNode }) {
  const appId =
    typeof process.env.NEXT_PUBLIC_WHOP_APP_ID === "string"
      ? process.env.NEXT_PUBLIC_WHOP_APP_ID.trim()
      : "";
  if (!appId) {
    return <ThemedInner>{props.children}</ThemedInner>;
  }
  return (
    <WhopIframeSdkProvider>
      <ThemedInner>{props.children}</ThemedInner>
    </WhopIframeSdkProvider>
  );
}
