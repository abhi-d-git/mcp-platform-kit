import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export type PlatformToolResult = CallToolResult;

export function textResult(text: string): PlatformToolResult {
  return {
    content: [
      {
        type: "text",
        text,
      },
    ],
  };
}

export function jsonResult(data: unknown): PlatformToolResult {
  return textResult(JSON.stringify(data, null, 2));
}

export function errorResult(message: string): PlatformToolResult {
  return {
    content: [
      {
        type: "text",
        text: message,
      },
    ],
    isError: true,
  };
}
