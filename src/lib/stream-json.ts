export type ReadJsonResult =
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly status: 400 | 413; readonly code: string; readonly message: string };

function mergeChunks(chunks: readonly Uint8Array[], totalBytes: number): Uint8Array {
  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

export interface BodySource {
  readonly body: {
    getReader(): {
      read(): Promise<{ done: boolean; value?: unknown }>;
      cancel(): Promise<unknown>;
    };
  } | null;
}

async function readRequestBytes(request: BodySource, maxBytes: number): Promise<Uint8Array | null | 'empty'> {
  if (request.body === null) return 'empty';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (let step = await reader.read(); !step.done; step = await reader.read()) {
    const value: unknown = step.value;
    if (ArrayBuffer.isView(value)) {
      const view = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      total += view.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(view);
    }
  }
  return mergeChunks(chunks, total);
}

export async function readJsonBodyLimited(request: BodySource, maxBytes: number): Promise<ReadJsonResult> {
  const raw = await readRequestBytes(request, maxBytes);
  if (raw === 'empty') {
    return { ok: false, status: 400, code: 'EMPTY_BODY', message: 'Request body is required' };
  }
  if (raw === null) {
    return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE', message: `Body exceeds ${String(maxBytes)} bytes` };
  }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Malformed JSON body' };
  }
}
