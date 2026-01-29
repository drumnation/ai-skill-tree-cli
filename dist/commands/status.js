/**
 * Status Command
 *
 * Show harness summary without syncing.
 */
import chalk from 'chalk';
import { scanSkills } from '../scanner/skills.js';
import { scanAgents } from '../scanner/agents.js';
import { scanMCP } from '../scanner/mcp.js';
import { getAuth } from '../auth/token.js';
export async function statusCommand(options) {
    const auth = await getAuth();
    const skills = await scanSkills();
    const agents = await scanAgents();
    const mcpServers = await scanMCP();
    // Calculate aggregate stats
    const totalTokenBurn = skills.reduce((sum, s) => sum + (s.resources?.tokenBurn || 0), 0);
    const avgCortexEfficiency = skills.length
        ? skills.reduce((sum, s) => sum + (s.resources?.cortexEfficiency || 0), 0) / skills.length
        : 0;
    const minStability = skills.length
        ? Math.min(...skills.map((s) => s.resources?.stability || 3))
        : 0;
    // Group by category
    const byCategory = {};
    for (const skill of skills) {
        byCategory[skill.category] = (byCategory[skill.category] || 0) + 1;
    }
    if (options.json) {
        console.log(JSON.stringify({
            user: auth?.username || null,
            skills: {
                total: skills.length,
                byCategory,
            },
            agents: agents.length,
            mcpServers: mcpServers.length,
            stats: {
                tokenBurn: totalTokenBurn,
                cortexEfficiency: Math.round(avgCortexEfficiency),
                stability: minStability,
            },
        }, null, 2));
        return;
    }
    console.log(chalk.blue.bold('\n🌳 AI Harness Status\n'));
    if (auth) {
        console.log(`  User: ${chalk.bold(auth.username)}`);
        console.log(chalk.dim(`  Dashboard: https://skill-tree.brain-garden.io/u/${auth.username}`));
        if (auth.syncedAt) {
            const syncedDate = new Date(auth.syncedAt);
            const now = new Date();
            const diffMs = now.getTime() - syncedDate.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMins / 60);
            const diffDays = Math.floor(diffHours / 24);
            let timeAgo;
            if (diffDays > 0) {
                timeAgo = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
            }
            else if (diffHours > 0) {
                timeAgo = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
            }
            else if (diffMins > 0) {
                timeAgo = `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
            }
            else {
                timeAgo = 'just now';
            }
            console.log(chalk.dim(`  Last sync: ${timeAgo}`));
        }
    }
    else {
        console.log(chalk.yellow('  Not synced (run `skill-tree login` to connect)'));
    }
    console.log(chalk.dim('\n─────────────────────────────────────────\n'));
    // Stats
    const tokenGrade = totalTokenBurn <= -40 ? 'A+' : totalTokenBurn <= -20 ? 'A' : totalTokenBurn <= 0 ? 'B' : 'C';
    const tokenColor = totalTokenBurn < 0 ? chalk.green : chalk.yellow;
    console.log(`  ${chalk.bold('⚡ Token Economy:')} ${tokenColor(tokenGrade)} (${totalTokenBurn > 0 ? '+' : ''}${totalTokenBurn}%)`);
    console.log(`  ${chalk.bold('🧠 Cortex Power:')} ${Math.round(100 + avgCortexEfficiency)}%`);
    console.log(`  ${chalk.bold('🛡️  Stability:')} ${minStability}/5`);
    console.log(chalk.dim('\n─────────────────────────────────────────\n'));
    // Inventory
    console.log(`  ${chalk.bold('Skills:')} ${skills.length}`);
    for (const [category, count] of Object.entries(byCategory).sort((a, b) => b[1] - a[1])) {
        console.log(chalk.dim(`    ${category}: ${count}`));
    }
    console.log(`  ${chalk.bold('Agents:')} ${agents.length}`);
    console.log(`  ${chalk.bold('MCP Servers:')} ${mcpServers.length}`);
    console.log('');
}
