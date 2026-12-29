import { notFound, redirect } from "next/navigation";
import { globalPages, findView } from "@/features/workspace/routes";
export default async function Destination({
  params,
}: {
  params: Promise<{ repositoryId: string }>;
}) {
  const { repositoryId: id } = await params;
  if (["quality", "documentation", "reports", "api"].includes(id) && !findView(id))
    redirect(globalPages.dashboard.href);
  notFound();
}
