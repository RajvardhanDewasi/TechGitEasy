import { searchText, type Search, type SearchReply } from "@/analysis/source-search";

// Both functions serialized below must remain self-contained after bundling.
// Only project-owned functions become executable. Queries and repository text
// are structured-cloned into the worker after READY, never embedded in its URL.
function serve(search: typeof searchText) {
  function send(reply: SearchReply) {
    self.postMessage(reply);
  }
  self.onmessage = ({ data }: MessageEvent<Search>) => {
    try {
      send({ type: "RESULT", matches: search(data) });
    } catch {
      send({ type: "INVALID" });
    }
  };
  send({ type: "READY" });
}

export function createSearchWorker() {
  const script = new Blob(["(", serve.toString(), ")(", searchText.toString(), ");"], {
    type: "text/javascript",
  });
  const url = URL.createObjectURL(script);
  try {
    const worker = new Worker(url, { type: "module", name: "repository-search" });
    return {
      worker,
      dispose() {
        worker.onmessage = null;
        worker.onerror = null;
        worker.terminate();
        URL.revokeObjectURL(url);
      },
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}
