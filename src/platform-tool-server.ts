import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export type PlatformToolResult = CallToolResult;

export type PlatformToolHandler<TArgs = Record<string, unknown>> = (
  args: TArgs,
) => Promise<PlatformToolResult> | PlatformToolResult;

export type PlatformToolSchema = Record<string, unknown>;

export class PlatformToolServer {
  constructor(private readonly sdkServer: McpServer) {}

  tool<TArgs = Record<string, unknown>>(
    name: string,
    description: string,
    paramsSchema: PlatformToolSchema,
    handler: PlatformToolHandler<TArgs>,
  ): void {
    const sdkTool = this.sdkServer.tool as unknown as (
      name: string,
      description: string,
      paramsSchema: PlatformToolSchema,
      cb: (args: TArgs) => Promise<CallToolResult>,
    ) => unknown;

    sdkTool.call(
      this.sdkServer,
      name,
      description,
      paramsSchema,
      async (args: TArgs) => handler(args),
    );
  }
}
