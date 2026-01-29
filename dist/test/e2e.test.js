/**
 * E2E Tests - Full User Flow Without Website
 *
 * Tests the complete journey:
 * 1. New user gets a token
 * 2. CLI authenticates with token
 * 3. CLI scans harness (mocked)
 * 4. CLI syncs to API
 * 5. API receives and processes data
 *
 * Runs entirely in-process with mock API server.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer } from 'http';
import { writeFileSync, mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
// Test fixtures
const TEST_DIR = join(tmpdir(), 'skill-tree-e2e-' + Date.now());
const TEST_CLAUDE_DIR = join(TEST_DIR, '.claude');
const TEST_AUTH_DIR = join(TEST_DIR, '.skill-tree');
// Mock API state
let apiCalls = [];
let mockUsers = {};
// Mock API server
let server;
let serverPort;
describe('E2E: Full User Journey', () => {
    beforeAll(async () => {
        // Create test directories
        mkdirSync(TEST_CLAUDE_DIR, { recursive: true });
        mkdirSync(join(TEST_CLAUDE_DIR, 'skills'), { recursive: true });
        mkdirSync(join(TEST_CLAUDE_DIR, 'agents'), { recursive: true });
        mkdirSync(TEST_AUTH_DIR, { recursive: true });
        // Create mock skill files
        const testSkillDir = join(TEST_CLAUDE_DIR, 'skills', 'test-skill');
        mkdirSync(testSkillDir, { recursive: true });
        writeFileSync(join(testSkillDir, 'SKILL.md'), `---
name: test-skill
description: A test skill for E2E testing
category: testing
tier: 1
resources:
  tokenBurn: -10
  cortexEfficiency: 20
  stability: 4
---

# Test Skill

This is a test skill created for E2E testing.
`);
        // Create mock MCP servers config
        writeFileSync(join(TEST_CLAUDE_DIR, 'mcp-servers.json'), JSON.stringify({
            mcpServers: {
                'test-mcp': {
                    command: 'echo',
                    args: ['test'],
                    description: 'Test MCP server',
                },
            },
        }));
        // Start mock API server
        server = createServer(handleMockAPI);
        await new Promise((resolve) => {
            server.listen(0, () => {
                const addr = server.address();
                serverPort = typeof addr === 'object' && addr ? addr.port : 9999;
                console.log(`Mock API running on port ${serverPort}`);
                resolve();
            });
        });
    });
    afterAll(() => {
        server?.close();
        if (existsSync(TEST_DIR)) {
            rmSync(TEST_DIR, { recursive: true, force: true });
        }
    });
    it('Step 1: Generate one-time token for new user', () => {
        // Simulate what the website does when user clicks "Connect Harness"
        const userId = 'test-user-' + Date.now();
        const oneTimeToken = 'sk_' + Math.random().toString(36).substring(2, 15);
        mockUsers[oneTimeToken] = { token: oneTimeToken };
        expect(oneTimeToken).toMatch(/^sk_/);
        console.log(`✓ Generated token for user: ${oneTimeToken}`);
    });
    it('Step 2: CLI authenticates with one-time token', async () => {
        const oneTimeToken = Object.keys(mockUsers)[0];
        // Call auth exchange endpoint
        const response = await fetch(`http://localhost:${serverPort}/api/auth/exchange`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ oneTimeToken }),
        });
        expect(response.ok).toBe(true);
        const data = await response.json();
        expect(data.accessToken).toMatch(/^at_/);
        expect(data.username).toBeDefined();
        // Save token (simulating what CLI does)
        writeFileSync(join(TEST_AUTH_DIR, 'auth.json'), JSON.stringify({
            accessToken: data.accessToken,
            username: data.username,
            expiresAt: data.expiresAt,
        }));
        console.log(`✓ Authenticated as: ${data.username}`);
    });
    it('Step 3: CLI scans harness and finds skills', async () => {
        // Simulate what the scanner does
        const skillsDir = join(TEST_CLAUDE_DIR, 'skills');
        const skills = [];
        const entries = existsSync(skillsDir) ? require('fs').readdirSync(skillsDir) : [];
        for (const entry of entries) {
            const skillFile = join(skillsDir, entry, 'SKILL.md');
            if (existsSync(skillFile)) {
                const content = readFileSync(skillFile, 'utf-8');
                const nameMatch = content.match(/name:\s*(.+)/);
                const descMatch = content.match(/description:\s*(.+)/);
                skills.push({
                    id: entry,
                    name: nameMatch?.[1] || entry,
                    description: descMatch?.[1] || 'No description',
                    category: 'testing',
                    tier: 1,
                    resources: { tokenBurn: -10, cortexEfficiency: 20, stability: 4 },
                });
            }
        }
        expect(skills.length).toBeGreaterThan(0);
        console.log(`✓ Found ${skills.length} skills in harness`);
        // Store for next step
        globalThis.scannedSkills = skills;
    });
    it('Step 4: CLI syncs harness data to API', async () => {
        const authData = JSON.parse(readFileSync(join(TEST_AUTH_DIR, 'auth.json'), 'utf-8'));
        const skills = globalThis.scannedSkills || [];
        const response = await fetch(`http://localhost:${serverPort}/api/sync`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authData.accessToken}`,
            },
            body: JSON.stringify({
                skills,
                agents: [],
                mcpServers: [{ name: 'test-mcp', description: 'Test MCP' }],
                config: { hasClaudeMd: false },
                health: skills.map((s) => ({
                    skillId: s.id,
                    status: 'healthy',
                    tier1: { passed: true, latency: 50 },
                })),
                syncedAt: new Date().toISOString(),
            }),
        });
        expect(response.ok).toBe(true);
        const data = await response.json();
        expect(data.success).toBe(true);
        expect(data.received.skills).toBe(skills.length);
        console.log(`✓ Synced ${data.received.skills} skills to API`);
        console.log(`  Token burn: ${data.stats.tokenBurn}%`);
        console.log(`  Health: ${data.stats.health.healthy} healthy`);
    });
    it('Step 5: API correctly processed harness data', () => {
        // Verify API received and stored the data
        const syncCall = apiCalls.find((c) => c.endpoint === '/api/sync');
        expect(syncCall).toBeDefined();
        const body = syncCall?.body;
        expect(body.skills).toBeDefined();
        expect(body.skills.length).toBeGreaterThan(0);
        expect(body.skills[0].resources.tokenBurn).toBe(-10);
        console.log(`✓ API correctly received harness with resources`);
    });
    it('Step 6: Full flow works - new user to synced harness', async () => {
        // This test runs the entire flow as a single operation
        const newUserId = 'complete-flow-user';
        const newToken = 'sk_complete_' + Date.now();
        // 1. Generate token
        mockUsers[newToken] = { token: newToken };
        // 2. Exchange for access token
        const authRes = await fetch(`http://localhost:${serverPort}/api/auth/exchange`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ oneTimeToken: newToken }),
        });
        const authData = await authRes.json();
        // 3. Sync harness
        const syncRes = await fetch(`http://localhost:${serverPort}/api/sync`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authData.accessToken}`,
            },
            body: JSON.stringify({
                skills: [
                    {
                        id: 'cerebras-acceleration',
                        name: 'Cerebras Acceleration',
                        resources: { tokenBurn: -65, cortexEfficiency: 20, stability: 4 },
                    },
                    {
                        id: 'session-handoffs',
                        name: 'Session Handoffs',
                        resources: { tokenBurn: -30, cortexEfficiency: 35, stability: 4 },
                    },
                ],
                agents: [{ id: 'test-agent', name: 'Test Agent' }],
                mcpServers: [],
                health: [
                    { skillId: 'cerebras-acceleration', status: 'healthy' },
                    { skillId: 'session-handoffs', status: 'healthy' },
                ],
                syncedAt: new Date().toISOString(),
            }),
        });
        const syncData = await syncRes.json();
        expect(syncData.success).toBe(true);
        expect(syncData.received.skills).toBe(2);
        expect(syncData.stats.tokenBurn).toBe(-95); // -65 + -30
        console.log(`\n✅ COMPLETE FLOW SUCCESSFUL`);
        console.log(`   User: ${authData.username}`);
        console.log(`   Skills: ${syncData.received.skills}`);
        console.log(`   Token Economy: ${syncData.stats.tokenBurn}%`);
    });
});
// Mock API handler
function handleMockAPI(req, res) {
    let body = '';
    req.on('data', (chunk) => {
        body += chunk;
    });
    req.on('end', () => {
        const parsedBody = body ? JSON.parse(body) : {};
        apiCalls.push({ endpoint: req.url || '', body: parsedBody });
        res.setHeader('Content-Type', 'application/json');
        // Route handling
        if (req.url === '/api/auth/exchange' && req.method === 'POST') {
            const { oneTimeToken } = parsedBody;
            if (!oneTimeToken?.startsWith('sk_')) {
                res.statusCode = 401;
                res.end(JSON.stringify({ message: 'Invalid token' }));
                return;
            }
            res.end(JSON.stringify({
                accessToken: 'at_' + Math.random().toString(36).substring(2, 20),
                username: 'test-user',
                expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            }));
        }
        else if (req.url === '/api/sync' && req.method === 'POST') {
            const auth = req.headers.authorization;
            if (!auth?.startsWith('Bearer at_')) {
                res.statusCode = 401;
                res.end(JSON.stringify({ message: 'Unauthorized' }));
                return;
            }
            const { skills = [], agents = [], mcpServers = [], health = [] } = parsedBody;
            const totalTokenBurn = skills.reduce((sum, s) => sum + (s.resources?.tokenBurn || 0), 0);
            res.end(JSON.stringify({
                success: true,
                received: {
                    skills: skills.length,
                    agents: agents.length,
                    mcpServers: mcpServers.length,
                },
                stats: {
                    tokenBurn: totalTokenBurn,
                    cortexEfficiency: 50,
                    health: {
                        healthy: health.filter((h) => h.status === 'healthy').length,
                        degraded: health.filter((h) => h.status === 'degraded').length,
                        unhealthy: health.filter((h) => h.status === 'unhealthy').length,
                    },
                },
            }));
        }
        else {
            res.statusCode = 404;
            res.end(JSON.stringify({ message: 'Not found' }));
        }
    });
}
