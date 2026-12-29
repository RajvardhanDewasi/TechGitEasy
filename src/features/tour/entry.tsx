"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Compass, X } from "lucide-react";

const Tour = dynamic(() => import("./tour"), { ssr: false });
const preference = "tge:tour:v1";
const progress = "tge:tour:step";
const launch = "tge:start-tour";

export function startTour() {
  window.dispatchEvent(new Event(launch));
}

function remember(value: "dismissed" | "completed") {
  try {
    localStorage.setItem(preference, value);
  } catch {
    /* Storage can be disabled. */
  }
}

export function Invitation() {
  const [invite, show] = useState(false);
  useEffect(() => {
    const hide = () => show(false);
    window.addEventListener(launch, hide);
    const frame = requestAnimationFrame(() => {
      try {
        show(!localStorage.getItem(preference));
      } catch {
        /* Keep the permanent action. */
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(launch, hide);
    };
  }, []);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 text-sm max-[961px]:justify-center">
      <button
        className="inline-flex min-h-10 items-center gap-2 font-semibold text-primary hover:underline"
        onClick={startTour}
      >
        <Compass size={17} />
        Take Interactive Tour
      </button>
      {invite && (
        <span className="inline-flex items-center text-muted-foreground">
          New here? Try PaperTrade.
          <button
            aria-label="Dismiss tour invitation"
            className="p-2"
            onClick={() => {
              remember("dismissed");
              show(false);
            }}
          >
            <X size={16} />
          </button>
        </span>
      )}
    </div>
  );
}

export function TourHost() {
  const [step, set] = useState<number>();
  useEffect(() => {
    if (window.self !== window.top) {
      document.documentElement.dataset.embeddedDemo = "true";
      return () => {
        delete document.documentElement.dataset.embeddedDemo;
      };
    }
    const begin = () => {
      remember("dismissed");
      try {
        sessionStorage.setItem(progress, "0");
      } catch {
        /* Optional */
      }
      set(0);
    };
    window.addEventListener(launch, begin);
    const frame = requestAnimationFrame(() => {
      try {
        const stored = sessionStorage.getItem(progress);
        if (stored && /^\d$/.test(stored)) set(Number(stored));
      } catch {
        /* In-memory tour still works. */
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(launch, begin);
    };
  }, []);
  if (step === undefined) return null;
  return (
    <Tour
      step={step}
      move={(next) => {
        try {
          if (next === undefined) sessionStorage.removeItem(progress);
          else sessionStorage.setItem(progress, String(next));
        } catch {
          /* No refresh recovery when storage is blocked. */
        }
        if (next === 9) remember("completed");
        set(next);
      }}
    />
  );
}
