// Builds the installable Kiro Power (npm run power:build).
//   power/ (templates, committed) → idea-graveyard-power/ (committed, portable: Kiro can import it from the GitHub URL)
//   --link writes idea-graveyard-power-dev/ instead (gitignored: it holds this machine's paths)
//
// Portable by default: Kiro's Agent Plugins loader (checked in Kiro's extension, Nov 9) expands
// ${PLUGIN_ROOT} in args, runs the server with cwd = the installed power, and passes PLUGIN_DATA,
// a data folder per power. It only accepts type, command, args, env and cwd per server: any other
// field (e.g. autoApprove) makes Kiro skip the server silently.
//
//   npm run power:build              portable: cases and cache in PLUGIN_DATA, demos bundled
//   npm run power:build -- --link    dev: also read this repo (private cases, .env with Cloudflare keys)
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const link = process.argv.includes('--link');
const root = resolve('.');
const out = resolve(link ? 'idea-graveyard-power-dev' : 'idea-graveyard-power');
const bundle = resolve(out, 'server/idea-graveyard-mcp.mjs');

rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, 'server/cases'), { recursive: true });
await build({
  entryPoints: ['mcp/server.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: bundle,
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: 'warning',
});
cpSync('power/plugin.json', resolve(out, 'plugin.json'));
cpSync('power/skills', resolve(out, 'skills'), { recursive: true });

// Only committed demos go in the power: private cases (gitignored) never leave this machine.
const tracked = execFileSync('git', ['ls-files', 'public/demo'], { encoding: 'utf8' }).split('\n').filter((f) => /\/[a-z0-9-]+\.json$/.test(f) && !f.endsWith('.report.json') && !f.endsWith('/index.json'));
for (const f of tracked) cpSync(f, resolve(out, 'server/cases', f.split('/').pop()));

const server = { type: 'stdio', command: 'node', args: ['${PLUGIN_ROOT}/server/idea-graveyard-mcp.mjs'], ...(link ? { env: { IDEA_GRAVEYARD_HOME: root } } : {}) };
const ALLOWED = new Set(['type', 'command', 'args', 'env', 'cwd']);
for (const k of Object.keys(server)) if (!ALLOWED.has(k)) throw new Error(`Kiro would skip the server: field "${k}" is not allowed`);
writeFileSync(resolve(out, 'mcp.json'), JSON.stringify({ $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json', mcpServers: { 'idea-graveyard': server } }, null, 2) + '\n');

const node = process.execPath;
const desktop = { mcpServers: { 'idea-graveyard': { command: node, args: [bundle], env: { IDEA_GRAVEYARD_HOME: root } } } };
console.log(`Power ready (${link ? 'linked to this repo' : 'portable'}): ${out}  · ${tracked.length} demo cases bundled

Kiro (any repo):         Powers → Add Custom Power → Import power from a folder → ${out}
Claude Code (all repos): claude mcp add --scope user idea-graveyard -e IDEA_GRAVEYARD_HOME=${root} -- ${node} ${bundle}
Claude Code (one repo):  run the same line inside that repo with --scope local
Claude Desktop: add this to ~/Library/Application Support/Claude/claude_desktop_config.json (merge with what is there), then restart it:
${JSON.stringify(desktop, null, 2)}`);
