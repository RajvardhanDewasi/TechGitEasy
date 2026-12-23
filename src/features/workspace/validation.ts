import { appConfig } from "@/config/app";
export function githubError(url: string, ref: string) {
  const match =
    /^https:\/\/github\.com\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/([a-z0-9_.-]{1,104})\/?$/i.exec(
      url,
    );
  const repo = match?.[2]?.replace(/\.git$/i, "");
  if (
    /[\s\\]/.test(url) ||
    !repo ||
    repo.length > 100 ||
    repo === "." ||
    repo.includes("..") ||
    match?.[1]?.includes("--")
  )
    return "Use https://github.com/owner/repository without credentials, extra paths or parameters.";
  if (
    /[\s\\]/.test(ref) ||
    ref.length > 128 ||
    ref
      .split("/")
      .some(
        (p) =>
          !/^\w[\w.-]*$/.test(p) || p.includes("..") || p.endsWith(".") || p.endsWith(".lock"),
      )
  )
    return "Use a branch such as main or feature/demo, up to 128 characters.";
  return "";
}
export function zipError(file: Pick<File, "name" | "size">) {
  if (!/\.zip$/i.test(file.name)) return "Choose a .zip archive.";
  if (!file.size || file.size > appConfig.limits.compressedBytes)
    return "Choose a nonempty ZIP of at most 25 MB.";
  return "";
}
