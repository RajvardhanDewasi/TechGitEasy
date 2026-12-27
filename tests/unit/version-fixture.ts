import { archive } from "../archive";
import { unzip } from "@/ingestion/zip";
import { scan } from "@/ingestion/scan";
import { analyze } from "@/ingestion/analyze";
import { build } from "@/analysis/revisions";
export async function fixtureProject(files: Record<string, string>) {
  const noop = () => {};
  return analyze(
    await scan(
      await unzip(
        new Blob([new Uint8Array(await archive(files))]),
        new AbortController().signal,
        noop,
      ),
      noop,
    ),
    { source: "ZIP", name: "fixture" },
    performance.now(),
    noop,
  );
}
export async function fixtureVersion(files: Record<string, string>) {
  return build(await fixtureProject(files));
}
