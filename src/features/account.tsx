"use client";
import Image from "next/image";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { UserRound } from "lucide-react";
import { z } from "zod";
const identity = z.object({
  state: z.literal("authenticated"),
  fresh: z.boolean(),
  expires: z.iso.datetime(),
  user: z.object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
    login: z.string(),
    name: z.string().nullable(),
    image: z
      .string()
      .regex(/^https:\/\/avatars\.githubusercontent\.com\/u\/\d+(?:\?v=\d+)?$/)
      .nullable(),
    email: z.string().nullable(),
    createdAt: z.iso.datetime(),
  }),
});
const status = z.union([
  identity,
  z.object({ state: z.enum(["guest", "unavailable", "error", "expired"]) }),
]);
type Account = z.infer<typeof status> | { state: "loading" };
const Context = createContext<{ account: Account; logout: () => void; refresh: () => void }>({
  account: { state: "loading" },
  logout() {},
  refresh() {},
});
export function useAccount() {
  const value = useContext(Context);
  const user = value.account.state === "authenticated" ? value.account.user : null;
  return {
    ...value,
    user,
    scope: user ? "user:" + user.id : "guest",
    name: user?.name || user?.login || "Guest Mode",
  };
}
export function Avatar({ size = 18 }: { size?: number }) {
  const { user } = useAccount();
  return user?.image ? (
    <Image
      unoptimized
      referrerPolicy="no-referrer"
      width={size}
      height={size}
      alt=""
      className="rounded-full"
      src={user.image}
    />
  ) : (
    <UserRound size={size} />
  );
}
const change = "techgiteasy-account-change";
export function sessionChanged() {
  window.dispatchEvent(new Event(change));
  try {
    localStorage.setItem(change, String(Date.now()));
  } catch {
    /* focus and expiry also revalidate */
  }
}
export async function authenticate(signOut = false) {
  const csrf = await fetch("/api/auth/csrf", {
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const { csrfToken } = z.object({ csrfToken: z.string().min(1) }).parse(await csrf.json());
  const response = await fetch("/api/auth/" + (signOut ? "signout" : "signin/github"), {
    method: "POST",
    body: new URLSearchParams({ csrfToken, callbackUrl: "/workspace", json: "true" }),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Authentication unavailable");
  const { url } = z.object({ url: z.string() }).parse(await response.json());
  if (signOut) {
    if (new URL(url, location.origin).pathname !== "/workspace")
      throw new Error("Sign out failed");
    sessionChanged();
    return;
  }
  const target = new URL(url);
  if (target.origin !== "https://github.com" || target.pathname !== "/login/oauth/authorize")
    throw new Error("Login failed");
  location.assign(target.href);
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, set] = useState<Account>({ state: "loading" });
  const [version, bump] = useState(0);
  const [problem, report] = useState(false);
  const refresh = () => bump((x) => x + 1);
  useEffect(() => {
    let active = true,
      serial = 0;
    async function read() {
      const number = ++serial;
      try {
        const res = await fetch("/api/session", {
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        const next = status.parse(await res.json());
        if (active && number === serial)
          set((old) =>
            old.state === "authenticated" && next.state === "guest"
              ? { state: "expired" }
              : next,
          );
      } catch {
        if (active && number === serial) set({ state: "error" });
      }
    }
    const clear = () => {
      set({ state: "loading" });
      void read();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === change) clear();
    };
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) clear();
    };
    void read();
    window.addEventListener(change, clear);
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", resume);
    window.addEventListener("focus", read);
    return () => {
      active = false;
      window.removeEventListener(change, clear);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", read);
    };
  }, [version]);
  useEffect(() => {
    if (account.state !== "authenticated") return;
    const remaining = Date.parse(account.expires) - Date.now();
    const timer = setTimeout(
      () => {
        if (remaining <= 120000) set({ state: "expired" });
        refresh();
      },
      Math.min(120000, Math.max(0, remaining)),
    );
    return () => clearTimeout(timer);
  }, [account]);
  async function logout() {
    report(false);
    try {
      await authenticate(true);
      location.replace("/workspace");
    } catch {
      report(true);
      refresh();
    }
  }
  return (
    <Context.Provider value={{ account, logout, refresh }}>
      {problem && (
        <p role="alert">Could not confirm sign-out. Check your connection and try again.</p>
      )}
      <div
        style={{ display: "contents" }}
        key={account.state === "authenticated" ? account.user.id : "guest"}
      >
        {children}
      </div>
    </Context.Provider>
  );
}
export const accountLabel = {
  guest: "Continue as a guest or connect your GitHub profile.",
  loading: "Checking sign-in…",
  authenticated: "Signed in with GitHub.",
  error: "Could not verify your account. Guest tools are still available.",
  expired: "Your session has expired. Sign in again to see account data.",
  unavailable:
    "GitHub sign-in is unavailable on this installation. Guest tools work without an account.",
};
