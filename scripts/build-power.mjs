// Builds the installable Kiro Power and the MCP server bundle (npm run power:build).
//   power/ (templates, committed) → .cache/power-idea-graveyard/ (installable, this machine's paths)
// Kiro's docs do not say how relative paths in a power's mcp.json resolve, so the generated
// mcp.json points at the bundle with an absolute path. Secrets stay in .env; nothing is written here.
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('.');
const out = resolve('kiro-power');
const bundle = resolve(out, 'server/idea-graveyard-mcp.mjs');

rmSync(out, { recursive: true, force: true });
mkdirSync(resolve(out, 'server'), { recursive: true });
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
writeFileSync(
  resolve(out, 'mcp.json'),
  JSON.stringify(
    {
      $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
      mcpServers: {
        'idea-graveyard': {
          type: 'stdio',
          command: 'node',
          args: [bundle],
          // Where cases, cache and .env live. The server reads CONTACT_EMAIL and the optional Cloudflare keys from that .env.
          env: { IDEA_GRAVEYARD_HOME: root },
          autoApprove: ['list_cases', 'get_case', 'compare_apps', 'trait_quotes', 'complaints', 'market_brief', 'dig_status'],
        },
      },
    },
    null,
    2,
  ),
);
// Desktop apps do not inherit the shell PATH, so the config uses node's absolute path.
const node = process.execPath;
const desktop = { mcpServers: { 'idea-graveyard': { command: node, args: [bundle], env: { IDEA_GRAVEYARD_HOME: root } } } };
console.log(`Power ready: ${out}
MCP bundle: ${bundle}

Kiro (any repo):        Powers → Add Custom Power → Import power from a folder → ${out}
Claude Code (all repos): claude mcp add --scope user idea-graveyard -e IDEA_GRAVEYARD_HOME=${root} -- ${node} ${bundle}
Claude Code (one repo):  run the same line inside that repo with --scope local
Claude Desktop: add this to ~/Library/Application Support/Claude/claude_desktop_config.json (merge with what is there), then restart it:
${JSON.stringify(desktop, null, 2)}`);
