export interface ApiErrorBody {
  readonly ok: false;
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export function jsonErrorResponse(status: number, code: string, message: string): Response {
  const body: ApiErrorBody = {
    ok: false,
    error: { code, message },
  };
  return jsonResponse(body, status);
}
