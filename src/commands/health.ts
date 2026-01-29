/**
 * Health Command
 *
 * Run health checks on skills.
 */

import chalk from 'chalk';
import ora from 'ora';
import { scanSkills } from '../scanner/skills.js';
import { runTier1Checks, runTier2Checks, runTier3Checks } from '../health/checks.js';
import type { SkillDefinition } from '../scanner/skills.js';

interface HealthOptions {
  tier?: string;
  json?: boolean;
}

export async function healthCommand(skillId: string | undefined, options: HealthOptions): Promise<void> {
  const maxTier = parseInt(options.tier || '2', 10);

  // Get skills to check
  let skills: SkillDefinition[];

  if (skillId) {
    const allSkills = await scanSkills();
    const skill = allSkills.find((s) => s.id === skillId);
    if (!skill) {
      console.error(chalk.red(`Skill not found: ${skillId}`));
      process.exit(1);
    }
    skills = [skill];
  } else {
    console.log(chalk.blue.bold('\n🏥 Running health checks on all skills...\n'));
    skills = await scanSkills();
  }

  const results: HealthResult[] = [];

  for (const skill of skills) {
    const result = await checkSkillHealth(skill, maxTier);
    results.push(result);

    if (!options.json) {
      printHealthResult(result);
    }
  }

  if (options.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    // Summary
    const healthy = results.filter((r) => r.status === 'healthy').length;
    const degraded = results.filter((r) => r.status === 'degraded').length;
    const unhealthy = results.filter((r) => r.status === 'unhealthy').length;

    console.log(chalk.dim('\n─────────────────────────────────────────'));
    console.log(
      `  ${chalk.green('●')} Healthy: ${healthy}  ${chalk.yellow('●')} Degraded: ${degraded}  ${chalk.red('●')} Unhealthy: ${unhealthy}`
    );
    console.log(chalk.dim('─────────────────────────────────────────\n'));
  }
}

interface HealthResult {
  skillId: string;
  skillName: string;
  status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  tier1?: { passed: boolean; latency?: number; error?: string };
  tier2?: { passed: boolean; hasTests: boolean; coverage?: number; error?: string };
  tier3?: { passed: boolean; error?: string };
}

async function checkSkillHealth(skill: SkillDefinition, maxTier: number): Promise<HealthResult> {
  const result: HealthResult = {
    skillId: skill.id,
    skillName: skill.name,
    status: 'unknown',
  };

  // Tier 1: Connectivity
  const tier1Results = await runTier1Checks([skill]);
  const t1 = tier1Results[0];
  if (!t1) {
    result.status = 'unknown';
    return result;
  }
  result.tier1 = {
    passed: t1.passed,
    latency: t1.latency,
    error: t1.error,
  };

  if (!t1.passed) {
    result.status = 'unhealthy';
    return result;
  }

  if (maxTier < 2) {
    result.status = 'healthy';
    return result;
  }

  // Tier 2: TDD Tests
  const tier2Results = await runTier2Checks([skill]);
  const t2 = tier2Results[0];
  if (!t2) {
    result.status = 'healthy';
    return result;
  }
  result.tier2 = {
    passed: t2.passed,
    hasTests: t2.hasTests,
    coverage: t2.coverage,
    error: t2.error,
  };

  if (t2.hasTests && !t2.passed) {
    result.status = 'degraded';
    return result;
  }

  if (maxTier < 3) {
    result.status = 'healthy';
    return result;
  }

  // Tier 3: Agent Invocation
  const tier3Results = await runTier3Checks([skill]);
  const t3 = tier3Results[0];
  if (!t3) {
    result.status = 'healthy';
    return result;
  }
  result.tier3 = {
    passed: t3.passed,
    error: t3.error,
  };

  result.status = t3.passed ? 'healthy' : 'degraded';
  return result;
}

function printHealthResult(result: HealthResult): void {
  const statusIcon =
    result.status === 'healthy'
      ? chalk.green('✓')
      : result.status === 'degraded'
        ? chalk.yellow('⚠')
        : chalk.red('✗');

  const statusColor =
    result.status === 'healthy'
      ? chalk.green
      : result.status === 'degraded'
        ? chalk.yellow
        : chalk.red;

  const latency = result.tier1?.latency ? chalk.dim(` (${result.tier1.latency}ms)`) : '';

  console.log(`  ${statusIcon} ${result.skillName}: ${statusColor(result.status)}${latency}`);

  if (result.status !== 'healthy') {
    if (result.tier1 && !result.tier1.passed) {
      console.log(chalk.dim(`      T1: ${result.tier1.error || 'connectivity failed'}`));
    }
    if (result.tier2 && result.tier2.hasTests && !result.tier2.passed) {
      console.log(chalk.dim(`      T2: ${result.tier2.error || 'tests failing'}`));
    }
    if (result.tier3 && !result.tier3.passed) {
      console.log(chalk.dim(`      T3: ${result.tier3.error || 'invocation failed'}`));
    }
  }
}
