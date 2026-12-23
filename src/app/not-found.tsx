import Link from "next/link";
export default function NotFound() {
  return (
    <main className="frame">
      <h1>Page not found</h1>
      <Link href="/" className="underline">
        Return to the demo
      </Link>
    </main>
  );
}
