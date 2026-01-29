/**
 * Health Checks
 *
 * Run tiered health checks on skills.
 */
import type { SkillDefinition } from '../scanner/skills.js';
export interface Tier1Result {
    skillId: string;
    passed: boolean;
    latency?: number;
    error?: string;
}
export declare function runTier1Checks(skills: SkillDefinition[]): Promise<Tier1Result[]>;
export interface Tier2Result {
    skillId: string;
    hasTests: boolean;
    passed: boolean;
    coverage?: number;
    testFile?: string;
    error?: string;
}
export declare function runTier2Checks(skills: SkillDefinition[]): Promise<Tier2Result[]>;
export interface Tier3Result {
    skillId: string;
    passed: boolean;
    transcript?: string;
    error?: string;
}
export declare function runTier3Checks(skills: SkillDefinition[]): Promise<Tier3Result[]>;
