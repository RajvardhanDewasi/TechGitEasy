import { redirect } from "next/navigation";
import { globalPages } from "@/features/workspace/routes";
// Historical bundled URLs never identify a device import.
export default function LegacyRepository() {
  redirect(globalPages.repositories.href);
}
