import { useState } from "react";
import { RotateCcw, GitCompareArrows } from "lucide-react";
import { Button } from "@/components/ui/button";
import { components } from "./snapshot";
import { ImpactEvidence, ImpactPath } from "./evidence";

export default function ImpactSimulator() {
  const [changed, change] = useState(false);

  return (
    <div className="impact-example">
      <div>
        <p>
          What might a rename affect? Follow incoming imports of <code>network()</code>.
        </p>
        <div className="diff">
          <div className="mono-label">
            network.ts · {changed ? "Proposed rename" : "Original"}
          </div>
          <pre tabIndex={0} aria-label="Proposed export rename">
            <code>
              <span className={changed ? "old-line" : ""}>
                {(changed ? "− " : "") + components.network.code.split("\n")[0]}
              </span>
              {changed && (
                <span className="new-line">{"+ export function dependencyNetwork(…)"}</span>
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
            <strong>Check named imports</strong>
            <p>
              Review trace.ts and graph.test.ts before renaming the export. The graph shows a
              curated subset.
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
            <ImpactEvidence id="network" />
          </>
        ) : (
          <>
            <div className="mono-label">Review path · TechGitEasy</div>
            <h3>From graph traversal to impact analysis</h3>
            <p>Try a hypothetical export rename to find dependent modules and related tests.</p>
          </>
        )}
      </div>
      <ImpactPath changed={changed} />
    </div>
  );
}
