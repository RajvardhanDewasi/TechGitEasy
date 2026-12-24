import { createQuery, type Request, type Response } from "@/analysis/graph/service";
let query: ReturnType<typeof createQuery> | undefined;
self.onmessage = ({ data }: MessageEvent<Request>) => {
  if (data?.type === "init") {
    query = createQuery(data.data);
    return;
  }
  if (query && data?.type === "query" && Number.isInteger(data.q?.node))
    self.postMessage({ id: data.id, answer: query(data.q) } satisfies Response);
};
