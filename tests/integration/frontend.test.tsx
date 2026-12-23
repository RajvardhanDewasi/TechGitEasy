// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { it, expect, afterEach } from "vitest";
import { ImportPage } from "@/features/workspace/importer";
import { Evidence } from "@/features/workspace/tools";
import { A } from "@/analysis/sample/repository";
afterEach(cleanup);
it("shows local validation and clears the rejected input", () => {
  render(<ImportPage />);
  const url = screen.getByLabelText("Repository URL");
  fireEvent.change(url, { target: { value: "https://github.com/a/b/issues" } });
  expect(screen.getByRole("status").textContent).toContain("without credentials");
  fireEvent.click(screen.getByText("Clear"));
  expect(screen.getByRole("status").textContent).toBe("");
});
it("keeps inference labels and links to the one-based caller evidence", () => {
  render(<Evidence s={A} edges={A.links.filter((e) => e.type === "REQUESTS")} />);
  expect(screen.getByText(/Inferred/).textContent).toContain("API base");
  expect(screen.getByRole("link").getAttribute("href")).toContain("v=A&id=ui&line=4");
});
