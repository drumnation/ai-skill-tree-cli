/**
 * Auth Token Management
 *
 * Stores and retrieves authentication tokens from ~/.skill-tree/auth.json
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import chalk from 'chalk';
const CONFIG_DIR = join(homedir(), '.skill-tree');
const AUTH_FILE = join(CONFIG_DIR, 'auth.json');
export async function saveAuth(auth) {
    // Ensure config directory exists
    if (!existsSync(CONFIG_DIR)) {
        mkdirSync(CONFIG_DIR, { recursive: true });
    }
    writeFileSync(AUTH_FILE, JSON.stringify(auth, null, 2), 'utf-8');
}
export async function getAuth() {
    if (!existsSync(AUTH_FILE)) {
        return null;
    }
    try {
        const data = readFileSync(AUTH_FILE, 'utf-8');
        const auth = JSON.parse(data);
        // Check if expired
        if (auth.expiresAt) {
            const expiresAt = new Date(auth.expiresAt);
            if (expiresAt < new Date()) {
                return null; // Token expired
            }
        }
        return auth;
    }
    catch {
        return null;
    }
}
export async function requireAuth() {
    const auth = await getAuth();
    if (!auth) {
        console.error(chalk.red('Not authenticated'));
        console.error(chalk.dim('Run `skill-tree login` first'));
        process.exit(1);
    }
    return auth;
}
export async function clearAuth() {
    if (existsSync(AUTH_FILE)) {
        writeFileSync(AUTH_FILE, '{}', 'utf-8');
    }
}
