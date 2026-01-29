#!/usr/bin/env node
// ESM wrapper - delegates to compiled or tsx
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distEntry = join(__dirname, '..', 'dist', 'index.js');
const srcEntry = join(__dirname, '..', 'src', 'index.ts');

// Use compiled dist if available, otherwise run via tsx
if (existsSync(distEntry)) {
  await import(distEntry);
} else {
  // Development mode - use tsx
  const { register } = await import('tsx/esm/api');
  register();
  await import(srcEntry);
}
