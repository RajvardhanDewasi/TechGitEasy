import type { ReactNode } from "react";
import WorkspaceShell from "@/features/workspace/shell";
import "./workspace.css";
import "./tools.css";
import { SessionProvider } from "@/features/workspace/session";
export const metadata = {
  title: { default: "Workspace · TechGitEasy", template: "%s · TechGitEasy" },
};
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <WorkspaceShell>{children}</WorkspaceShell>
    </SessionProvider>
  );
}
