import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

export function isFetchBaseQueryError(
  error: unknown
): error is FetchBaseQueryError {
  return typeof error === "object" && error !== null && "status" in error;
}

export function isErrorWithMessage(
  error: unknown
): error is { message: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as Record<string, unknown>).message === "string"
  );
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isFetchBaseQueryError(error)) {
    if (
      typeof error.data === "object" &&
      error.data !== null &&
      "message" in error.data &&
      typeof (error.data as { message?: unknown }).message === "string"
    ) {
      return (error.data as { message: string }).message;
    }
  } else if (isErrorWithMessage(error)) {
    return error.message;
  }
  return fallback;
}