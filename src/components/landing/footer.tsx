import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Blocks,
  BookMarked,
  GitFork,
  PanelsTopLeft,
  GitMerge,
  GitBranch,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { social } from "@/config/social";
import { findView, globalPages } from "@/features/workspace/routes";

const product = [
  ["architecture", "Architecture Explorer"],
  ["code", "Code Explorer"],
  ["dependencies", "Dependency Explorer"],
  ["impact", "Impact Analysis"],
  ["api", "API Explorer"],
] as const;
const connections = [
  ["GitHub Profile", social.github],
  ["LinkedIn", social.linkedin],
  ["Personal Portfolio", social.portfolio],
  ["Contact Developer", social.email && "mailto:" + social.email],
] as const;

function Circuit({ right = false }: { right?: boolean }) {
  const Icon = right ? GitMerge : GitBranch;
  return (
    <div className="end-circuit" data-right={right} aria-hidden="true">
      <svg viewBox="0 0 320 240" fill="none">
        <g stroke="currentColor" strokeWidth="1.4">
          <path
            d="M0 34H92Q110 34 110 52V102Q110 120 128 120H310M0 180H65Q82 180 82 163V137Q82 120 99 120H175"
            opacity=".4"
          />
          <path d="M0 120H236Q252 120 252 104V82Q252 66 268 66H294M166 120Q184 120 184 138V188Q184 204 200 204H238" />
          <path d="M26 75H154Q170 75 170 91V120" strokeDasharray="3 6" />
        </g>
        {[
          [110, 65],
          [82, 148],
          [294, 66],
          [238, 204],
          [64, 120],
          [252, 102],
        ].map(([cx, cy]) => (
          <circle
            key={cx}
            cx={cx}
            cy={cy}
            r="4"
            fill="var(--background)"
            stroke="currentColor"
            strokeWidth="2"
          />
        ))}
      </svg>
      <span>
        <Icon size={19} />
      </span>
    </div>
  );
}
export function Closing() {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <Circuit />
      <Circuit right />
      <div className="bound">
        <h2 id="closing-title">
          Ready to understand your <span>codebase?</span>
        </h2>
        <p>
          Explore your architecture, trace dependencies and discover the impact of your next
          change.
        </p>
        <div className="end-actions">
          <Link className="button" data-variant="primary" href={globalPages.import.href}>
            Analyze Repository <ArrowRight size={17} />
          </Link>
          <Link className="button" data-variant="outline" href={globalPages.dashboard.href}>
            <PanelsTopLeft size={17} /> Open Workspace
          </Link>
        </div>
      </div>
    </section>
  );
}

function Outside({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={14} aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
export function MarketingFooter() {
  return (
    <footer className="marketing-footer">
      <div className="bound">
        <div className="end-grid">
          <div className="end-brand">
            <Logo />
            <p>
              Explore software architecture, understand dependencies and make informed code
              changes.
            </p>
            <div className="end-author">
              Designed &amp; developed by{" "}
              <a href={social.github} target="_blank" rel="noopener noreferrer">
                {social.developer}
                <ArrowUpRight size={13} />
              </a>
            </div>
            <div className="end-social">
              <a
                href={social.github}
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub profile"
                aria-label="Developer on GitHub (opens in a new tab)"
              >
                <GitFork size={18} />
              </a>
              <a
                href={social.repository}
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub repository"
                aria-label="Project on GitHub (opens in a new tab)"
              >
                <BookMarked size={18} />
              </a>
            </div>
          </div>
          <nav aria-label="Product">
            <h2>Product</h2>
            {product.map(
              ([id, label]) =>
                findView(id) && (
                  <a key={id} href={globalPages.repositories.href + "#tool-" + id}>
                    {label}
                  </a>
                ),
            )}
            <Link href={globalPages.import.href}>Import Repository</Link>
          </nav>
          <nav aria-label="Resources">
            <h2>Resources</h2>
            <a href="#how">How It Works</a>
            <a href="#features">Features</a>
            <a href="#preview">Product Preview</a>
            <a href="#faq">FAQ</a>
            <a href={globalPages.dashboard.href + "#shortcuts"}>Keyboard Shortcuts</a>
            <Outside href={social.repository}>GitHub Repository</Outside>
            <Outside href={social.issues}>Report an Issue</Outside>
          </nav>
          <nav aria-label="Connect">
            <h2>Connect</h2>
            {connections.map(([label, href]) =>
              href ? (
                <Outside key={label} href={href}>
                  {label}
                </Outside>
              ) : null,
            )}
            <svg className="end-branch" viewBox="0 0 220 110" fill="none" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="1.6">
                <path d="M0 54H220M34 54C74 54 48 14 88 14H220M86 54C126 54 100 94 140 94H220M132 14C172 14 146 54 186 54" />
                {[
                  [34, 54],
                  [88, 14],
                  [86, 54],
                  [140, 94],
                  [132, 14],
                  [186, 54],
                ].map(([cx, cy]) => (
                  <circle key={cx} cx={cx} cy={cy} r="5" fill="var(--background)" />
                ))}
              </g>
            </svg>
          </nav>
        </div>
        <div className="end-bottom">
          <span>© {new Date().getFullYear()} TechGitEasy</span>
          {process.env.NODE_ENV === "development" && (
            <Link href="/design-system" prefetch={false}>
              <Blocks size={14} /> Design system
            </Link>
          )}
          <ThemeToggle />
          <a href="#top">
            Back to top <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
