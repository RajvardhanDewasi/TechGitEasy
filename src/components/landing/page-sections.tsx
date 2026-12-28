import {
  ArrowRight,
  ArrowDownRight,
  ChevronRight,
  FileArchive,
  FolderTree,
  GitFork,
  ScanSearch,
  Workflow,
  ShieldCheck,
  Cpu,
  TextSelect,
  MessagesSquare,
  Blocks,
  Braces,
  Atom,
  Hexagon,
  CodeXml,
} from "lucide-react";
import { Collapsible } from "@/components/ui/display";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import Link from "next/link";
export function Technologies() {
  return (
    <div className="support-strip">
      <div className="bound">
        <span className="mono-label">Supported stack</span>
        <ul>
          {[
            ["JavaScript", "JS"],
            ["TypeScript", "TS"],
            ["JSX", CodeXml],
            ["TSX", Braces],
            ["React", Atom],
            ["Next.js", "N"],
            ["Node.js", Hexagon],
            ["Express.js", "ex"],
          ].map(([label, Icon]) => (
            <li key={String(label)}>
              {typeof Icon === "string" ? (
                <b aria-hidden>{Icon}</b>
              ) : (
                Icon && <Icon size={22} strokeWidth={1.6} aria-hidden />
              )}
              {String(label)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
const steps = [
  {
    title: "Import",
    icon: FileArchive,
    body: "Choose a public GitHub repository or open a local ZIP file.",
  },
  {
    title: "Analyze",
    icon: ScanSearch,
    body: "A browser worker identifies symbols and connects files, functions and tests.",
  },
  {
    title: "Explore",
    icon: Workflow,
    body: "Follow a path, review a change and see which tests are worth running first.",
  },
];
export function HowItWorks() {
  return (
    <section id="how" className="landing-section bound">
      <div className="section-label">How it works</div>
      <h2>From source to a dependency map.</h2>
      <div className="workflow">
        {steps.map(({ title, body, icon: Icon }, i) => (
          <article key={title}>
            <div>
              <Icon size={24} />
              {i < 2 && (
                <span>
                  <ChevronRight size={15} />
                </span>
              )}
            </div>
            <h3>
              <small>0{i + 1}</small>
              {title}
            </h3>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <p className="flow-note">
        <Link href="/workspace/import">
          Import a repository <ArrowRight size={14} />
        </Link>
        {" or "}
        <Link href="/sandbox" prefetch={false}>
          Try the two-file worker sandbox <ArrowRight size={14} />
        </Link>
      </p>
    </section>
  );
}
export function Privacy() {
  return (
    <section id="architecture" className="landing-section bound section-columns">
      <div>
        <div className="section-label">Browser-first architecture</div>
        <h2>Your code stays under your control.</h2>
        <p>
          Browser workers analyze your files on this device. You can explore dependencies and
          review changes without an account or AI.
        </p>
        <p>
          Optional AI uses reviewed excerpts from an approved public sample. You choose whether
          to send them. Local and private projects stay on your device.
        </p>
      </div>
      <div className="architecture-figure" aria-label="Repository analysis data flow">
        <div className="mono-label">
          <ShieldCheck size={16} /> On this device
        </div>
        <div className="pipeline">
          <span>
            <FolderTree />
            Repository
          </span>
          <ArrowRight />
          <span>
            <Cpu />
            Browser worker
          </span>
          <ArrowRight />
          <span>
            <GitFork />
            Local analysis
          </span>
        </div>
        <div className="mono-label">
          <ArrowDownRight size={16} /> Optional · public samples only
        </div>
        <div className="pipeline">
          <span>
            <TextSelect />
            Approved context
          </span>
          <ArrowRight />
          <span>
            <MessagesSquare />
            AI assistant
          </span>
        </div>
      </div>
    </section>
  );
}
const faq = [
  [
    "What is TechGitEasy?",
    "TechGitEasy maps dependencies in JavaScript and TypeScript projects. The interactive PaperTrade demo shows how a change can reach other files, routes and tests.",
  ],
  [
    "How does repository analysis work?",
    "The engine parses source into syntax trees, resolves references and connects them in a directed graph. This page uses a hand-authored sample. The separate worker sandbox really parses two TypeScript files.",
  ],
  [
    "Does TechGitEasy execute my code?",
    "No. Imported files are read as text. TechGitEasy never installs your project dependencies, runs scripts or executes uploaded tests.",
  ],
  [
    "Is my source code uploaded to a server?",
    "ZIP analysis stays in your browser. With an account you can separately approve saving project metadata. Optional AI is limited to reviewed sample excerpts.",
  ],
  [
    "Which programming languages are supported?",
    "You can analyze JavaScript, TypeScript, JSX and TSX, with selected patterns from React, Next.js, Node.js and Express.js.",
  ],
  [
    "Does TechGitEasy require AI?",
    "No. Graph traversal and the worker demo run locally. The sample assistant uses prewritten answers and makes no model requests.",
  ],
  [
    "How does change impact analysis work?",
    "Starting at a component, the demo follows incoming references to its consumers. One step means direct impact. Longer paths are indirect. These are reasons to review code, not predictions of failure.",
  ],
  [
    "Can I analyze private repositories?",
    "Yes. Download your repository as a ZIP, open Import Repository and choose Upload ZIP. Direct GitHub imports require a public repository.",
  ],
  [
    "Is TechGitEasy free to use?",
    "The demo is free and needs no account or API key. The academic project targets free-tier operation, subject to service limits.",
  ],
];
export function FAQ() {
  return (
    <section id="faq" className="landing-section bound faq">
      <div>
        <div className="section-label">FAQ</div>
        <h2>Common questions.</h2>
      </div>
      <div>
        {faq.map(([q, a]) => (
          <Collapsible key={q} title={q!}>
            <p>{a}</p>
          </Collapsible>
        ))}
      </div>
    </section>
  );
}
export function Closing() {
  return (
    <section className="closing">
      <div className="bound">
        <Logo variant="mark" />
        <h2>Make your next change with confidence.</h2>
        <p>
          Explore the connections behind your code and understand what your changes could
          affect.
        </p>
        <a className="button" data-variant="primary" href="#demo">
          Explore Interactive Demo <ArrowRight size={17} />
        </a>
      </div>
    </section>
  );
}
export function MarketingFooter() {
  return (
    <footer className="bound marketing-footer">
      <div>
        <div>
          <Logo />
          <p>
            Understand your codebase.
            <br />
            Before you change it.
          </p>
        </div>
        <nav aria-label="Footer">
          <a href="#features">Features</a>
          <a href="#demo">Interactive Demo</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <ThemeToggle />
      </div>
      <div>
        <span>© {new Date().getFullYear()} TechGitEasy</span>
        {process.env.NODE_ENV === "development" && (
          <Link href="/design-system" prefetch={false}>
            <Blocks size={14} /> Design system
          </Link>
        )}
        <span>Built by Rajvardhan Dewasi</span>
      </div>
    </footer>
  );
}
