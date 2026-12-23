import { notFound } from "next/navigation";
import { paperTrade } from "@/config/sample";
import { views, findView, resolveRepository } from "@/features/workspace/routes";
import { RepositoryPage } from "@/features/workspace/repository-page";
import { WorkspaceState } from "@/features/workspace/states";

type Props = { params: Promise<{ repositoryId: string; view: string }> };
export function generateStaticParams() {
  return views.map((view) => ({ repositoryId: paperTrade.id, view: view.id }));
}
export async function generateMetadata({ params }: Props) {
  const { repositoryId, view } = await params;
  const context = resolveRepository(repositoryId);
  const page = findView(view);
  return {
    title:
      context.status === "demo" && page
        ? page.label + " · " + context.repository.name
        : "Unavailable",
  };
}
export default async function Page({ params }: Props) {
  const { repositoryId, view } = await params;
  const page = findView(view);
  if (!page) notFound();
  const context = resolveRepository(repositoryId);
  if (context.status !== "demo") return <WorkspaceState status={context.status} />;
  return <RepositoryPage view={page.id} />;
}
