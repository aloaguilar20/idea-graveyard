/**
 * Live smoke test of the MCP server, as a client sees it (stdio): list tools, then call each kind.
 *   npx tsx scripts/mcp-smoke.ts [command args...]   (default: the bundled server)
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const DIG = process.argv.includes('--dig');
// --portable <installed power folder>: run it the way Kiro does (cwd = power, PLUGIN_ROOT, PLUGIN_DATA, no repo).
const pi = process.argv.indexOf('--portable');
const portable = pi > 0 ? process.argv[pi + 1] : undefined;
const rest = process.argv.slice(2).filter((a, i, all) => a !== '--dig' && a !== '--portable' && all[i - 1] !== '--portable');
const client = new Client({ name: 'smoke', version: '0.0.1' });
if (portable) {
  const env: Record<string, string> = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', PLUGIN_ROOT: portable, PLUGIN_DATA: `${portable}-data` };
  await client.connect(new StdioClientTransport({ command: 'node', args: [`${portable}/server/idea-graveyard-mcp.mjs`], cwd: portable, env }));
} else {
  const [command, ...args] = rest.length ? rest : ['node', `${process.cwd()}/idea-graveyard-power/server/idea-graveyard-mcp.mjs`];
  await client.connect(new StdioClientTransport({ command, args, cwd: '/tmp', env: { ...process.env, IDEA_GRAVEYARD_HOME: process.cwd() } as Record<string, string> }));
}

const { tools } = await client.listTools();
console.log(`tools (${tools.length}): ${tools.map((t) => t.name).join(', ')}`);

// Unexpected outcomes; the run exits 1 if any (list_cases failed on Nov 9 and the run still exited 0).
const failures: string[] = [];

async function call(name: string, args: Record<string, unknown>, expectError = false) {
  const t0 = Date.now();
  const r = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: Array<{ text?: string }> };
  const text = r.content[0]?.text ?? '';
  let shown = text.slice(0, 300);
  try {
    const j = JSON.parse(text) as { summary?: string; facts?: Array<{ id: string }>; state?: string; stage?: string };
    shown = j.state ? `${j.state} · ${j.stage}` : `${j.summary} · ${j.facts?.length ?? 0} facts · first id ${j.facts?.[0]?.id ?? '-'}`;
  } catch {
    /* markdown */
  }
  console.log(`${r.isError ? 'ERROR ' : ''}${name} (${Date.now() - t0} ms): ${shown.replace(/\s+/g, ' ')}`);
  if (Boolean(r.isError) !== expectError) failures.push(`${name} ${expectError ? 'should have failed' : 'failed'}: ${text.slice(0, 200)}`);
  return text;
}

await call('list_cases', {});
await call('get_case', { case: 'biblicuentos' });
await call('get_peers', { case: 'ai-bedtime-stories', status: 'gone', limit: 5 });
await call('get_peers', { case: 'biblicuentos' });
await call('get_growth', { case: 'biblicuentos' });
await call('compare_apps', { case: 'biblicuentos', limit: 5 });
await call('trait_quotes', { case: 'biblicuentos', trait: 'devotional' });
await call('complaints', { case: 'biblicuentos', theme: 'paywall' });
await call('market_brief', { case: 'biblicuentos' });
await call('search_app_store', { phrase: 'biblia para niños', store: 'mx', limit: 5 });
await call('get_app', { app_id: 705286113, stores: ['us', 'mx'] });
await call('get_reviews', { app_id: 705286113, store: 'us', pages: 2, max_stars: 3, contains: 'pay' });
await call('get_chart', { store: 'us', genre_id: '6016', list: 'topgrossingapplications', find_app_ids: [705286113] });
await call('get_case', { case: 'does-not-exist' }, true);
if (DIG) {
  // The job mechanism end to end: start, poll, open the saved case.
  const started = JSON.parse(await call('dig', { idea: 'Privacy-friendly web analytics', case: 'smoke-analytics', apps: false, terms: ['privacy analytics', 'web analytics'] })) as { facts: Array<{ job: string }> };
  const job = started.facts[0].job;
  for (;;) {
    await new Promise((r) => setTimeout(r, 20_000));
    const s = JSON.parse(await call('dig_status', { job })) as { state: string };
    if (s.state !== 'running') break;
  }
  await call('get_case', { case: 'smoke-analytics' });
}
await client.close();
if (failures.length) {
  console.error(`\nFAILED (${failures.length}):\n${failures.join('\n')}`);
  process.exit(1);
}
console.log('\nAll tool calls behaved as expected.');
