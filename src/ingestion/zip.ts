import { BlobReader, ZipReader, type Entry } from "@zip.js/zip.js/index-native.js";
import { limits, fail, checkPaths, category, ignored, type Candidate, Problem } from "./scan";
export async function unzip(
  blob: Blob,
  signal: AbortSignal,
  report: (n: number, total: number, bytes: number) => void,
) {
  signal.throwIfAborted();
  if (!blob.size || blob.size > limits.compressedBytes) fail("Select a ZIP under 25 MB.");
  const reader = new ZipReader(new BlobReader(blob), {
    useWebWorkers: false,
    checkSignature: true,
    checkOverlappingEntry: true,
    checkLocalFilename: true,
    strictness: "strict",
  });
  try {
    const entries: Entry[] = [];
    let declared = 0;
    for await (const e of reader.getEntriesGenerator()) {
      signal.throwIfAborted();
      if (entries.length >= limits.archiveEntries) fail("Archive exceeds 5,000 entries.");
      if (e.encrypted || e.symlink || ((e.externalFileAttributes >>> 16) & 0xf000) === 0xa000)
        fail("Encrypted files and links are unsupported.");
      if (e.directory && e.uncompressedSize) fail("Unexpected directory data.");
      declared += e.uncompressedSize;
      if (declared > limits.expandedBytes) fail("ZIP expands beyond 50 MB.");
      entries.push(e);
    }
    const paths = checkPaths(
      entries.map((e) => ({ path: e.filename, directory: e.directory })),
    );
    const root = paths[0]?.split("/")[0];
    const strip =
      root &&
      paths.some((p) => p.includes("/")) &&
      !ignored.test(root) &&
      !/credential|secret|^\.env/i.test(root) &&
      !/^(src|lib|app|tests?|docs|packages|public|server|client)$/i.test(root) &&
      paths.every((p) => p === root || p.startsWith(root + "/"));
    let bytes = 0,
      count = 0;
    const files: Candidate[] = [];
    for (const [i, e] of entries.entries()) {
      signal.throwIfAborted();
      if (e.directory) continue;
      const path = strip ? paths[i]!.slice(root.length + 1) : paths[i]!;
      const keep = !!category(path).language;
      if (keep && ++count > limits.sourceFiles) fail("More than 500 supported files.");
      if (keep && e.uncompressedSize > limits.sourceFileBytes)
        fail("Individual file exceeds 500 KB.");
      const data = keep ? new Uint8Array(e.uncompressedSize) : undefined;
      let size = 0;
      await e.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            signal.throwIfAborted();
            bytes += chunk.length;
            if (bytes > limits.expandedBytes || size + chunk.length > e.uncompressedSize)
              fail("Unexpected ZIP expansion or 50 MB limit exceeded.");
            data?.set(chunk, size);
            size += chunk.length;
          },
        }),
        { signal },
      );
      if (size !== e.uncompressedSize) fail("Incomplete ZIP entry.");
      files.push({ path, data });
      report(i + 1, entries.length, bytes);
    }
    if (!files.length) fail("Empty ZIP archive.");
    return files;
  } catch (e) {
    signal.throwIfAborted();
    if (e instanceof Problem) throw e;
    return fail("Invalid, unsafe or corrupted ZIP. Export a fresh unencrypted archive.");
  } finally {
    await reader.close();
  }
}
