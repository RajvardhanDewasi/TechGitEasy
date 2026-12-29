import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, Compass, Check, RotateCcw } from "lucide-react";
import { demoHref, globalPages } from "../workspace/routes";
import { steps } from "./steps";
import "./tour.css";

type Props = { step: number; move: (step?: number) => void };
type FocusState = { name?: string; done?: boolean; away?: boolean; slow?: boolean };

function useSpotlight(step: number, revision: number) {
  const frame = useRef<HTMLIFrameElement>(null),
    ring = useRef<HTMLDivElement>(null);
  const [status, update] = useState<FocusState>({});
  const [structure, show] = useState(false);
  const item = steps[step]!;
  useEffect(() => {
    const host = frame.current,
      border = ring.current;
    if (!host || !border || !item.view) return;
    const path = demoHref(item.view);
    let last: HTMLElement | null = null;
    let started = performance.now();
    let state = "";
    function publish(next: FocusState) {
      const key = JSON.stringify(next);
      if (state !== key) {
        state = key;
        update(next);
      }
    }
    function measure() {
      if (!host || !border) return;
      const doc = host.contentDocument;
      const away = !!doc && doc.URL !== "about:blank" && doc.location.pathname !== path;
      const result = item.result;
      const done =
        !!result && !!doc?.querySelector(result.ready ?? '[data-tour="' + result.name + '"]');
      const name = structure ? "structure" : done ? result?.name : item.target;
      const target = doc?.querySelector<HTMLElement>('[data-tour="' + name + '"]');
      if (
        away ||
        !target?.offsetWidth ||
        !doc?.documentElement.dataset.embeddedDemo ||
        (item.ready && !doc.querySelector(item.ready))
      ) {
        border.hidden = true;
        if (last) {
          started = performance.now();
          last = null;
        }
        publish({ away, slow: performance.now() - started > 10000 });
        return;
      }
      if (last !== target) {
        doc.documentElement.dataset.walkthrough = "true";
        (target.closest(".flow-wrap") ?? target).scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: "instant",
        });
        last = target;
      }
      const r = target.getBoundingClientRect();
      const counts = name === "impact" ? doc.querySelector('[data-tour="counts"]') : null;
      const x = Math.max(4, r.x - 5),
        y = Math.max(4, (counts?.getBoundingClientRect().y ?? r.y) - 5);
      const w = Math.min(host.clientWidth - 4, r.right + 5) - x,
        h = Math.min(host.clientHeight - 4, r.bottom + 5) - y;
      border.hidden = w < 4 || h < 4;
      if (!border.hidden) {
        Object.assign(border.style, {
          left: x + "px",
          top: y + "px",
          width: w + "px",
          height: h + "px",
        });
      }
      publish({ name, done, away: border.hidden });
    }
    const timer = setInterval(measure, 90);
    measure();
    return () => clearInterval(timer);
  }, [item, structure, revision, frame, ring]);
  return { frame, ring, status, structure, show };
}

function Guide({ step, move }: Props) {
  const item = steps[step]!,
    end = step === steps.length - 1;
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const [revision, reload] = useState(0);
  const { frame, ring, status, structure, show } = useSpotlight(step, revision);
  const { name, done, slow, away } = status;
  const waiting = item.view && !name && !slow && !away;
  const locked = !!(waiting || (item.result && !done && !slow && !away));
  const exit = (path: string) => {
    move();
    router.push(path);
  };
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const host = frame.current;
    const child = host?.contentWindow;
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        move();
        return;
      }
      if (event.key === "Tab" && child && name) {
        const target = frame.current?.contentDocument?.querySelector<HTMLElement>(
          '[data-tour="' + name + '"]',
        );
        const selector = 'button:not(:disabled), a[href],summary,[tabindex="0"]';
        const entries = target?.closest<HTMLElement>(selector)
          ? [target.closest<HTMLElement>(selector)!]
          : Array.from(target?.querySelectorAll<HTMLElement>(selector) ?? []).filter(
              (e) => e.offsetWidth,
            );
        const controls = Array.from(
          document.querySelectorAll<HTMLElement>(".tour-card button:not(:disabled)"),
        );
        const list = [...controls, ...entries];
        const current = event.target as HTMLElement;
        const index = list.indexOf(current);
        event.preventDefault();
        const next = event.shiftKey ? Math.max(index, 0) - 1 : index + 1;
        list[(next + list.length) % list.length]?.focus();
        return;
      }
      if (event.currentTarget === child) {
        if (
          event.key === "?" ||
          ((event.ctrlKey || event.metaKey) && ["k", "b"].includes(event.key))
        )
          event.stopPropagation();
        return;
      }
      if (event.key === "ArrowLeft" && step > 0) move(step - 1);
      if (event.key === "ArrowRight" && !locked && !end) move(step + 1);
      event.stopPropagation();
    }
    window.addEventListener("keydown", keyboard, true);
    const attach = () => child?.addEventListener("keydown", keyboard, true);
    attach();
    host?.addEventListener("load", attach);
    return () => {
      window.removeEventListener("keydown", keyboard, true);
      host?.removeEventListener("load", attach);
      child?.removeEventListener("keydown", keyboard, true);
    };
  }, [step, move, end, name, locked, revision, frame]);
  const message = waiting
    ? "Opening PaperTrade…"
    : away
      ? "You’re exploring beyond the spotlight. Return to this step or continue."
      : slow
        ? "This view is taking longer than expected. Reload it or continue."
        : structure
          ? "Compare file counts by language. The connected modules above show where internal imports concentrate."
          : done
            ? item.result?.text
            : item.text;
  return (
    <>
      {item.view && (
        <div className="tour-stage">
          <iframe
            key={revision}
            ref={frame}
            title="PaperTrade interactive workspace"
            src={demoHref(item.view) + (item.query ?? "")}
          />
          <div ref={ring} hidden className="tour-ring" />
        </div>
      )}
      <section className="tour-card" data-compact={!item.view}>
        <div
          className="tour-track"
          role="progressbar"
          aria-label="Tour progress"
          aria-valuenow={step + 1}
          aria-valuemin={1}
          aria-valuemax={steps.length}
        >
          <div style={{ width: (100 * (step + 1)) / steps.length + "%" }} />
        </div>
        <div className="tour-body">
          <div className="tour-label">
            {end ? <Check size={16} /> : <Compass size={16} />} PaperTrade <span>·</span> Step{" "}
            {step + 1} of {steps.length}
          </div>
          <h2 ref={heading} tabIndex={-1} id="tour-heading" aria-describedby="tour-instruction">
            {item.title}
          </h2>
          <p aria-live="polite" id="tour-instruction">
            {message}
          </p>
          {step === 1 && name && (
            <button className="tour-link" onClick={() => show(!structure)}>
              {structure ? "Show statistics" : "Show source structure"}
            </button>
          )}
          {(slow || away) && (
            <button className="tour-link" onClick={() => reload(revision + 1)}>
              Return to step
            </button>
          )}
        </div>
        {end && (
          <div className="tour-choices">
            <button className="tour-primary" onClick={() => exit(globalPages.import.href)}>
              Import Your Repository <ArrowRight size={16} />
            </button>
            <button onClick={() => exit(demoHref())}>Continue Exploring</button>
            <button onClick={() => move(0)}>
              <RotateCcw size={15} />
              Replay Tour
            </button>
          </div>
        )}
        <div className="tour-actions">
          {!end && <button onClick={() => move()}>Skip</button>}
          {step > 0 && (
            <button onClick={() => move(step - 1)}>
              <ChevronLeft size={16} />
              Previous
            </button>
          )}
          {end ? (
            <button onClick={() => move()}>Finish</button>
          ) : (
            <button className="tour-primary" disabled={locked} onClick={() => move(step + 1)}>
              Next <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>
    </>
  );
}

export default function Tour(props: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="tour"
      aria-labelledby="tour-heading"
      ref={modal}
      onCancel={(event) => {
        event.preventDefault();
        props.move();
      }}
    >
      <Guide key={props.step} {...props} />
    </dialog>
  );
}
