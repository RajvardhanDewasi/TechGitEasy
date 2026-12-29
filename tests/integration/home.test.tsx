// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { expect, it, afterEach, vi } from "vitest";
import { HeroDependencyGraph } from "@/components/landing/dependency-map";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("traces actual module imports offline without launching a worker", () => {
  const worker = vi.fn();
  vi.stubGlobal("Worker", worker);
  render(<HeroDependencyGraph />);
  expect(screen.getByText("TechGitEasy Architecture")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "List" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(10);
  fireEvent.click(screen.getByRole("button", { name: "quality.ts" }));
  expect(screen.getByRole("button", { name: "quality.ts" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(worker).not.toHaveBeenCalled();
});
