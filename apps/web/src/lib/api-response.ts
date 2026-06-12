import { NextResponse } from "next/server";
import type { ApiError, ApiResponse } from "@nas/shared";

function serialize(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, serialize(entry)]));
  }
  return value;
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiResponse<unknown>>(
    {
      success: true,
      data: serialize(data)
    },
    init
  );
}

export function fail(error: ApiError, status = 400) {
  return NextResponse.json<ApiResponse<never>>(
    {
      success: false,
      error
    },
    { status }
  );
}

export function unexpected(error: unknown) {
  console.error(error);
  return fail({ code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." }, 500);
}
