// @vitest-environment jsdom
import { afterEach, it, vi, expect } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { WorkspaceState } from "@/features/workspace/states";
afterEach(cleanup);
it("announces pending navigation and provides a working retry after failure", () => {
  const retry = vi.fn();
  const { rerender } = render(<WorkspaceState status="loading" />);
  expect(screen.getByRole("status").textContent).toContain("Loading workspace");
  rerender(<WorkspaceState status="error" retry={retry} />);
  expect(screen.getByRole("alert").textContent).toContain("Workspace could not load");
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledOnce();
});
it("routes missing context to selection and unknown views to the dashboard", () => {
  const { rerender } = render(<WorkspaceState status="none" />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/workspace/repositories");
  rerender(<WorkspaceState status="missing" />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/workspace");
});
