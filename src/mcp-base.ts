import express, { Application } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { McpBaseConfig } from "./types.js";
import axios from "axios";
import { PlatformToolServer } from "./platform-tool-server.js";

export abstract class McpServerBase {
  protected app: Application;

  private readonly sdkServer: McpServer;
  private readonly platformServer: PlatformToolServer;

  constructor(protected readonly config: McpBaseConfig) {
    this.sdkServer = new McpServer({
      name: config.name,
      version: config.version,
    });
    this.config = config;
    this.app = express();
    this.app.use(express.json({ limit: "2mb" }));
    this.platformServer = new PlatformToolServer(this.sdkServer);
    // this.setupTools(this.platformServer);
  }

  protected abstract setupTools(server: PlatformToolServer): void;

  protected async registerWithGateway(): Promise<void> {
    if (!this.config.gatewayUrl) return;
    const url = `${this.config.gatewayUrl.replace(/\/$/, "")}/register`;
    console.log(`  📡 Registering with gateway: ${url}`);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: this.config.name,
          description: this.config.description,
          url: this.config.selfUrl,
          version: this.config.version,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      const data = (await res.json()) as { server?: { toolCount?: number } };
      console.log(
        `  ✅ Registered with gateway — ${data.server?.toolCount ?? 0} tool(s) exposed`,
      );
    } catch (err) {
      console.warn(
        `  ⚠  Gateway registration failed (continuing without): ${err}`,
      );
    }
  }

  protected async unregisterFromGateway(): Promise<void> {
    if (!this.config.gatewayUrl) return;
    const url = `${this.config.gatewayUrl.replace(/\/$/, "")}/unregister/${this.config.name}`;
    try {
      await fetch(url, {
        method: "DELETE",
        signal: AbortSignal.timeout(5_000),
      });
      console.log("  ✅ Unregistered from gateway");
    } catch {
      // best effort
    }
  }

  private shouldRegisterWithGateway(): boolean {
    if (this.config.registerWithGateway === false) {
      return false;
    }

    if (this.config.mode === "standalone") {
      return false;
    }

    return Boolean(this.config.gatewayUrl);
  }

  private createMcpServer(): McpServer {
    const mcpServer = new McpServer({
      name: this.config.name,
      version: this.config.version,
    });

    const platformServer = new PlatformToolServer(mcpServer);
    this.setupTools(platformServer);

    return mcpServer;
  }

  async start(): Promise<void> {
    this.app.get("/health", (_req, res) => {
      const upstreams = this.config.getUpstreamStatus?.();
      const degraded =
        upstreams && Object.values(upstreams).some((s) => s !== "ok");
      res.json({
        status: degraded ? "degraded" : "ok",
        name: this.config.name,
        version: this.config.version,
        ...(upstreams && { upstreams }),
      });
    });

    this.app.all("/mcp", async (req, res) => {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });
      const mcpServer = this.createMcpServer();
      res.on("close", () => {
        transport.close().catch(() => undefined);
      });
      try {
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
      } catch (err) {
        console.error("MCP request error:", err);
        if (!res.headersSent)
          res.status(500).json({ error: "Internal MCP error" });
      }
    });

    const httpServer = this.app.listen(this.config.port, async () => {
      console.log(
        `🚀 ${this.config.name} v${this.config.version} ready on :${this.config.port}`,
      );

      if (this.shouldRegisterWithGateway()) {
        await this.registerWithGateway();
      }
    });

    const shutdown = () => {
      console.log(`\n🛑 Shutting down ${this.config.name}...`);

      httpServer.close(() => {
        console.log(`✅ ${this.config.name} stopped`);
        process.exit(0);
      });

      setTimeout(() => {
        console.error("Force exiting after timeout");
        process.exit(1);
      }, 5000).unref();
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  }
}
