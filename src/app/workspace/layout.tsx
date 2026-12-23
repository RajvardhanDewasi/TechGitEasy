import type { ReactNode } from "react";
import WorkspaceShell from "@/features/workspace/shell";
import "./workspace.css";
export const metadata = {
  title: { default: "Workspace · TechGitEasy", template: "%s · TechGitEasy" },
};
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
