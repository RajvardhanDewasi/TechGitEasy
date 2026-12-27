import { useEffect, useRef, useState } from "react";
import type { Request, Reply } from "@/workers/revisions.worker";
export function useRevisionJob() {
  const ref = useRef<Worker | null>(null);
  const [busy, lock] = useState(false),
    [message, say] = useState("");
  useEffect(
    () => () => {
      ref.current?.terminate();
      ref.current = null;
    },
    [],
  );
  function cancel() {
    ref.current?.terminate();
    ref.current = null;
    lock(false);
    say("Cancelled.");
  }
  function start(request: Request, done: (reply: Reply) => void) {
    cancel();
    try {
      const w = new Worker(new URL("../../workers/revisions.worker.ts", import.meta.url), {
        type: "module",
      });
      ref.current = w;
      lock(true);
      say("Preparing…");
      w.onmessageerror = w.onerror = () => {
        if (ref.current !== w) return;
        cancel();
        say("Worker failed. Try smaller snapshots.");
      };
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (w !== ref.current) return;
        if (data.kind === "progress") {
          say(data.message);
          return;
        }
        cancel();
        if (data.kind === "error") say(data.message);
        else {
          say("");
          done(data);
        }
      };
      w.postMessage(request);
    } catch {
      cancel();
      say("Cannot start analysis. Check browser worker support and available memory.");
    }
  }
  return { start, cancel, busy, message };
}
