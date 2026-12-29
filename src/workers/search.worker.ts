import { searchText, type Search, type SearchReply } from "@/analysis/source-search";
function send(reply: SearchReply) {
  self.postMessage(reply);
}
self.onmessage = ({ data }: MessageEvent<Search>) => {
  try {
    send({ type: "RESULT", matches: searchText(data) });
  } catch {
    send({ type: "INVALID" });
  }
};

send({ type: "READY" });
