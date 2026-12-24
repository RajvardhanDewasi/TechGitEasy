import { appConfig } from "@/config/app";
import { parseAddress } from "@/ingestion/github";
export function githubError(url: string, ref: string) {
  try {
    parseAddress(url, ref);
    return "";
  } catch (e) {
    return e instanceof Error ? e.message : "Invalid GitHub URL";
  }
}

export function zipError(file: Pick<File, "name" | "size">) {
  if (!/\.zip$/i.test(file.name)) return "Choose a .zip archive.";
  if (!file.size || file.size > appConfig.limits.compressedBytes)
    return "Choose a nonempty ZIP of at most 25 MB.";
  return "";
}
