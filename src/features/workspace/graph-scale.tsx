import { useStore } from "@xyflow/react";

// Change detail only at zoom thresholds, without rerendering every node while panning.
export function GraphScale() {
  const level = useStore((state) =>
    state.transform[2] < 0.5 ? "small" : state.transform[2] < 0.84 ? "medium" : "full",
  );
  return <span hidden data-graph-scale={level} />;
}
