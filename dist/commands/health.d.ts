/**
 * Health Command
 *
 * Run health checks on skills.
 */
interface HealthOptions {
    tier?: string;
    json?: boolean;
}
export declare function healthCommand(skillId: string | undefined, options: HealthOptions): Promise<void>;
export {};
