"use client";
import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/display";

const panels = [
  {
    id: "preview",
    label: "Precomputed architecture",
    title: "Explore TechGitEasy.",
    View: dynamic(() => import("./product")),
  },
  {
    id: "features",
    label: "Features",
    title: "From repository to understanding.",
    View: dynamic(() => import("./features")),
  },
  {
    id: "impact",
    label: "Architecture impact",
    title: "See what changes when your code does.",
    View: dynamic(() => import("./impact")),
  },
  {
    id: "assistant",
    label: "Local evidence",
    title: "Trace a dependency to its source.",
    View: dynamic(() => import("./assistant")),
  },
];
function Experience({ id, label, title, View }: (typeof panels)[number]) {
  const ref = useRef<HTMLElement>(null);
  const [ready, load] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load(true);
          observer.disconnect();
        }
      },
      { rootMargin: "700px" },
    );
    const reveal = () => {
      if (location.hash === "#" + id) {
        load(true);
        observer.disconnect();
      }
    };
    if (ref.current) observer.observe(ref.current);
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", reveal);
    };
  }, [id]);
  return (
    <section id={id} ref={ref} className="landing-section bound">
      <div className="section-label">{label}</div>
      <h2>{title}</h2>
      <div className="example-stage">
        <Suspense fallback={<Skeleton className="w-1/3" />}>{ready && <View />}</Suspense>
      </div>
    </section>
  );
}
export function Experiences() {
  return (
    <>
      {panels.map((item) => (
        <Experience key={item.id} {...item} />
      ))}
    </>
  );
}
