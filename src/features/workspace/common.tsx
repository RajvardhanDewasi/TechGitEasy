import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronRight, Plus, type LucideIcon } from "lucide-react";

import { globalPages } from "./routes";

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
