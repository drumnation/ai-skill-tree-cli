/**
 * Recommend Command
 *
 * Get upgrade recommendations based on harness analysis.
 */
interface RecommendOptions {
    json?: boolean;
}
export declare function recommendCommand(options: RecommendOptions): Promise<void>;
export {};
