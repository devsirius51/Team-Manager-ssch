import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function jsonData<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function jsonError(error: unknown, path = "") {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        error: error.message,
        path,
        timestamp: new Date().toISOString(),
      },
      { status: error.status },
    );
  }

  console.error(`[api${path}]`, error);
  return NextResponse.json(
    {
      error: "Internal server error",
      path,
      timestamp: new Date().toISOString(),
    },
    { status: 500 },
  );
}
