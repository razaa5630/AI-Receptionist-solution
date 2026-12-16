import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/security/auth";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { success: false, error: message, ...(details ? { details } : {}) },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof AuthError) {
    return fail(err.message, err.status);
  }
  if (err instanceof ZodError) {
    return fail("Validation error", 422, err.flatten());
  }
  if (err instanceof Error) {
    console.error("API Error:", err);
    return fail(err.message, 500);
  }
  return fail("Internal server error", 500);
}
