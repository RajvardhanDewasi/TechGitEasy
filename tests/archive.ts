import { ZipWriter, Uint8ArrayWriter, TextReader } from "@zip.js/zip.js";
export async function archive(entries: Record<string, string>) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  for (const [path, text] of Object.entries(entries))
    await writer.add(path, new TextReader(text));
  return Buffer.from(await writer.close());
}
export const fixture = {
  "lab/package.json": JSON.stringify({
    dependencies: { react: "18", next: "14", express: "5" },
    devDependencies: { vitest: "3" },
  }),
  "lab/src/main.ts": "// inert\nexport const localNeedle = 42;\n",
  "lab/.env": "sensitive",
  "lab/node_modules/lib/index.js": "excluded",
};
