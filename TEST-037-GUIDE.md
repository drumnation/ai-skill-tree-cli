# Checkpoint 037 Testing Guide

## Prerequisites
- Backend API running at http://localhost:3001
- SQLite database initialized

## Step-by-Step Testing

### 1. Create Test User
```bash
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "avatarUrl": "https://avatar.example.com/test.jpg"
  }'
```

Expected response:
```json
{
  "id": 1,
  "username": "testuser",
  "email": "test@example.com",
  "createdAt": "2026-01-29T..."
}
```

### 2. Generate One-Time Token
```bash
curl -X POST http://localhost:3001/api/auth/create-token \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1
  }'
```

Expected response:
```json
{
  "token": "sk_abc123xyz...",
  "expiresAt": "2026-01-29T..."
}
```

### 3. Test CLI Login
```bash
cd /Users/dmieloch/Dev/apps/skill-tree-cli
export SKILL_TREE_API=http://localhost:3001/api

# Login with the token from step 2
tsx src/index.ts login --token sk_abc123xyz...
```

Expected output:
```
✔ Authenticated as testuser
  Token saved to ~/.skill-tree/auth.json
```

### 4. Verify Authentication
```bash
tsx src/index.ts whoami
```

Expected output:
```
Logged in as testuser
Token expires in X days
Dashboard: https://skill-tree.brain-garden.io/u/testuser
```

### 5. Test Sync (Full Flow)
```bash
tsx src/index.ts sync
```

Expected output:
```
🔍 Scanning harness...

✔ Found X skills in ~/.claude/skills/
✔ Found Y agents in ~/.claude/agents/
✔ Found Z MCP servers

🏥 Running health checks...

✔ Tier 1: X healthy, Y issues
✔ Tier 2: X/Y tests passing

─────────────────────────────────────────
  ● Healthy: X  ● Degraded: Y  ● Unhealthy: Z
─────────────────────────────────────────

✔ Synced to dashboard

✨ Sync complete!

  Dashboard: https://skill-tree.brain-garden.io/u/testuser
  Skills: X | Agents: Y | MCP: Z
```

### 6. Verify Sync Timestamp
```bash
tsx src/index.ts status
```

Should now show:
```
🌳 AI Harness Status

  User: testuser
  Dashboard: https://skill-tree.brain-garden.io/u/testuser
  Last sync: just now  ← THIS IS NEW!
```

### 7. Verify Backend Received Data
```bash
curl -X GET http://localhost:3001/api/harness/testuser | jq '.'
```

Expected response:
```json
{
  "username": "testuser",
  "skills": [...],
  "agents": [...],
  "mcpServers": [...],
  "health": [...],
  "syncedAt": "2026-01-29T..."
}
```

## Success Criteria

- ✅ Token exchange works (step 3)
- ✅ Token saved to ~/.skill-tree/auth.json
- ✅ Whoami shows correct username (step 4)
- ✅ Sync scans harness and uploads data (step 5)
- ✅ Status shows last sync time (step 6)
- ✅ Backend has harness data (step 7)

## Troubleshooting

### "Token expired" on login
- Token may have been used already (one-time use)
- Generate a new token (repeat step 2)

### "Cannot reach server"
- Verify backend is running: `curl http://localhost:3001/api/auth/exchange`
- Check SKILL_TREE_API environment variable

### Sync fails with 401
- Token may be expired
- Re-run login command

### No skills found
- Check ~/.claude/skills/ directory exists
- Verify scanner is looking in correct location
