import { afterEach, expect, it, vi } from "vitest";
import { executionBudget } from "@/features/workspace/execution-budget";
afterEach(() => {
  vi.useRealTimers();
});
it.each([20000, 30000, 90000])("starts the %i ms budget once, only after loading", (ms) => {
  vi.useFakeTimers();
  const expire = vi.fn();
  const job = executionBudget(ms, expire);
  vi.advanceTimersByTime(180000);
  expect(expire).not.toHaveBeenCalled();
  job.start();
  vi.advanceTimersByTime(ms - 1);
  job.start();
  expect(expire).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(expire).toHaveBeenCalledTimes(1);
});
it("ignores late startup after cancellation and disarms completed work", () => {
  vi.useFakeTimers();
  const expire = vi.fn();
  const cancelled = executionBudget(100, expire);
  cancelled.stop();
  cancelled.start();
  const finished = executionBudget(100, expire);
  finished.start();
  finished.stop();
  vi.runAllTimers();
  expect(expire).not.toHaveBeenCalled();
});
