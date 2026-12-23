"use client";
import { Button } from "@/components/ui/button";
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main className="frame">
      <h1 role="alert">The demo could not load.</h1>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
