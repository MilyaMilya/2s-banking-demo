import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Imported first so later modules see these settings. Variables already set in the shell take precedence.
const file = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);
