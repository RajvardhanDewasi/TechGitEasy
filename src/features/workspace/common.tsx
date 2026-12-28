import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Plus,
  type LucideIcon,
} from "lucide-react";

import { demoHref, globalPages } from "./routes";

export function PageHeader({
  page,
  back = { href: globalPages.dashboard.href, label: "dashboard" },
  description,
  children,
}: {
  back?: { href: string; label: string };
  page: { label: string; icon: LucideIcon };
  description: string;
  children?: ReactNode;
}) {
  const Icon = page.icon;
  return (
    <div className="ws-page-heading">
      <div>
        <Link href={back.href} className="ws-return">
          <ArrowLeft size={16} aria-hidden />
          Back to {back.label}
        </Link>
        <h1>
          <Icon size={23} />
          {page.label}
        </h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
export function ImportLink() {
  return (
    <Link href={globalPages.import.href} className="button ws-outline" data-variant="outline">
      <Plus size={16} />
      Import Repository
    </Link>
  );
}
export function DemoLink() {
  return (
    <Link href={demoHref()} className="button" data-variant="primary">
      Open demo repository <ArrowRight size={16} />
    </Link>
  );
}

// A small layered repository mark. Decorative only, independent of graph data.
export function SampleArt() {
  return (
    <svg
      className="ws-art"
      viewBox="0 0 420 224"
      aria-hidden
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g stroke="var(--input)" opacity=".65">
        <path d="M0 110H76L135 76H194M24 159H86L142 127H189M91 30L145 61H216M257 101H331L377 75H420M290 143H364L407 168H420M222 167H313L368 199H420" />
        <path
          strokeDasharray="3 5"
          d="M36 202L142 141M249 49L313 12M254 65L340 15M118 187L189 146"
        />
      </g>
      <g stroke="var(--primary)" strokeWidth="1.4">
        <path d="M48 136H83L141 102H169M271 120H354L398 95H420" />
        {[
          [48, 136],
          [135, 76],
          [354, 120],
          [91, 30],
          [313, 167],
          [407, 168],
          [377, 75],
          [86, 159],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.3" fill="var(--surface)" />
        ))}
      </g>
      {[54, 27, 0].map((dy, i) => (
        <g
          key={dy}
          transform={`translate(0 ${dy})`}
          stroke={i === 2 ? "var(--primary)" : "var(--input)"}
          strokeWidth="1.3"
        >
          <path d="M126 83v7q0 4 6 7l77 42q7 4 14 0l77-42q6-3 6-7v-7" fill="var(--muted)" />
          <path
            d="M132 77l77-42q7-4 14 0l77 42q12 6 0 12l-77 42q-7 4-14 0l-77-42q-12-6 0-12Z"
            fill={i === 2 ? "var(--chip)" : "var(--elevated)"}
          />
          <path d="M147 101l12 6m5 3 3 2" stroke="var(--primary)" strokeWidth="2" />
        </g>
      ))}
      <g transform="matrix(1 .55 -1 .55 216 83)" stroke="var(--primary)" strokeWidth="3.3">
        <path d="M-15-13v27M-15 9C-15-1 15 9 15-14" />
        <circle cx="-15" cy="-18" r="5" />
        <circle cx="-15" cy="19" r="5" />
        <circle cx="15" cy="-19" r="5" />
      </g>
    </svg>
  );
}
export function ResourceRow({
  href,
  icon: Icon,
  label,
  detail,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
}) {
  return (
    <Link className="ws-resource" href={href}>
      <Icon size={17} />
      <span>
        {label}
        {detail && <small>{detail}</small>}
      </span>
      {href.startsWith("/workspace") ? <ChevronRight size={15} /> : <ArrowUpRight size={15} />}
    </Link>
  );
}
