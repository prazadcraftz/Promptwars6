export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const view = new Uint8Array(digest);
  return Array.from(view, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createNonce(): string {
  return crypto.randomUUID().replaceAll('-', '').slice(0, 12);
}
