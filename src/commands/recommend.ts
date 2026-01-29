/**
 * Recommend Command
 *
 * Get upgrade recommendations based on harness analysis.
 */

import chalk from 'chalk';
import { scanSkills } from '../scanner/skills.js';
import { getAuth } from '../auth/token.js';
import { apiClient } from '../api/client.js';

interface RecommendOptions {
  json?: boolean;
}

export async function recommendCommand(options: RecommendOptions): Promise<void> {
  const auth = await getAuth();
  const skills = await scanSkills();

  // Local analysis for recommendations
  const recommendations = analyzeForRecommendations(skills);

  if (options.json) {
    console.log(JSON.stringify(recommendations, null, 2));
    return;
  }

  console.log(chalk.blue.bold('\n🎯 Upgrade Recommendations\n'));

  if (recommendations.length === 0) {
    console.log(chalk.green('  Your harness looks well-optimized!'));
    console.log(chalk.dim('  No immediate recommendations.'));
    console.log('');
    return;
  }

  for (const rec of recommendations) {
    const priorityColor =
      rec.priority >= 8 ? chalk.red : rec.priority >= 5 ? chalk.yellow : chalk.blue;

    console.log(`  ${priorityColor(`[${rec.priority}/10]`)} ${chalk.bold(rec.title)}`);
    console.log(chalk.dim(`    ${rec.reason}`));

    if (rec.impact) {
      const impacts = [];
      if (rec.impact.tokenBurn) impacts.push(`Token: ${rec.impact.tokenBurn > 0 ? '+' : ''}${rec.impact.tokenBurn}%`);
      if (rec.impact.cortexEfficiency) impacts.push(`Cortex: +${rec.impact.cortexEfficiency}%`);
      if (rec.impact.stability) impacts.push(`Stability: +${rec.impact.stability}`);
      console.log(chalk.cyan(`    Impact: ${impacts.join(', ')}`));
    }

    console.log('');
  }
}

interface Recommendation {
  type: 'add' | 'upgrade' | 'fix' | 'remove';
  skillId?: string;
  title: string;
  reason: string;
  impact?: { tokenBurn?: number; cortexEfficiency?: number; stability?: number };
  priority: number;
}

function analyzeForRecommendations(skills: any[]): Recommendation[] {
  const recommendations: Recommendation[] = [];
  const skillIds = new Set(skills.map((s) => s.id));

  // Check for missing high-value skills
  const highValueSkills = [
    { id: 'session-handoffs', reason: 'Preserves work across context limits', impact: { cortexEfficiency: 35 } },
    { id: 'cerebras-acceleration', reason: '17x faster code generation', impact: { tokenBurn: -65 } },
    { id: 'graphiti-memory', reason: 'Persists learnings across sessions', impact: { cortexEfficiency: 40 } },
    { id: 'evidence-protocol', reason: 'Ensures work quality', impact: { stability: 2 } },
  ];

  for (const highValue of highValueSkills) {
    if (!skillIds.has(highValue.id)) {
      recommendations.push({
        type: 'add',
        skillId: highValue.id,
        title: `Add ${highValue.id.replace(/-/g, ' ')}`,
        reason: highValue.reason,
        impact: highValue.impact,
        priority: 7,
      });
    }
  }

  // Check for skills without TDD tests
  const noTests = skills.filter((s) => !s.hasTests);
  if (noTests.length > skills.length * 0.5) {
    recommendations.push({
      type: 'fix',
      title: 'Add tests to skills',
      reason: `${noTests.length}/${skills.length} skills have no TDD tests - regression risk`,
      impact: { stability: 1 },
      priority: 5,
    });
  }

  // Sort by priority
  return recommendations.sort((a, b) => b.priority - a.priority);
}
