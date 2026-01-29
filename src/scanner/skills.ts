/**
 * Skills Scanner
 *
 * Scans ~/.claude/skills/ for skill definitions.
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { homedir } from 'os';
import { join, basename } from 'path';
import { parse as parseYaml } from 'yaml';

const SKILLS_DIR = join(homedir(), '.claude', 'skills');

export interface SkillResources {
  tokenBurn?: number;
  cortexEfficiency?: number;
  stability?: number;
}

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  tier: number;
  resources?: SkillResources;
  hasTests?: boolean;
  testFile?: string;
  healthCheck?: {
    command?: string;
    endpoint?: string;
    file?: string;
  };
  sourcePath: string;
}

export async function scanSkills(): Promise<SkillDefinition[]> {
  const skills: SkillDefinition[] = [];

  if (!existsSync(SKILLS_DIR)) {
    return skills;
  }

  const entries = readdirSync(SKILLS_DIR);

  for (const entry of entries) {
    const skillDir = join(SKILLS_DIR, entry);
    const stat = statSync(skillDir);

    if (!stat.isDirectory()) continue;

    const skillFile = join(skillDir, 'SKILL.md');
    if (!existsSync(skillFile)) continue;

    try {
      const skill = parseSkillFile(skillFile, entry);
      if (skill) {
        skills.push(skill);
      }
    } catch {
      // Skip malformed skill files
    }
  }

  return skills;
}

function parseSkillFile(filePath: string, dirName: string): SkillDefinition | null {
  const content = readFileSync(filePath, 'utf-8');

  // Extract YAML frontmatter
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) {
    // No frontmatter, create basic entry
    return {
      id: dirName,
      name: dirName.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      description: 'Skill definition',
      category: 'uncategorized',
      tier: 1,
      sourcePath: filePath,
    };
  }

  const frontmatterContent = frontmatterMatch[1] ?? '';
  const frontmatter = parseYaml(frontmatterContent) as Record<string, unknown>;

  // Extract description from first paragraph after frontmatter
  const afterFrontmatter = content.slice(frontmatterMatch[0].length);
  const firstParagraph = afterFrontmatter.match(/(?:^|\n)([A-Z][^\n]+)/);

  const skillId = (frontmatter.name as string) || dirName;
  return {
    id: skillId,
    name: (frontmatter.title as string) || (frontmatter.name as string) || dirName.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    description: (frontmatter.description as string) || firstParagraph?.[1] || 'No description',
    category: (frontmatter.category as string) || inferCategory(skillId),
    tier: (frontmatter.tier as number) || 1,
    resources: frontmatter.resources as SkillResources | undefined,
    sourcePath: filePath,
  };
}

function inferCategory(skillId: string): string {
  const categoryPatterns: Record<string, string[]> = {
    infrastructure: ['monorepo', 'esm', 'config', 'workspace'],
    memory: ['memory', 'graphiti', 'session', 'episode', 'handoff'],
    planning: ['arbor', 'grove', 'plan', 'prd', 'design'],
    orchestration: ['commander', 'swarm', 'federation', 'orchestrat'],
    tools: ['mcp', 'cli', 'vine', 'browser', 'tool'],
    quality: ['evidence', 'quality', 'gate', 'monitor', 'valid'],
    specialists: ['expert', 'specialist', 'agent'],
  };

  const lower = skillId.toLowerCase();

  for (const [category, patterns] of Object.entries(categoryPatterns)) {
    if (patterns.some((p) => lower.includes(p))) {
      return category;
    }
  }

  return 'uncategorized';
}
