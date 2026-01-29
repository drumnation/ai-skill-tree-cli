/**
 * MCP Scanner
 *
 * Scans mcp-servers.json for MCP server configurations.
 */
export interface MCPServer {
    name: string;
    description: string;
    command?: string;
    transport?: string;
    tools?: string[];
}
export declare function scanMCP(): Promise<MCPServer[]>;
