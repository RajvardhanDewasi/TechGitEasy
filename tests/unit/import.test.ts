import { it, expect } from "vitest";
import { githubError, zipError } from "@/features/workspace/validation";
it("validates a canonical GitHub address without URL normalization", () => {
  expect(githubError("https://github.com/team/app.git/", "topic/a")).toBe("");
  for (const bad of [
    "http://github.com/a/b",
    "https://github.com:443/a/b",
    "https://github.com/u/a/../b",
    "https://github.com/a/b?x",
    "https://github.com/a/%2Fb",
    "https://user@github.com/o/r",
  ])
    expect(githubError(bad, "main")).toBeTruthy();
  expect(githubError("https://github.com/team/app", "../main")).toBeTruthy();
});
it("checks decimal ZIP bounds using metadata alone", () => {
  expect(zipError({ name: "app.ZIP", size: 25000000 })).toBe("");
  for (const size of [0, 25000001]) expect(zipError({ name: "app.zip", size })).toBeTruthy();
  expect(zipError({ name: "app.ts", size: 12 })).toBeTruthy();
});
