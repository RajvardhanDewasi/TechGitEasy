import { ImportPage } from "@/features/workspace/pages";
import { globalPages } from "@/features/workspace/routes";
export const metadata = { title: globalPages.import.label };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ source?: string }>;
}) {
  return <ImportPage zip={(await searchParams).source === "zip"} />;
}
