import { notFound } from "next/navigation";

import "./preview.css";

export const metadata = {
  title: "Design system · TechGitEasy",
  robots: { index: false, follow: false },
};

export default async function DesignSystem() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { Showcase } = await import("./showcase");
  return <Showcase />;
}
