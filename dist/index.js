#!/usr/bin/env node
/**
 * Skill-Tree CLI
 *
 * Sync your AI harness to the Skill-Tree dashboard.
 * https://skill-tree.brain-garden.io
 */
import { Command } from 'commander';
import { loginCommand } from './commands/login.js';
import { syncCommand } from './commands/sync.js';
import { healthCommand } from './commands/health.js';
import { statusCommand } from './commands/status.js';
import { recommendCommand } from './commands/recommend.js';
import { whoamiCommand } from './commands/whoami.js';
import { exportCommand } from './commands/export.js';
const program = new Command();
program
    .name('skill-tree')
    .description('Sync your AI harness to Skill-Tree dashboard')
    .version('0.1.0');
// Authentication
program
    .command('login')
    .description('Authenticate with Skill-Tree')
    .option('-t, --token <token>', 'One-time token from website')
    .action(loginCommand);
program
    .command('whoami')
    .description('Show current authenticated user')
    .action(whoamiCommand);
// Core commands
program
    .command('sync')
    .description('Scan harness and sync to dashboard')
    .option('--deep', 'Run tier 3 agent invocation tests')
    .option('--dry-run', 'Scan but do not upload')
    .action(syncCommand);
program
    .command('health [skillId]')
    .description('Run health checks (all skills or specific skill)')
    .option('--tier <level>', 'Max tier to run (1, 2, or 3)', '2')
    .option('--json', 'Output as JSON')
    .action(healthCommand);
program
    .command('status')
    .description('Show harness summary')
    .option('--json', 'Output as JSON')
    .action(statusCommand);
program
    .command('recommend')
    .description('Get upgrade recommendations')
    .option('--json', 'Output as JSON')
    .action(recommendCommand);
program
    .command('export')
    .description('Export harness as shareable JSON')
    .option('-o, --output <file>', 'Output file path')
    .action(exportCommand);
program.parse();
