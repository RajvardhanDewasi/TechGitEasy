import { ArrowUpRight, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { appConfig } from "@/config/app";
import { Logo } from "@/components/logo";
import { WorkerDemo } from "@/components/worker-demo";
import { ThemeToggle } from "@/components/theme-toggle";
export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="frame flex items-center gap-3">
          <Link href="/" aria-label="TechGitEasy home">
            <Logo />
          </Link>
          <span className="version font-mono">v{appConfig.version}</span>
          <div className="ml-auto flex items-center gap-4">
            <Link href="/workspace" className="phase items-center gap-1 sm:flex">
              Open workspace <ArrowUpRight size={15} />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="frame">
        {process.env.NODE_ENV === "development" && (
          <Link className="review-link" href="/design-system">
            Design system <ArrowUpRight size={15} />
          </Link>
        )}
        <Link className="review-link" href="/#how">
          ← Back to How it works
        </Link>
        {appConfig.features.workerDemo && <WorkerDemo />}
        <p className="privacy flex items-center justify-center gap-2">
          <LockKeyhole size={14} aria-hidden />
          Sample code stays on this device.
        </p>
      </main>
    </>
  );
}
