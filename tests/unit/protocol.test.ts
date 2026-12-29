import { expect, it, vi } from "vitest";
import { demoFiles } from "../fixtures/legacy/demo";
import { handleRequest, isReply, isRequest } from "../fixtures/legacy/protocol";
const request = { type: "ANALYZE", jobId: 2, files: demoFiles };
it("validates the command and prevents malformed sources reaching the parser", () => {
  const parse = vi.fn();
  expect(isRequest(request)).toBe(true);
  for (const data of [
    null,
    {},
    { ...request, files: [null, null] },
    { ...request, files: [] },
    { ...request, type: "EXECUTE" },
  ]) {
    const reply = handleRequest(data, parse);
    expect(isReply(reply)).toBe(true);
    expect(reply).toMatchObject({ type: "ERROR", code: "BAD_REQUEST" });
  }
  expect(parse).not.toHaveBeenCalled();
});
it("preserves job identity and omits source from parse errors", () => {
  const reply = handleRequest(request, () => {
    throw new Error("sensitive source");
  });
  expect(reply).toEqual({ jobId: 2, type: "ERROR", code: "PARSE_FAILED" });
  expect(isReply(reply)).toBe(true);
  expect(isReply({ jobId: 2, type: "RESULT", result: {} })).toBe(false);
});
