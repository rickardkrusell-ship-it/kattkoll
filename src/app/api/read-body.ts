// Enforce the limit even when Content-Length is missing or incorrect.
export async function readBody(
  request: Request,
  limit: number,
  message: string,
) {
  const oversized = () => Response.json({ error: message }, { status: 413 });
  if (Number(request.headers.get("content-length")) > limit) return oversized();
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0,
    text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return oversized();
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
