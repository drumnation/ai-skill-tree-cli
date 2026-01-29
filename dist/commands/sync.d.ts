/**
 * Sync Command
 *
 * Scans the user's AI harness and uploads to Skill-Tree dashboard.
 */
interface SyncOptions {
    deep?: boolean;
    dryRun?: boolean;
}
export declare function syncCommand(options: SyncOptions): Promise<void>;
export {};
