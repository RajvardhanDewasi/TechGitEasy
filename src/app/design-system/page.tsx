import { notFound } from "next/navigation";
import { Showcase } from "./showcase";
import "./preview.css";

export const metadata = {
  title: "Design system · TechGitEasy",
  robots: { index: false, follow: false },
};

export default function DesignSystem() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Showcase />;
}
