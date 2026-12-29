// Downloads have no computation deadline. Arm once on the worker's start
// signal, then disarm on completion, cancellation, failure or unmount.
export function executionBudget(milliseconds: number, expire: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  return {
    start() {
      if (stopped || timer !== undefined) return;
      timer = setTimeout(() => {
        stopped = true;
        expire();
      }, milliseconds);
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
