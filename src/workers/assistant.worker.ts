import { retrieve, type Search } from "@/analysis/assistant/search";
self.onmessage = ({ data }: MessageEvent<Search>) => self.postMessage(retrieve(data));
