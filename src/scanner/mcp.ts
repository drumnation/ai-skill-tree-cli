/**
 * MCP Scanner
 *
 * Scans mcp-servers.json for MCP server configurations.
 */

import { readFileSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const MCP_FILE = join(homedir(), '.claude', 'mcp-servers.json');

export interface MCPServer {
  name: string;
  description: string;
  command?: string;
  transport?: string;
  tools?: string[];
}

export async function scanMCP(): Promise<MCPServer[]> {
  const servers: MCPServer[] = [];

  if (!existsSync(MCP_FILE)) {
    return servers;
  }

  try {
    const content = readFileSync(MCP_FILE, 'utf-8');
    const config = JSON.parse(content);

    const mcpServers = config.mcpServers || config;

    for (const [name, serverConfig] of Object.entries(mcpServers)) {
      const cfg = serverConfig as Record<string, unknown>;
      servers.push({
        name,
        description: (cfg.description as string) || `MCP server: ${name}`,
        command: cfg.command as string | undefined,
        transport: cfg.transport as string | undefined,
        tools: cfg.tools as string[] | undefined,
      });
    }
  } catch {
    // Malformed JSON
  }

  return servers;
}
