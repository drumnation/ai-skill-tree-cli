/**
 * Auth Token Management
 *
 * Stores and retrieves authentication tokens from ~/.skill-tree/auth.json
 */
export interface AuthData {
    accessToken: string;
    username: string;
    expiresAt?: string;
    syncedAt?: string;
}
export declare function saveAuth(auth: AuthData): Promise<void>;
export declare function getAuth(): Promise<AuthData | null>;
export declare function requireAuth(): Promise<AuthData>;
export declare function clearAuth(): Promise<void>;
