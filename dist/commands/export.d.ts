/**
 * Export Command
 *
 * Export harness as shareable JSON.
 */
interface ExportOptions {
    output?: string;
}
export declare function exportCommand(options: ExportOptions): Promise<void>;
export {};
