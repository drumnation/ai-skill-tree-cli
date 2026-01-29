/**
 * API Client
 *
 * Communicates with skill-tree.brain-garden.io API.
 */
export declare const apiClient: {
    get(path: string, token?: string): Promise<Response>;
    post(path: string, body: unknown, token?: string): Promise<Response>;
};
