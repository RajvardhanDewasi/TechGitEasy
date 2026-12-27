import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { Version } from "@/analysis/revisions";
import type { Span } from "@/analysis/semantic/model";
const Versions = dynamic(() => import("./versions"), { ssr: false });
const Boundaries = dynamic(() => import("./boundaries"), { ssr: false });
const Reading = dynamic(() => import("./reading"), { ssr: false });
const Flow = dynamic(() => import("./flow"), { ssr: false });
export const tools = [
  "Time Machine",
  "Architecture rules",
  "Onboarding roadmap",
  "Execution flow",
  "Compare repositories",
];
export default function Extensions({
  saved,
  current,
  tool,
  close,
  open,
  go,
}: {
  saved: boolean;
  current: Version;
  tool: string;
  close: () => void;
  open: (v: Version) => void;
  go: (s: Span) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={tool}
      onCancel={close}
      className="m-auto max-h-[92vh] w-[min(1180px,96vw)] overflow-auto bg-transparent text-inherit backdrop:bg-black/60"
    >
      <div className="box stack break-words">
        <div className="bar spread">
          <h2>{tool}</h2>
          <button className="pill" onClick={close}>
            Close tool
          </button>
        </div>
        {tool === "Time Machine" && <Versions current={current} open={open} />}{" "}
        {tool === "Architecture rules" && <Boundaries r={current.r} go={go} />}
        {tool === "Onboarding roadmap" && <Reading saved={saved} current={current} go={go} />}
        {tool === "Execution flow" && <Flow r={current.r} go={go} />}
        {tool === "Compare repositories" && <Versions all current={current} open={open} />}
      </div>
    </dialog>
  );
}
