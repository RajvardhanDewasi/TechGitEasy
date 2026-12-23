// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Home from "@/app/sandbox/page";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("renders the sample without starting a worker and recovers from launch failure", () => {
  const launch = vi.fn();
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        launch();
        throw new Error("Blocked");
      }
    },
  );
  render(<Home />);
  expect(screen.getByText("TechGitEasy")).toBeDefined();
  expect(screen.getByText("Ready to analyze")).toBeDefined();
  expect(launch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Run analysis" }));
  expect(screen.getByRole("alert").textContent).toContain("Analysis failed");
  expect(screen.getByRole("button", { name: "Run again" })).toBeDefined();
});
it("terminates cancelled work and ignores its late reply", () => {
  const worker = { terminate: vi.fn(), postMessage: vi.fn(), onmessage: vi.fn() };
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        return worker;
      }
    },
  );
  render(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "Run analysis" }));
  expect(worker.postMessage.mock.calls[0]?.[0].files).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(worker.terminate).toHaveBeenCalledOnce();
  worker.onmessage({ data: null });
  expect(screen.getByRole("status").textContent).toBe("Cancelled");
});
