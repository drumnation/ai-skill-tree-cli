/**
 * MCP Scanner
 *
 * Scans mcp-servers.json for MCP server configurations.
 */
import { readFileSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
const MCP_FILE = join(homedir(), '.claude', 'mcp-servers.json');
export async function scanMCP() {
    const servers = [];
    if (!existsSync(MCP_FILE)) {
        return servers;
    }
    try {
        const content = readFileSync(MCP_FILE, 'utf-8');
        const config = JSON.parse(content);
        const mcpServers = config.mcpServers || config;
        for (const [name, serverConfig] of Object.entries(mcpServers)) {
            const cfg = serverConfig;
            servers.push({
                name,
                description: cfg.description || `MCP server: ${name}`,
                command: cfg.command,
                transport: cfg.transport,
                tools: cfg.tools,
            });
        }
    }
    catch {
        // Malformed JSON
    }
    return servers;
}
