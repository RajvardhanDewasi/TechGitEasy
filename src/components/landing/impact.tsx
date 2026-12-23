import { useState } from "react";
import { RotateCcw, GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { components } from "./sample";
import { ImpactEvidence, ImpactPath } from "./evidence";

export default function ImpactSimulator() {
  const [changed, change] = useState(false);
  const lines = components.value.code.split("\n");
  return (
    <div className="impact-example">
      <div>
        <p>
          What might a rounding change affect? Follow the incoming calls from{" "}
          <code>calculatePortfolioValue()</code>.
        </p>
        <div className="diff">
          <div className="mono-label">
            portfolio.ts · {changed ? "Proposed edit" : "Original"}
          </div>
          <pre tabIndex={0} aria-label="Rounding example">
            <code>
              {lines.slice(1, 3).join("\n") + "\n"}
              <span className={changed ? "old-line" : ""}>
                {changed ? "− " : ""}
                {lines[3]}
              </span>
              {changed && (
                <span className="new-line">{"+   return roundCents(p.units * p.price);"}</span>
              )}
              {"}"}
              {changed && (
                <span className="new-line">{`\n+ export function roundCents(n: number) {\n+   return Math.round(n * 100) / 100;\n+ }`}</span>
              )}
            </code>
          </pre>
        </div>
        <div className="hero-links">
          <Button disabled={changed} onClick={() => change(true)}>
            <GitCompareArrows size={17} />
            Simulate Change
          </Button>
          <Button variant="ghost" disabled={!changed} onClick={() => change(false)}>
            <RotateCcw size={16} />
            Reset
          </Button>
        </div>
        {changed && (
          <div className="rounding-note">
            <div className="mono-label">Sample input · 1 unit × 1.234</div>
            <strong>1.234 → 1.23</strong>
            <p>
              Check the fractional price in <code>portfolio.test.ts</code>. It still expects the
              original value.
            </p>
          </div>
        )}
      </div>
      <div className="impact-result" aria-live="polite">
        {changed ? (
          <>
            <h3>Potential impact</h3>
            <p>
              Review these paths and run the linked tests. A dependency does not guarantee a
              failure.
            </p>
            <ImpactEvidence id="value" />
          </>
        ) : (
          <>
            <div className="mono-label">Review path · Sample</div>
            <h3>From a calculation to an API</h3>
            <p>
              Simulate the edit to see the callers, endpoint and suggested tests for this
              change.
            </p>
          </>
        )}
      </div>
      <ImpactPath changed={changed} />
    </div>
  );
}
