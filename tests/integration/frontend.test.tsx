// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { it, expect, afterEach } from "vitest";
import { ImportPage } from "@/features/workspace/importer";
afterEach(cleanup);
it("shows local validation and clears the rejected input", () => {
  render(<ImportPage />);
  const url = screen.getByLabelText("Repository URL");
  fireEvent.change(url, { target: { value: "https://github.com/a/b/issues" } });
  expect(screen.getByRole("status").textContent).toContain("without credentials");
  fireEvent.click(screen.getByText("Clear"));
  expect(screen.getByRole("status").textContent).toBe("");
});
