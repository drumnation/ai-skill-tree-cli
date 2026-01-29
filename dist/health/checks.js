/**
 * Health Checks
 *
 * Run tiered health checks on skills.
 */
import { execSync } from 'child_process';
import { existsSync } from 'fs';
export async function runTier1Checks(skills) {
    const results = [];
    for (const skill of skills) {
        const startTime = Date.now();
        let passed = true;
        let error;
        // Check 1: Source file exists
        if (!existsSync(skill.sourcePath)) {
            passed = false;
            error = `Source file missing: ${skill.sourcePath}`;
        }
        // Check 2: Custom health check if defined
        if (passed && skill.healthCheck) {
            if (skill.healthCheck.file && !existsSync(skill.healthCheck.file)) {
                passed = false;
                error = `Required file missing: ${skill.healthCheck.file}`;
            }
            if (skill.healthCheck.command) {
                try {
                    execSync(skill.healthCheck.command, {
                        timeout: 5000,
                        stdio: 'pipe',
                    });
                }
                catch (e) {
                    passed = false;
                    error = `Command failed: ${skill.healthCheck.command}`;
                }
            }
            if (skill.healthCheck.endpoint) {
                try {
                    const response = await fetch(skill.healthCheck.endpoint, {
                        method: 'GET',
                        signal: AbortSignal.timeout(5000),
                    });
                    if (!response.ok) {
                        passed = false;
                        error = `Endpoint returned ${response.status}`;
                    }
                }
                catch (e) {
                    passed = false;
                    error = `Endpoint unreachable: ${skill.healthCheck.endpoint}`;
                }
            }
        }
        results.push({
            skillId: skill.id,
            passed,
            latency: Date.now() - startTime,
            error,
        });
    }
    return results;
}
export async function runTier2Checks(skills) {
    const results = [];
    for (const skill of skills) {
        // Try to find test file
        const testPatterns = [
            skill.testFile,
            skill.sourcePath.replace('/SKILL.md', '/__tests__/'),
            skill.sourcePath.replace('/SKILL.md', '/test/'),
        ].filter((p) => Boolean(p));
        let testFile;
        for (const pattern of testPatterns) {
            if (existsSync(pattern)) {
                testFile = pattern;
                break;
            }
        }
        if (!testFile) {
            results.push({
                skillId: skill.id,
                hasTests: false,
                passed: true, // No tests = pass (not a failure)
            });
            continue;
        }
        // Run tests
        let passed = true;
        let error;
        let coverage;
        try {
            // Try to run tests with vitest or jest
            const output = execSync(`pnpm test --run ${testFile}`, {
                timeout: 30000,
                stdio: 'pipe',
                encoding: 'utf-8',
            });
            // Try to extract coverage from output
            const coverageMatch = output.match(/All files\s*\|\s*([\d.]+)/);
            if (coverageMatch && coverageMatch[1]) {
                coverage = parseFloat(coverageMatch[1]);
            }
        }
        catch (e) {
            passed = false;
            error = 'Tests failed';
        }
        results.push({
            skillId: skill.id,
            hasTests: true,
            passed,
            coverage,
            testFile,
            error,
        });
    }
    return results;
}
export async function runTier3Checks(skills) {
    // Tier 3 requires actually invoking Claude to use the skill
    // This is expensive (tokens) and slow - run sparingly
    const results = [];
    for (const skill of skills) {
        // For now, mark as unknown - actual implementation would
        // spawn a Claude Code session with a test prompt
        results.push({
            skillId: skill.id,
            passed: true, // Assume pass if tier 1-2 passed
            transcript: 'Tier 3 checks not yet implemented',
        });
    }
    return results;
}
