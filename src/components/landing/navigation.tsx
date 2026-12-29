"use client";
import { useAccount, Avatar } from "@/features/account";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowUpRight, Menu } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/interactive";
const sections = [
  ["features", "Features"],
  ["how", "How it works"],
  ["architecture", "Architecture"],
  ["faq", "FAQ"],
] as const;
export function MarketingNavbar() {
  const { account, user } = useAccount();
  const accountLink = account.state !== "unavailable" && account.state !== "loading" && (
    <Link
      href={user ? "/workspace/settings" : "/login"}
      aria-label={user ? "Account settings" : "Sign in with GitHub"}
    >
      {user ? <Avatar size={26} /> : "Sign in"}
    </Link>
  );
  const [drawer, setDrawer] = useState(false);
  const [active, mark] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        entry.target.toggleAttribute("data-paused", !entry.isIntersecting);
    });
    document
      .querySelectorAll(".landing-hero,.landing-section")
      .forEach((section) => observer.observe(section));
    const visibility = () =>
      document.querySelector(".landing")?.toggleAttribute("data-paused", document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const track = () => {
      const at = sections.find(([id]) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect && rect.top < 160 && rect.bottom > 160;
      });
      mark(at?.[0] ?? "");
      document.querySelector(".marketing-bar")?.toggleAttribute("data-scrolled", scrollY > 10);
    };
    track();
    window.addEventListener("scroll", track, { passive: true });
    return () => {
      window.removeEventListener("scroll", track);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const links = (
    <nav aria-label="Page sections">
      {sections.map(([id, label]) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={active === id ? "location" : undefined}
          onClick={() => setDrawer(false)}
        >
          {label}
        </a>
      ))}
    </nav>
  );
  return (
    <header className="marketing-bar">
      <div className="bound">
        <Link href="#top">
          <Logo />
        </Link>
        {links}
        <div className="nav-actions">
          <div className="nav-theme">
            {accountLink}
            <ThemeToggle />
          </div>
          <Link href="/workspace" className="nav-demo">
            Open Workspace <ArrowUpRight size={15} />
          </Link>
          <Sheet
            trigger={
              <Button
                variant="ghost"
                iconOnly
                aria-label="Open navigation"
                className="nav-menu"
              >
                <Menu size={20} />
              </Button>
            }
            open={drawer}
            onOpenChange={setDrawer}
            title="TechGitEasy"
            description="On this page"
          >
            <div className="mobile-sections">
              {links}
              {accountLink}
              <a href="#preview" onClick={() => setDrawer(false)}>
                Product preview
              </a>
              <ThemeToggle />
            </div>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
