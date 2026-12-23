import Link from "next/link";
import { CircleAlert, FolderSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/display";
import { root, globalPages, type RepositoryContext } from "./routes";

export function WorkspaceState({
  status,
  retry,
}: {
  status: Exclude<RepositoryContext["status"], "demo"> | "missing";
  retry?: () => void;
}) {
  if (status === "loading")
    return (
      <div role="status" className="ws-page">
        <p>Loading workspace…</p>
        <Skeleton className="w-1/3 mt-5" />
        <Skeleton className="w-2/3 mt-3" />
      </div>
    );
  const error = status === "error";
  const missing = status === "missing";
  return (
    <div className="ws-page">
      <div className="ws-empty" role={error ? "alert" : "status"}>
        {error ? <CircleAlert size={25} /> : <FolderSearch size={25} />}
        <h1>
          {error
            ? "Workspace could not load"
            : missing
              ? "Page not found"
              : status === "unavailable"
                ? "Repository unavailable"
                : "Choose a repository"}
        </h1>
        <p>
          {error
            ? "Try loading this view again."
            : missing
              ? "This workspace view does not exist."
              : "Choose an available sample to continue in Guest Mode."}
        </p>
        {retry && <Button onClick={retry}>Try again</Button>}
        <Link
          className="ws-secondary-link"
          href={missing ? root : globalPages.repositories.href}
        >
          {missing ? "Return to dashboard" : "Open repositories"}
        </Link>
      </div>
    </div>
  );
}
