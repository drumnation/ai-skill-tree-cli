/**
 * Login Command
 *
 * Authenticates with Skill-Tree using a one-time token from the website.
 */
interface LoginOptions {
    token?: string;
}
export declare function loginCommand(options: LoginOptions): Promise<void>;
export {};
