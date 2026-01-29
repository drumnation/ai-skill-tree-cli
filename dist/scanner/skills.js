/**
 * Skills Scanner
 *
 * Scans ~/.claude/skills/ for skill definitions.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import { parse as parseYaml } from 'yaml';
const SKILLS_DIR = join(homedir(), '.claude', 'skills');
export async function scanSkills() {
    const skills = [];
    if (!existsSync(SKILLS_DIR)) {
        return skills;
    }
    const entries = readdirSync(SKILLS_DIR);
    for (const entry of entries) {
        const skillDir = join(SKILLS_DIR, entry);
        const stat = statSync(skillDir);
        if (!stat.isDirectory())
            continue;
        const skillFile = join(skillDir, 'SKILL.md');
        if (!existsSync(skillFile))
            continue;
        try {
            const skill = parseSkillFile(skillFile, entry);
            if (skill) {
                skills.push(skill);
            }
        }
        catch {
            // Skip malformed skill files
        }
    }
    return skills;
}
function parseSkillFile(filePath, dirName) {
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
    const frontmatter = parseYaml(frontmatterContent);
    // Extract description from first paragraph after frontmatter
    const afterFrontmatter = content.slice(frontmatterMatch[0].length);
    const firstParagraph = afterFrontmatter.match(/(?:^|\n)([A-Z][^\n]+)/);
    const skillId = frontmatter.name || dirName;
    return {
        id: skillId,
        name: frontmatter.title || frontmatter.name || dirName.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        description: frontmatter.description || firstParagraph?.[1] || 'No description',
        category: frontmatter.category || inferCategory(skillId),
        tier: frontmatter.tier || 1,
        resources: frontmatter.resources,
        sourcePath: filePath,
    };
}
function inferCategory(skillId) {
    const categoryPatterns = {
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
