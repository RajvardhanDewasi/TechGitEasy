import Login from "./login";
export const metadata = { title: "Sign in · TechGitEasy", referrer: "no-referrer" as const };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return <Login failed={(await searchParams).error !== undefined} />;
}
