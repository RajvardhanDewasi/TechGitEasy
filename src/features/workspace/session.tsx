"use client";
import { createContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { type ViewId, views, demoHref } from "./routes";
type Picked = { name: string; scope: string; repo: string; snapshot: string; tool?: ViewId };
type Visit = { title: string; href: string; time: string };
export const Session = createContext({
  picked: undefined as Picked | undefined,
  pick: (() => {}) as (entry?: Picked) => void,
  visits: [] as Visit[],
  reports: [] as string[],
  record: (() => {}) as (name: string) => void,
  clear: () => {},
});
export function SessionProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [picked, pick] = useState<Picked>();
  const [visits, save] = useState<Visit[]>([]);
  const [reports, generate] = useState<string[]>([]);
  useEffect(() => {
    const view = views.find((v) => demoHref(v.id) === path);
    if (!view) return;
    const timer = setTimeout(() => {
      const time = new Date().toLocaleTimeString();
      save((list) => [{ title: view.label, href: path, time }, ...list].slice(0, 6));
    }, 0);
    return () => clearTimeout(timer);
  }, [path]);
  return (
    <Session.Provider
      value={{
        picked,
        pick,
        visits,
        reports,
        record: (name) => generate([name, ...reports].slice(0, 8)),
        clear: () => {
          save([]);
          generate([]);
        },
      }}
    >
      {children}
    </Session.Provider>
  );
}

export type LocalTools = {
  name: string;
  active: ViewId;
  available: ViewId[];
  open: (id: ViewId) => void;
  leave: () => void;
};
export const RegisterTools = createContext<(tools?: LocalTools) => void>(() => {});
