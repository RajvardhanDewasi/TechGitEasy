// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/developer";
import { Fields } from "@/app/design-system/examples";
import { GraphNode } from "@/components/graph";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("preserves the accessible name and custom mark in the logo family", () => {
  for (const variant of ["horizontal", "wordmark", "compact", "monochrome", "mark"] as const) {
    const { container, unmount } = render(<Logo variant={variant} />);
    expect(screen.getByText("TechGitEasy")).toBeDefined();
    expect(container.querySelectorAll("svg path")).toHaveLength(variant === "wordmark" ? 0 : 2);
    unmount();
  }
});
it("disables loading and disabled buttons without losing their names", () => {
  const click = vi.fn();
  for (const variant of ["primary", "outline", "ghost", "secondary", "destructive"] as const) {
    const { rerender, unmount } = render(
      <Button variant={variant} loading onClick={click}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.dataset.variant).toBe(variant);
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    rerender(
      <Button variant={variant} disabled onClick={click}>
        Save
      </Button>,
    );
    fireEvent.click(button);
    unmount();
  }
  expect(click).not.toHaveBeenCalled();
});
it("filters demo files and clears inline errors on input", () => {
  render(<Fields />);
  const label = screen.getByLabelText("Sample name");
  fireEvent.blur(label);
  expect(screen.getByRole("alert").id).toBe(label.getAttribute("aria-describedby"));
  fireEvent.change(label, { target: { value: "Demo" } });
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "publisher" } });
  expect(screen.getByRole("status").textContent).toBe("src/features/workspace/publisher.tsx");
  const toggle = screen.getByRole("switch");
  fireEvent.click(toggle);
  expect((toggle as HTMLInputElement).checked).toBe(true);
});
it("reports a blocked clipboard without claiming success", async () => {
  vi.stubGlobal("navigator", {
    clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
  });
  render(<CopyButton value="demo" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy" }));
  await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Copy failed"));
});
it("conveys graph uncertainty in visible text", () => {
  render(<GraphNode name="fetchOrder" kind="function" state="Inferred" />);
  expect(screen.getByText("function · Inferred")).toBeDefined();
});
