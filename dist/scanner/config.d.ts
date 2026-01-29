/**
 * Config Scanner
 *
 * Parses CLAUDE.md and other configuration files.
 */
export interface HarnessConfig {
    hasClaudeMd: boolean;
    claudeMdSize?: number;
    settings?: Record<string, unknown>;
    features?: string[];
}
export declare function scanConfig(): Promise<HarnessConfig>;
