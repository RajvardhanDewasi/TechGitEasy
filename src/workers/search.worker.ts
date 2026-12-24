import { searchText, type Search } from "@/analysis/source-search";
self.onmessage = ({ data }: MessageEvent<Search>) => {
  try {
    self.postMessage(searchText(data));
  } catch {
    self.postMessage(null);
  }
};
