"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, GitBranch, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { authenticate, accountLabel, useAccount } from "@/features/account";
import "./login.css";
export default function Login({ failed }: { failed: boolean }) {
  const { account, user, name, logout, refresh } = useAccount();
  const [busy, setBusy] = useState(false),
    [error, show] = useState(failed);
  return (
    <main className="login-screen">
      <section aria-labelledby="sign-in">
        <header>
          <Link href="/">
            <Logo />
          </Link>
          <ThemeToggle />
        </header>
        <h1 id="sign-in">{user ? "Welcome, " + name : "Sign in to your workspace"}</h1>
        <p>Save preferences and approved project summaries across devices.</p>
        <p role="status">{accountLabel[account.state]}</p>
        {error && (
          <p role="alert">GitHub sign-in didn’t finish. Try again or continue as a guest.</p>
        )}
        {user ? (
          <Button variant="outline" onClick={logout}>
            Sign out
          </Button>
        ) : account.state === "error" ? (
          <Button onClick={refresh}>Retry connection</Button>
        ) : (
          <Button
            disabled={account.state === "unavailable"}
            loading={busy || account.state === "loading"}
            onClick={async () => {
              setBusy(true);
              show(false);
              try {
                await authenticate();
              } catch {
                setBusy(false);
                show(true);
              }
            }}
          >
            <GitBranch size={17} />
            Continue with GitHub
          </Button>
        )}
        <Link className="button" data-variant={user ? "primary" : "outline"} href="/workspace">
          {user ? "Open Workspace" : "Continue as Guest"}
          <ArrowRight size={15} />
        </Link>
        <footer>
          <ShieldCheck size={18} />
          <p>
            Sign-in reads your profile. Your source stays in this browser. Guest saves remain
            separate.
          </p>
        </footer>
        <Link href="/">← Return to homepage</Link>
      </section>
    </main>
  );
}
