import { WorkspaceState } from "@/features/workspace/states";
export default function WorkspaceNotFound() {
  return <WorkspaceState status="missing" />;
}
