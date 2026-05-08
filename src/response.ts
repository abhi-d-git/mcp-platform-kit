import { StandardErrorCode, StandardToolResponse } from "./types.js";

export function ok<T>(data: T, message?: string, meta?: StandardToolResponse["meta"]): StandardToolResponse<T> {
  return { success: true, data, message, meta };
}

export function fail(code: StandardErrorCode | string, message: string, details?: unknown, meta?: StandardToolResponse["meta"]): StandardToolResponse {
  return { success: false, error: { code, message, details }, meta };
}

export function toMcpText<T>(payload: StandardToolResponse<T>) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(payload, null, 2),
      },
    ],
    ...(payload.success ? {} : { isError: true as const }),
  };
}

export function toMcpOk<T>(data: T, message?: string, meta?: StandardToolResponse["meta"]) {
  return toMcpText(ok(data, message, meta));
}

export function toMcpError(code: StandardErrorCode | string, message: string, details?: unknown, meta?: StandardToolResponse["meta"]) {
  return toMcpText(fail(code, message, details, meta));
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
