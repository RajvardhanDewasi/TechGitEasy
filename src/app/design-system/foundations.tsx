"use client";
import { useState } from "react";
import { Download, Grid2x2, RotateCcw, Check } from "lucide-react";
import { motion } from "motion/react";
import { appConfig } from "@/config/app";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/interactive";

export function Brand() {
  const [grid, setGrid] = useState(true);
  return (
    <>
      <p className="type-support">
        A branching T connects the wordmark, app icon and standalone mark.
      </p>
      <div className="brand-board">
        <div className="lockup" data-grid={grid}>
          <span className="tile-name">Primary lockup</span>
          <Tooltip
            text="Toggle construction grid"
            trigger={
              <Button
                className="grid-toggle"
                iconOnly
                variant="ghost"
                aria-pressed={grid}
                aria-label="Toggle construction grid"
                onClick={() => setGrid(!grid)}
              >
                <Grid2x2 size={16} />
              </Button>
            }
          />
          <Logo />
          <a href="/brand/horizontal.svg" download>
            SVG <Download size={14} />
          </a>
        </div>
        {(["mark", "monochrome"] as const).map((variant) => (
          <div key={variant} className={"tile-" + variant}>
            <span className="tile-name">
              {variant === "mark" ? "Brand mark" : "Monochrome"}
            </span>
            <Logo variant={variant} />
            <a href={`/brand/${variant}.svg`} download aria-label={"Download " + variant}>
              <Download size={15} />
            </a>
          </div>
        ))}
      </div>
      <div className="brand-notes">
        <div>
          <h3 className="eyebrow">Tagline</h3>
          <p>
            {appConfig.tagline[0]}
            <br />
            {appConfig.tagline[1]}
          </p>
        </div>
        <div className="logo-scale">
          <h3 className="eyebrow">Compact</h3>
          <a href="/brand/compact.svg" download aria-label="Download compact logo">
            <Logo variant="compact" />
          </a>
          <Logo variant="mark" />
          <Logo variant="mark" />
        </div>
        <div>
          <h3 className="eyebrow">Wordmark</h3>
          <a href="/brand/wordmark.svg" download aria-label="Download wordmark">
            <Logo variant="wordmark" />
          </a>
        </div>
      </div>
      <p className="brand-description">{appConfig.brandDescription}</p>
    </>
  );
}

const palette = [
  "background",
  "surface",
  "elevated",
  "muted",
  "border",
  "subtle",
  "foreground",
  "muted-foreground",
  "quiet",
  "primary",
  "primary-hover",
  "teal",
  "success",
  "warning",
  "destructive",
  "info",
  "input",
  "ring",
];
const swatchNames = [
  "Canvas",
  "Surface",
  "Elevated",
  "Hover",
  "Border",
  "Subtle",
  "Text",
  "Secondary",
  "Muted",
  "Emerald",
  "Accent hover",
  "Teal",
  "Success",
  "Warning",
  "Error",
  "Information",
  "Input",
  "Focus",
];
export function Colors() {
  const [copied, setCopied] = useState("");
  return (
    <>
      <p className="type-support">
        Select a swatch to copy its CSS variable. Switch themes to compare values.
      </p>
      <div className="swatches">
        {palette.map((token, i) => (
          <button
            type="button"
            key={token}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`var(--${token})`);
                setCopied(token);
              } catch {
                setCopied("error");
              }
            }}
          >
            <span className="paint" style={{ backgroundColor: `var(--${token})` }} />
            <span>
              {swatchNames[i]} {copied === token && <Check className="inline" size={14} />}
            </span>
            <code>--{token}</code>
          </button>
        ))}
      </div>
      <span role="status" className={copied === "error" ? "" : "sr-only"}>
        {copied === "error" ? "Clipboard unavailable" : copied && "Copied " + copied}
      </span>
    </>
  );
}
export function Typography() {
  return (
    <>
      <p className="type-support">
        Geist Sans for the interface. Geist Mono for source, commands and metadata.
      </p>
      <div className="type-list">
        {Object.entries({
          display: "Code clarity",
          hero: "Trace dependencies",
          page: "Repository overview",
          section: "Change impact",
          card: "Direct callers",
          body: "Review each call site before editing the function.",
          support: "Evidence comes from the selected version.",
          nav: "Architecture",
          label: "Repository name",
          caption: "Sample repository",
          key: "Ctrl K",
          code: "positionValue(12, 45)",
          meta: "summary.ts · L1",
        }).map(([role, text]) => (
          <div key={role}>
            <span className="type-meta">{role}</span>
            <span className={"type-" + role}>{text}</span>
          </div>
        ))}
      </div>
    </>
  );
}
export function Motion() {
  const [take, replay] = useState(0);
  const [reduced, setReduced] = useState(false);
  return (
    <div className="sample-row">
      <Button
        variant="outline"
        onClick={() => {
          setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
          replay(take + 1);
        }}
      >
        <RotateCcw size={15} /> Replay motion
      </Button>
      <motion.span
        className="motion-sample"
        key={take}
        initial={!take || reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.7, 0.25, 1] }}
      >
        <Logo variant="mark" /> {reduced ? "Reduced motion" : "Fade and rise · 400 ms"}
      </motion.span>
      <span className="type-meta">Press 120 ms · Dialog 180 ms · Panel 240 ms</span>
    </div>
  );
}
