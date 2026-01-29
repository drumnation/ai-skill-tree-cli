/**
 * Sync Command
 *
 * Scans the user's AI harness and uploads to Skill-Tree dashboard.
 */
import chalk from 'chalk';
import ora from 'ora';
import { requireAuth, saveAuth } from '../auth/token.js';
import { apiClient } from '../api/client.js';
import { scanSkills } from '../scanner/skills.js';
import { scanAgents } from '../scanner/agents.js';
import { scanMCP } from '../scanner/mcp.js';
import { scanConfig } from '../scanner/config.js';
import { runTier1Checks, runTier2Checks } from '../health/checks.js';
export async function syncCommand(options) {
    const auth = await requireAuth();
    console.log(chalk.blue.bold('\n🔍 Scanning harness...\n'));
    // Scan all components
    const spinner = ora('Scanning skills...').start();
    const skills = await scanSkills();
    spinner.succeed(`Found ${chalk.bold(skills.length)} skills in ~/.claude/skills/`);
    spinner.start('Scanning agents...');
    const agents = await scanAgents();
    spinner.succeed(`Found ${chalk.bold(agents.length)} agents in ~/.claude/agents/`);
    spinner.start('Scanning MCP servers...');
    const mcpServers = await scanMCP();
    spinner.succeed(`Found ${chalk.bold(mcpServers.length)} MCP servers`);
    spinner.start('Parsing configuration...');
    const config = await scanConfig();
    spinner.succeed(`Parsed CLAUDE.md configuration`);
    // Run health checks
    console.log(chalk.blue.bold('\n🏥 Running health checks...\n'));
    spinner.start('Running tier 1 checks (connectivity)...');
    const tier1Results = await runTier1Checks(skills);
    const tier1Healthy = tier1Results.filter((r) => r.passed).length;
    spinner.succeed(`Tier 1: ${chalk.green(tier1Healthy)} healthy, ${chalk.yellow(tier1Results.length - tier1Healthy)} issues`);
    spinner.start('Running tier 2 checks (TDD tests)...');
    const tier2Results = await runTier2Checks(skills);
    const tier2WithTests = tier2Results.filter((r) => r.hasTests);
    const tier2Passing = tier2WithTests.filter((r) => r.passed).length;
    spinner.succeed(`Tier 2: ${chalk.green(tier2Passing)}/${tier2WithTests.length} tests passing (${tier2Results.length - tier2WithTests.length} without tests)`);
    // Combine health results
    const healthResults = skills.map((skill) => {
        const t1 = tier1Results.find((r) => r.skillId === skill.id);
        const t2 = tier2Results.find((r) => r.skillId === skill.id);
        let status = 'unknown';
        if (t1?.passed && (!t2?.hasTests || t2?.passed)) {
            status = 'healthy';
        }
        else if (t1?.passed) {
            status = 'degraded';
        }
        else if (t1) {
            status = 'unhealthy';
        }
        return {
            skillId: skill.id,
            status,
            tier1: t1,
            tier2: t2,
            checkedAt: new Date().toISOString(),
        };
    });
    // Summary
    const healthy = healthResults.filter((r) => r.status === 'healthy').length;
    const degraded = healthResults.filter((r) => r.status === 'degraded').length;
    const unhealthy = healthResults.filter((r) => r.status === 'unhealthy').length;
    console.log(chalk.dim('\n─────────────────────────────────────────'));
    console.log(`  ${chalk.green('●')} Healthy: ${healthy}  ${chalk.yellow('●')} Degraded: ${degraded}  ${chalk.red('●')} Unhealthy: ${unhealthy}`);
    console.log(chalk.dim('─────────────────────────────────────────\n'));
    if (options.dryRun) {
        console.log(chalk.yellow('Dry run - not uploading to dashboard'));
        return;
    }
    // Upload to API
    spinner.start('Uploading to skill-tree.brain-garden.io...');
    try {
        const response = await apiClient.post('/sync', {
            skills,
            agents,
            mcpServers,
            config,
            health: healthResults,
            syncedAt: new Date().toISOString(),
        }, auth.accessToken);
        if (!response.ok) {
            const error = (await response.json());
            // Specific error handling by status code
            if (response.status === 401) {
                spinner.fail(chalk.red('Token expired, please run \'skill-tree login\' again'));
            }
            else if (response.status === 403) {
                spinner.fail(chalk.red('Access denied'));
            }
            else {
                spinner.fail(chalk.red(`Upload failed: ${error.message || 'Unknown error'}`));
            }
            process.exit(1);
        }
        const data = await response.json();
        spinner.succeed(chalk.green('Synced to dashboard'));
        // Update last sync time
        const syncedAt = new Date().toISOString();
        await saveAuth({
            ...auth,
            syncedAt,
        });
        console.log(chalk.blue.bold('\n✨ Sync complete!\n'));
        console.log(`  Dashboard: ${chalk.underline(`https://skill-tree.brain-garden.io/u/${auth.username}`)}`);
        console.log(chalk.dim(`  Skills: ${skills.length} | Agents: ${agents.length} | MCP: ${mcpServers.length}`));
        console.log('');
    }
    catch (error) {
        spinner.fail(chalk.red('Upload failed'));
        // Network error handling
        if (error instanceof Error) {
            if (error.message.includes('fetch') || error.message.includes('ECONNREFUSED')) {
                console.error(chalk.dim(`Cannot reach server at ${process.env.SKILL_TREE_API || 'https://skill-tree.brain-garden.io/api'}`));
            }
            else {
                console.error(chalk.dim(error.message));
            }
        }
        else {
            console.error(chalk.dim('Unknown error'));
        }
        process.exit(1);
    }
}
