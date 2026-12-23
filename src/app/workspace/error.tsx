"use client";
import { WorkspaceState } from "@/features/workspace/states";
export default function WorkspaceError({ reset }: { reset: () => void }) {
  return <WorkspaceState status="error" retry={reset} />;
}
