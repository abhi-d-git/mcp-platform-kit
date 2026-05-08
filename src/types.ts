export type McpServerMode = "standalone" | "gateway-registered";

export interface McpBaseConfig {
  name: string;
  version: string;
  port: number;
  description: string;
  selfUrl: string;
  gatewayUrl?: string;

  mode?: McpServerMode;
  registerWithGateway?: boolean;

  getUpstreamStatus?: () => Record<string, "ok" | "degraded" | "error">;
}

export type StandardErrorCode =
  | "VALIDATION_ERROR"
  | "UPSTREAM_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface StandardToolResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: StandardErrorCode | string;
    message: string;
    details?: unknown;
  };
  meta?: {
    source?: string;
    tool?: string;
    requestId?: string;
    [key: string]: unknown;
  };
}
