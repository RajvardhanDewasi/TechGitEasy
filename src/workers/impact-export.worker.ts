import { documentData, markdown, type Data } from "@/analysis/impact/report";
self.onmessage = ({ data }: MessageEvent<Data & { format: string }>) => {
  const report = documentData(data);
  self.postMessage(data.format === "JSON" ? JSON.stringify(report, null, 2) : markdown(report));
};
