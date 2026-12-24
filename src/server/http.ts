import "server-only";
export class Failure extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export function json(data: unknown, status = 200) {
  const text = JSON.stringify(data);
  if (Buffer.byteLength(text) > 65536) throw new Failure(500, "RESPONSE_LIMIT");
  return new Response(text, {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export function failure(status: number, code: string) {
  return json({ error: { code } }, status);
}
export async function readBody(req: Request) {
  if (Number(req.headers.get("content-length")) > 16384) throw new Failure(413, "TOO_LARGE");
  const stream = req.body?.getReader();
  if (!stream) return "";
  const data = new Uint8Array(16384);
  let size = 0;
  for (;;) {
    const { value, done } = await stream.read();
    if (done) break;
    if (size + value.length > data.length) {
      void stream.cancel().catch(() => {});
      throw new Failure(413, "TOO_LARGE");
    }
    data.set(value, size);
    size += value.length;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data.subarray(0, size));
  } catch {
    throw new Failure(400, "INVALID_ENCODING");
  }
}
