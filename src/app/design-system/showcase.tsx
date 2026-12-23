"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Search,
  Menu,
  Shapes,
  SwatchBook,
  Type,
  MousePointer2,
  TextCursorInput,
  PanelLeft,
  MessageSquare,
  PanelsTopLeft,
  Table2,
  CodeXml,
  Workflow,
  Waves,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { CommandPalette, Sheet } from "@/components/ui/interactive";
import { NavItem, Shortcut } from "@/components/ui/display";
import { Brand, Colors, Typography, Motion } from "./foundations";
import {
  Buttons,
  Fields,
  Navigation,
  Feedback,
  Overlays,
  Data,
  Developer,
  Graph,
} from "./examples";

const groups = [
  {
    title: "Foundations",
    sections: [
      {
        id: "brand",
        name: "Brand identity",
        icon: Shapes,
        example: Brand,
        keywords: ["Logo variants", "Wordmark", "Tagline"],
      },
      {
        id: "color",
        name: "Color palette",
        icon: SwatchBook,
        example: Colors,
        keywords: ["Semantic tokens"],
      },
      {
        id: "typography",
        name: "Typography",
        icon: Type,
        example: Typography,
        keywords: ["Geist Sans", "Geist Mono"],
      },
      {
        id: "motion",
        name: "Motion",
        icon: Waves,
        example: Motion,
        keywords: ["Animation presets"],
      },
    ],
  },
  {
    title: "Components",
    sections: [
      {
        id: "buttons",
        name: "Buttons",
        icon: MousePointer2,
        example: Buttons,
        keywords: ["Icon button"],
      },
      {
        id: "forms",
        name: "Form controls",
        icon: TextCursorInput,
        example: Fields,
        keywords: ["Text input", "Checkbox", "Switch", "Search input", "Select", "Textarea"],
      },
      {
        id: "navigation",
        name: "Navigation",
        icon: PanelLeft,
        example: Navigation,
        keywords: ["Tabs", "Breadcrumbs", "Dropdown menu"],
      },
      {
        id: "feedback",
        name: "Feedback",
        icon: MessageSquare,
        example: Feedback,
        keywords: [
          "Alert",
          "Toast",
          "Progress",
          "Loading spinner",
          "Skeleton",
          "Empty state",
          "Error state",
        ],
      },
      {
        id: "overlays",
        name: "Overlays",
        icon: PanelsTopLeft,
        example: Overlays,
        keywords: ["Dialog", "Confirmation", "Sheet", "Popover", "Tooltip", "Command palette"],
      },
      {
        id: "data",
        name: "Data display",
        icon: Table2,
        example: Data,
        keywords: ["Avatar", "Table", "Scroll area", "Separator", "Collapsible", "Badges"],
      },
    ],
  },
  {
    title: "Developer tools",
    sections: [
      {
        id: "developer",
        name: "Code & Git",
        icon: CodeXml,
        example: Developer,
        keywords: [
          "Copy code",
          "Source reference",
          "Branch",
          "Commit",
          "Language",
          "Repository",
        ],
      },
      {
        id: "graph",
        name: "Graph language",
        icon: Workflow,
        example: Graph,
        keywords: ["Nodes", "Relationships", "Edges"],
      },
    ],
  },
];
const sections = groups.flatMap((g) => g.sections);
function go(id: string) {
  const section = document.getElementById(id);
  section?.focus({ preventScroll: true });
  section?.scrollIntoView();
  history.replaceState(null, "", "#" + id);
}

export function Showcase() {
  const [active, setActive] = useState("brand");
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector('[role="dialog"],[role="alertdialog"]')
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const track = () => {
      const current = sections
        .filter(
          ({ id }) =>
            (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 150,
        )
        .at(-1);
      setActive(current?.id ?? "brand");
    };
    track();
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", track);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", track);
    };
  }, []);
  const nav = (
    <nav aria-label="Design sections">
      {groups.map((group) => (
        <div className="nav-group" key={group.title}>
          <h2 className="eyebrow">{group.title}</h2>
          {group.sections.map(({ id, name, icon: Icon }) => (
            <NavItem
              key={id}
              sidebar
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setDrawer(false);
                requestAnimationFrame(() => go(id));
              }}
            >
              <Icon size={16} aria-hidden />
              {name}
            </NavItem>
          ))}
        </div>
      ))}
    </nav>
  );
  return (
    <div className="catalog">
      <a className="skip-link" href="#brand">
        Skip to examples
      </a>
      <header className="catalog-header">
        <div className="wrap flex items-center gap-4">
          <Sheet
            open={drawer}
            onOpenChange={setDrawer}
            title="Sections"
            description="Jump to a design example."
            trigger={
              <Button
                variant="ghost"
                iconOnly
                aria-label="Show sections"
                className="mobile-nav"
              >
                <Menu size={18} />
              </Button>
            }
          >
            {nav}
          </Sheet>
          <Link href="/">
            <Logo />
          </Link>
          <span className="header-label">Design system</span>
          <div className="ml-auto flex items-center gap-4">
            <CommandPalette
              open={open}
              onOpenChange={setOpen}
              trigger={
                <button className="finder" aria-label="Find a component">
                  <Search size={16} />
                  <span>Find a component</span>
                  <Shortcut>Ctrl K</Shortcut>
                </button>
              }
              items={sections.flatMap(({ id, name, keywords }) =>
                [name, ...keywords].map((label) => ({ label, action: () => go(id) })),
              )}
            />
            <ThemeToggle />
          </div>
        </div>
      </header>
      <div className="wrap catalog-layout">
        <aside>
          {nav}
          <Link href="/sandbox" className="sandbox-link">
            Worker sandbox <ArrowUpRight size={15} />
          </Link>
        </aside>
        <main className="catalog-main">
          <h1 className="sr-only">Design system</h1>
          {sections.map(({ id, name, example: Example }, index) => (
            <section
              className="specimen"
              tabIndex={-1}
              key={id}
              id={id}
              aria-labelledby={id + "-title"}
            >
              <div className="section-heading">
                <h2 className={index === 0 ? "type-page" : "type-section"} id={id + "-title"}>
                  {name}
                </h2>
                {index === 0 ? (
                  <span className="preview-flag">
                    <span />
                    Development preview
                  </span>
                ) : (
                  <span className="type-meta">
                    {String(index + 1).padStart(2, "0")} / {sections.length}
                  </span>
                )}
              </div>
              <Example />
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}
