export class ApiRequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function api<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const body = (await res.json().catch(() => ({}))) as {
    data?: T;
    error?: string;
  };

  if (!res.ok) {
    throw new ApiRequestError(res.status, body.error ?? res.statusText);
  }

  return body.data as T;
}
