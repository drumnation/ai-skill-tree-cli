/**
 * Status Command
 *
 * Show harness summary without syncing.
 */
interface StatusOptions {
    json?: boolean;
}
export declare function statusCommand(options: StatusOptions): Promise<void>;
export {};
