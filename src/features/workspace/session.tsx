"use client";
import { createContext, useState, type ReactNode } from "react";

import type { ViewId } from "./routes";
type Picked = { name: string; scope: string; repo: string; snapshot: string; tool?: ViewId };

export const Session = createContext({
  picked: undefined as Picked | undefined,
  pick: (() => {}) as (entry?: Picked) => void,
});
export function SessionProvider({ children }: { children: ReactNode }) {
  const [picked, pick] = useState<Picked>();

  return (
    <Session.Provider
      value={{
        picked,
        pick,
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
