/**
 * Agents Scanner
 *
 * Scans ~/.claude/agents/ for agent definitions.
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const AGENTS_DIR = join(homedir(), '.claude', 'agents');

export interface AgentDefinition {
  id: string;
  name: string;
  description: string;
  sourcePath: string;
}

export async function scanAgents(): Promise<AgentDefinition[]> {
  const agents: AgentDefinition[] = [];

  if (!existsSync(AGENTS_DIR)) {
    return agents;
  }

  const entries = readdirSync(AGENTS_DIR);

  for (const entry of entries) {
    const fullPath = join(AGENTS_DIR, entry);
    const stat = statSync(fullPath);

    // Handle both .md files and directories with index.md
    let agentFile: string | null = null;

    if (stat.isFile() && entry.endsWith('.md')) {
      agentFile = fullPath;
    } else if (stat.isDirectory()) {
      const indexFile = join(fullPath, 'index.md');
      const agentMd = join(fullPath, 'AGENT.md');
      if (existsSync(agentMd)) {
        agentFile = agentMd;
      } else if (existsSync(indexFile)) {
        agentFile = indexFile;
      }
    }

    if (!agentFile) continue;

    try {
      const agent = parseAgentFile(agentFile, entry.replace('.md', ''));
      if (agent) {
        agents.push(agent);
      }
    } catch {
      // Skip malformed agent files
    }
  }

  return agents;
}

function parseAgentFile(filePath: string, fallbackId: string): AgentDefinition | null {
  const content = readFileSync(filePath, 'utf-8');

  // Extract title from first H1
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const name = titleMatch?.[1] || fallbackId;

  // Extract description from first paragraph
  const descMatch = content.match(/(?:^|\n)([A-Z][^\n#]+)/);
  const description = descMatch?.[1]?.trim() || 'Agent definition';

  // Extract ID from frontmatter or filename
  const idMatch = content.match(/id:\s*["']?([^"'\n]+)/);
  const id = idMatch?.[1] || fallbackId;

  return {
    id,
    name,
    description,
    sourcePath: filePath,
  };
}
