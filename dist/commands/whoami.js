/**
 * Whoami Command
 *
 * Show current authenticated user.
 */
import chalk from 'chalk';
import { getAuth } from '../auth/token.js';
export async function whoamiCommand() {
    const auth = await getAuth();
    if (!auth) {
        console.log(chalk.yellow('Not logged in'));
        console.log(chalk.dim('Run `skill-tree login` to authenticate'));
        return;
    }
    console.log(chalk.green(`Logged in as ${chalk.bold(auth.username)}`));
    if (auth.expiresAt) {
        const expiresAt = new Date(auth.expiresAt);
        const now = new Date();
        const daysRemaining = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysRemaining > 0) {
            console.log(chalk.dim(`Token expires in ${daysRemaining} days`));
        }
        else {
            console.log(chalk.yellow('Token expired - run `skill-tree login` to re-authenticate'));
        }
    }
    console.log(chalk.dim(`Dashboard: https://skill-tree.brain-garden.io/u/${auth.username}`));
}
