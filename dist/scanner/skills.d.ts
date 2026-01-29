/**
 * Skills Scanner
 *
 * Scans ~/.claude/skills/ for skill definitions.
 */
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
export declare function scanSkills(): Promise<SkillDefinition[]>;
