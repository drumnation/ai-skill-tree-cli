/**
 * Login Command
 *
 * Authenticates with Skill-Tree using a one-time token from the website.
 */
import chalk from 'chalk';
import ora from 'ora';
import open from 'open';
import { createServer } from 'http';
import { saveAuth, getAuth } from '../auth/token.js';
import { apiClient } from '../api/client.js';
export async function loginCommand(options) {
    if (options.token) {
        // One-time token from website kickoff prompt
        await loginWithToken(options.token);
    }
    else {
        // Interactive browser OAuth
        await loginWithBrowser();
    }
}
async function loginWithToken(oneTimeToken) {
    const spinner = ora('Authenticating...').start();
    try {
        // Exchange one-time token for persistent token
        const response = await apiClient.post('/auth/exchange', {
            oneTimeToken,
        });
        if (!response.ok) {
            const error = (await response.json());
            // Specific error handling by status code
            if (response.status === 401) {
                spinner.fail(chalk.red('Token expired, please run \'skill-tree login\' again'));
            }
            else if (response.status === 403) {
                spinner.fail(chalk.red('Access denied'));
            }
            else {
                spinner.fail(chalk.red(`Authentication failed: ${error.message || 'Unknown error'}`));
            }
            process.exit(1);
        }
        const data = (await response.json());
        // Save persistent token locally
        await saveAuth({
            accessToken: data.accessToken,
            username: data.username,
            expiresAt: data.expiresAt,
        });
        spinner.succeed(chalk.green(`Authenticated as ${chalk.bold(data.username)}`));
        console.log(chalk.dim(`  Token saved to ~/.skill-tree/auth.json`));
    }
    catch (error) {
        spinner.fail(chalk.red('Authentication failed'));
        // Network error handling
        if (error instanceof Error) {
            if (error.message.includes('fetch') || error.message.includes('ECONNREFUSED')) {
                console.error(chalk.dim(`Cannot reach server at ${process.env.SKILL_TREE_API || 'https://skill-tree.brain-garden.io/api'}`));
            }
            else {
                console.error(chalk.dim(error.message));
            }
        }
        else {
            console.error(chalk.dim('Unknown error'));
        }
        process.exit(1);
    }
}
async function loginWithBrowser() {
    // Check if already logged in
    const existing = await getAuth();
    if (existing) {
        console.log(chalk.yellow(`Already logged in as ${chalk.bold(existing.username)}`));
        console.log(chalk.dim('Use --token to re-authenticate with a new token'));
        return;
    }
    const PORT = 9847;
    const CALLBACK_URL = `http://localhost:${PORT}/callback`;
    console.log(chalk.blue('Opening browser for authentication...'));
    console.log(chalk.dim(`Callback URL: ${CALLBACK_URL}`));
    // Create local server to receive OAuth callback
    const tokenPromise = new Promise((resolve, reject) => {
        const server = createServer((req, res) => {
            const url = new URL(req.url || '/', `http://localhost:${PORT}`);
            if (url.pathname === '/callback') {
                const token = url.searchParams.get('token');
                if (token) {
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(`
            <html>
              <body style="font-family: system-ui; text-align: center; padding: 50px;">
                <h1>✅ Authenticated!</h1>
                <p>You can close this window and return to your terminal.</p>
              </body>
            </html>
          `);
                    server.close();
                    resolve(token);
                }
                else {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end('<h1>Missing token</h1>');
                    server.close();
                    reject(new Error('No token in callback'));
                }
            }
        });
        server.listen(PORT, () => {
            // Open browser to auth page
            const authUrl = `https://skill-tree.brain-garden.io/auth?callback=${encodeURIComponent(CALLBACK_URL)}`;
            open(authUrl);
        });
        // Timeout after 2 minutes
        setTimeout(() => {
            server.close();
            reject(new Error('Authentication timed out'));
        }, 120000);
    });
    const spinner = ora('Waiting for authentication...').start();
    try {
        const oneTimeToken = await tokenPromise;
        spinner.text = 'Exchanging token...';
        await loginWithToken(oneTimeToken);
    }
    catch (error) {
        spinner.fail(chalk.red('Authentication failed'));
        console.error(chalk.dim(error instanceof Error ? error.message : 'Unknown error'));
        process.exit(1);
    }
}
