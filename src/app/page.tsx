import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CirclePlay, Globe } from "lucide-react";
import { MarketingNavbar } from "@/components/landing/navigation";
import { HeroDependencyGraph } from "@/components/landing/dependency-map";
import { FAQ, HowItWorks, Privacy, Technologies } from "@/components/landing/page-sections";
import { Experiences } from "@/components/landing/experiences";
import { Closing, MarketingFooter } from "@/components/landing/footer";
import "./landing.css";

const title = "TechGitEasy — Understand Your Codebase";
const description =
  "Explore software architecture, trace dependencies and understand the impact of code changes with TechGitEasy.";
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", siteName: "TechGitEasy" },
};
export default function Home() {
  return (
    <div id="top" tabIndex={-1} className="landing">
      <a className="landing-skip" href="#content">
        Skip to content
      </a>
      <MarketingNavbar />
      <main id="content">
        <section className="landing-hero bound">
          <div className="hero-copy">
            <div className="section-label">Codebase intelligence</div>
            <h1>
              Understand <br />
              your codebase. <br />
              <span>
                Before you <br />
                change it.
              </span>
            </h1>
            <p>
              Visualize software architecture, trace dependencies and discover the impact of
              every code change.
            </p>
            <div className="hero-links">
              <Link href="/workspace/import" className="button" data-variant="primary">
                Analyze Repository <ArrowRight size={18} />
              </Link>
              <a href="#architecture" className="button" data-variant="outline">
                <CirclePlay size={18} />
                Explore Architecture
              </a>
            </div>

            <small>
              <Globe size={14} /> Browser-based analysis. No account required.
            </small>
          </div>
          <div id="architecture" className="graph-stage scroll-mt-24" tabIndex={-1}>
            <HeroDependencyGraph />
          </div>
        </section>
        <Technologies />
        <Experiences />
        <HowItWorks />
        <Privacy />
        <FAQ />
        <Closing />
      </main>
      <MarketingFooter />
    </div>
  );
}
