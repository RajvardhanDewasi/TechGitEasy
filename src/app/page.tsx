import { GitBranch, LockKeyhole } from "lucide-react";
import { appConfig } from "@/config/app";
import { WorkerDemo } from "@/components/worker-demo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="frame flex items-center gap-3">
          <GitBranch className="brand" aria-hidden />
          <span className="wordmark">{appConfig.name}</span>
          <span className="version font-mono">v{appConfig.version}</span>
          <div className="ml-auto flex items-center gap-4">
            <span className="phase">
              Phase {appConfig.phase} <span className="long">· Foundation</span>
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="frame">
        {appConfig.features.workerDemo && <WorkerDemo />}
        <p className="privacy flex items-center justify-center gap-2">
          <LockKeyhole size={14} aria-hidden />
          Sample code stays on this device.
        </p>
      </main>
    </>
  );
}
