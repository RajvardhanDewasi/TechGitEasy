import { github } from "@/ingestion/github";
import { Problem, scan } from "@/ingestion/scan";
import { analyze, type Origin } from "@/ingestion/analyze";
import type { Start, Reply, Hit } from "@/ingestion/messages";
const controller = new AbortController();
const send = (r: Reply) => self.postMessage(r);
self.onmessage = async ({ data }: MessageEvent<Start>) => {
  const { id } = data;
  if (data.type === "cancel") {
    controller.abort();
    return;
  }
  if (data.type === "search") {
    const hits: Hit[] = [],
      q = data.query.toLowerCase();
    outer: for (const f of data.files) {
      const lines = f.code.split(/\r\n?|\n/);
      for (const [n, text] of lines.entries())
        if (text.toLowerCase().includes(q)) {
          hits.push({ path: f.path, line: n + 1, text: text.slice(0, 150) });
          if (hits.length === 100) break outer;
        }
    }
    send({ id, type: "matches", hits });
    return;
  }
  let start = performance.now();
  let done = 0,
    total = 0,
    bytes = 0,
    skipped = 0;
  const stage = (stage: string) =>
    send({
      id,
      type: "progress",
      stage,
      done,
      total,
      bytes,
      skipped,
      elapsed: Math.round(performance.now() - start),
    });
  const report = (n: number, t: number, b: number) => {
    done = n;
    total = t;
    bytes = b;
    if (n === t || n % 10 === 0 || n === 1)
      stage(data.type === "zip" ? "Extracting files" : "Retrieving files");
  };
  try {
    stage("Validating repository");
    let origin: Origin, items;
    if (data.type === "zip") {
      origin = {
        source: "ZIP",
        name: data.file.name.replace(/\.zip$/i, "").slice(0, 150) || "Archive",
      };
      stage("Loading ZIP reader");
      const { unzip } = await import("@/ingestion/zip");
      controller.signal.throwIfAborted();
      start = performance.now();
      send({ id, type: "extraction-started" });
      stage("Extracting files");
      items = await unzip(data.file, controller.signal, report);
    } else {
      const { owner, repo: name, url, commit, ref: branch } = data.info;
      origin = { source: "GitHub", owner, name, url, commit, branch };
      stage("Retrieving repository tree");
      items = await github(data.info, controller.signal, report);
    }
    total = items.length;
    done = 0;
    stage("Filtering unsupported files");
    const result = await scan(items, (n, s) => {
      done = n;
      skipped = s;
      if (n === total || n % 20 === 0) stage("Scanning repository");
    });
    send({ id, type: "ready", project: analyze(result, origin, start, stage) });
  } catch (e) {
    send({
      id,
      type: "error",
      message:
        e instanceof Problem
          ? e.message
          : "Import failed. Check connectivity and repository access or try a fresh ZIP.",
    });
  }
};
