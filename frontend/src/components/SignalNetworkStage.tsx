import { Suspense, lazy } from "react";
import type { SignalNodeSpec } from "./signalNodes";

const LazySignalNetworkCanvas = lazy(() =>
  import("./SignalNetworkCanvas").then((mod) => ({ default: mod.SignalNetworkCanvas }))
);

export function SignalNetworkStage({
  nodesSpec,
  selectedIndex,
  onSelectIndex,
}: {
  nodesSpec: SignalNodeSpec[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
}) {
  return (
    <Suspense
      fallback={
        <div
          className="kss-stage-canvas-box mono"
          style={{ color: "#FFC845", fontSize: "0.84rem", padding: "24px" }}
        >
          Loading 3D Signal Network Topology...
        </div>
      }
    >
      <LazySignalNetworkCanvas
        nodesSpec={nodesSpec}
        selectedIndex={selectedIndex}
        onSelectIndex={onSelectIndex}
      />
    </Suspense>
  );
}
