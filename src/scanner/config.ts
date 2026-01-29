/**
 * Config Scanner
 *
 * Parses CLAUDE.md and other configuration files.
 */

import { readFileSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const CLAUDE_MD = join(homedir(), '.claude', 'CLAUDE.md');
const SETTINGS_FILE = join(homedir(), '.claude', 'settings.json');

export interface HarnessConfig {
  hasClaudeMd: boolean;
  claudeMdSize?: number;
  settings?: Record<string, unknown>;
  features?: string[];
}

export async function scanConfig(): Promise<HarnessConfig> {
  const config: HarnessConfig = {
    hasClaudeMd: false,
    features: [],
  };

  // Check CLAUDE.md
  if (existsSync(CLAUDE_MD)) {
    config.hasClaudeMd = true;
    const content = readFileSync(CLAUDE_MD, 'utf-8');
    config.claudeMdSize = content.length;

    // Extract features mentioned
    const featurePatterns = [
      { pattern: /grove/i, feature: 'grove-methodology' },
      { pattern: /arbor/i, feature: 'arbor-planning' },
      { pattern: /evidence.?protocol/i, feature: 'evidence-protocol' },
      { pattern: /swarm/i, feature: 'swarm-patterns' },
      { pattern: /graphiti/i, feature: 'graphiti-memory' },
      { pattern: /cerebras/i, feature: 'cerebras-acceleration' },
      { pattern: /session.?handoff/i, feature: 'session-handoffs' },
      { pattern: /tdd/i, feature: 'tdd-enforcement' },
    ];

    for (const { pattern, feature } of featurePatterns) {
      if (pattern.test(content)) {
        config.features!.push(feature);
      }
    }
  }

  // Check settings.json
  if (existsSync(SETTINGS_FILE)) {
    try {
      const settingsContent = readFileSync(SETTINGS_FILE, 'utf-8');
      config.settings = JSON.parse(settingsContent);
    } catch {
      // Malformed settings
    }
  }

  return config;
}
