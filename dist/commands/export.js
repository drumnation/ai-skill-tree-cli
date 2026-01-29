/**
 * Export Command
 *
 * Export harness as shareable JSON.
 */
import chalk from 'chalk';
import { writeFileSync } from 'fs';
import { scanSkills } from '../scanner/skills.js';
import { scanAgents } from '../scanner/agents.js';
import { scanMCP } from '../scanner/mcp.js';
import { getAuth } from '../auth/token.js';
export async function exportCommand(options) {
    const auth = await getAuth();
    const skills = await scanSkills();
    const agents = await scanAgents();
    const mcpServers = await scanMCP();
    const exportData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        exportedBy: auth?.username || 'anonymous',
        harness: {
            skills: skills.map((s) => ({
                id: s.id,
                name: s.name,
                description: s.description,
                category: s.category,
                tier: s.tier,
                resources: s.resources,
            })),
            agents: agents.map((a) => ({
                id: a.id,
                name: a.name,
                description: a.description,
            })),
            mcpServers: mcpServers.map((m) => ({
                name: m.name,
                description: m.description,
            })),
        },
        stats: {
            skillCount: skills.length,
            agentCount: agents.length,
            mcpCount: mcpServers.length,
        },
    };
    const json = JSON.stringify(exportData, null, 2);
    if (options.output) {
        writeFileSync(options.output, json);
        console.log(chalk.green(`Exported to ${options.output}`));
    }
    else {
        console.log(json);
    }
}
