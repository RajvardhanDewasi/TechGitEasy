import { markdown, type Report } from "@/analysis/quality-report";
self.onmessage = ({ data }: { data: { report: Report; format: string } }) =>
  self.postMessage(
    data.format === "JSON" ? JSON.stringify(data.report, null, 2) : markdown(data.report),
  );
