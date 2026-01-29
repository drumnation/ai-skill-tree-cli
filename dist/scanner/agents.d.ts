/**
 * Agents Scanner
 *
 * Scans ~/.claude/agents/ for agent definitions.
 */
export interface AgentDefinition {
    id: string;
    name: string;
    description: string;
    sourcePath: string;
}
export declare function scanAgents(): Promise<AgentDefinition[]>;
