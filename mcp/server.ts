#!/usr/bin/env node
/**
 * Idea Graveyard MCP server (stdio). The coding agent (Kiro, Claude Code, Claude Desktop) brings the
 * model and the user's subscription; this server only brings dated, cited market facts.
 * Author: Alonso Aguilar (https://github.com/aloaguilar20). MIT license.
 * Sources: saved cases, iTunes Search/lookup/reviews/charts (allowed, cached 7 days, paced).
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { answer, fail } from './facts';
import { digStatus, startDig } from './jobs';
import { loadEnv, makeContext } from './runtime';
import { briefTool, compareTool, complaintsTool, getCaseTool, listCasesTool, traitQuotesTool } from './tools-case';
import { getAppTool, getChartTool, getReviewsTool, searchStoreTool } from './tools-live';

const server = new McpServer({ name: 'idea-graveyard', version: '0.1.0' });
const ctx = () => makeContext(loadEnv());
const store = z.string().regex(/^[a-z]{2}$/).default('us').describe('Two-letter App Store country, e.g. us, mx, es, br');
const caseSlug = z.string().regex(/^[a-z0-9-]{1,60}$/).describe('Case slug from list_cases, e.g. "bible-stories-kids"');
const readOnly = { readOnlyHint: true, openWorldHint: false } as const;
const research = { readOnlyHint: true, openWorldHint: true } as const;

/** Tools never throw at the client: an error becomes a readable message. */
const safe = <A,>(fn: (a: A) => Promise<ReturnType<typeof answer>> | ReturnType<typeof answer>) => async (a: A) => {
  try {
    return await fn(a);
  } catch (e) {
    return fail(`Idea Graveyard: ${(e as Error).message}`);
  }
};

server.registerTool('list_cases', { title: 'List saved market cases', description: 'Saved analyses (demos and your local cases) with their date and idea. Start here.', inputSchema: {}, annotations: readOnly }, safe(() => answer(listCasesTool())));

server.registerTool(
  'get_case',
  { title: 'Read a market case', description: 'Headline, App Store niche, your product (if a deck or page was given), suggested moves with their evidence, gaps and edges against the most-rated apps.', inputSchema: { case: caseSlug }, annotations: readOnly },
  safe(({ case: c }) => answer(getCaseTool(c))),
);

server.registerTool(
  'compare_apps',
  { title: 'Compare your product with the listed apps', description: 'One row per same-idea app: ratings per store, prices with where they were seen, model, what it says it offers, ages, unhappy reviews, Apple charts. Your product first.', inputSchema: { case: caseSlug, limit: z.number().int().min(1).max(40).default(15) }, annotations: readOnly },
  safe(({ case: c, limit }) => answer(compareTool(c, limit))),
);

server.registerTool(
  'trait_quotes',
  { title: 'Exact words behind a trait', description: 'The store-description quotes behind a trait such as "devotional", "video", "subscription", "parental", "offline".', inputSchema: { case: caseSlug, trait: z.string().min(2).max(40) }, annotations: readOnly },
  safe(({ case: c, trait }) => answer(traitQuotesTool(c, trait))),
);

server.registerTool(
  'complaints',
  { title: "What competitors' users complain about", description: 'Themes in recent reviews with 3 stars or less (paywall, billing after cancel, bugs, login, accuracy, AI, ads, age fit, audio, offline), with quotes and dates.', inputSchema: { case: caseSlug, theme: z.string().max(40).optional() }, annotations: readOnly },
  safe(({ case: c, theme }) => answer(complaintsTool(c, theme))),
);

server.registerTool(
  'market_brief',
  { title: 'Market brief (markdown)', description: 'The full brief with instructions for a coding agent. Save it in the repository, e.g. docs/market-brief.md.', inputSchema: { case: caseSlug }, annotations: readOnly },
  safe(({ case: c }) => ({ content: [{ type: 'text' as const, text: briefTool(c) }] })),
);

server.registerTool(
  'search_app_store',
  { title: 'Search the App Store', description: 'Apps for a phrase in one country store, in the Search API order, with ratings and update dates. Use phrases parents or users would type.', inputSchema: { phrase: z.string().min(2).max(80), store, limit: z.number().int().min(1).max(50).default(25) }, annotations: research },
  safe(async ({ phrase, store: s, limit }) => answer(await searchStoreTool(ctx(), phrase, s, limit))),
);

server.registerTool(
  'get_app',
  { title: 'Read one app', description: 'Lookup of one app in up to 4 stores: ratings, version, languages, age rating, what its description says it offers (with quotes) and prices it states.', inputSchema: { app_id: z.number().int().positive(), stores: z.array(z.string().regex(/^[a-z]{2}$/)).min(1).max(4).default(['us']) }, annotations: research },
  safe(async ({ app_id, stores }) => answer(await getAppTool(ctx(), app_id, stores))),
);

server.registerTool(
  'get_reviews',
  { title: 'Read recent reviews', description: 'Most recent reviews of one app in one store (up to 5 pages of 50), with themes and a count per app version. Filter by stars or a word.', inputSchema: { app_id: z.number().int().positive(), store, pages: z.number().int().min(1).max(5).default(2), max_stars: z.number().int().min(1).max(5).default(5), contains: z.string().max(40).optional() }, annotations: research },
  safe(async ({ app_id, store: s, pages, max_stars, contains }) => answer(await getReviewsTool(ctx(), { appId: app_id, store: s, pages, maxStars: max_stars, contains }))),
);

server.registerTool(
  'get_chart',
  { title: "Apple's top charts", description: 'Top grossing, top free or top paid for a genre in one store (Books 6018, Education 6017, Entertainment 6016, Lifestyle 6012, Games 6014). Optionally say where given app ids rank.', inputSchema: { store, genre_id: z.string().regex(/^\d{4,5}$/), list: z.enum(['topgrossingapplications', 'topfreeapplications', 'toppaidapplications']).default('topgrossingapplications'), find_app_ids: z.array(z.number().int().positive()).max(20).default([]) }, annotations: research },
  safe(async ({ store: s, genre_id, list, find_app_ids }) => answer(await getChartTool(ctx(), s, genre_id, list, find_app_ids))),
);

server.registerTool(
  'dig',
  { title: 'Run a new market analysis', description: 'Starts a full analysis (3 to 7 minutes) and returns a job id; poll dig_status. Optional pitch deck (PDF, PPTX, DOCX path on this machine) to compare your product. The case is saved locally, never published.', inputSchema: { idea: z.string().min(3).max(200), case: caseSlug, deck_path: z.string().max(500).optional(), apps: z.boolean().default(true), terms: z.array(z.string().min(2).max(60)).max(6).optional() }, annotations: research },
  safe(({ idea, case: c, deck_path, apps, terms }) => {
    const job = startDig({ idea, slug: c, deckPath: deck_path, apps, terms });
    return answer({ summary: `Started. Poll dig_status("${job}") every 30 to 60 seconds.`, facts: [{ id: `job:${job}`, source: 'Idea Graveyard', date: new Date().toISOString().slice(0, 10), job }] });
  }),
);

server.registerTool(
  'dig_status',
  { title: 'Check a running analysis', description: 'Progress of a dig job; when done, the case name to open with get_case.', inputSchema: { job: z.string().min(5).max(120) }, annotations: readOnly },
  safe(({ job }) => {
    const s = digStatus(job);
    return s ? { content: [{ type: 'text' as const, text: JSON.stringify(s) }] } : fail('Unknown job (jobs live only while this server runs).');
  }),
);

await server.connect(new StdioServerTransport());
