#!/usr/bin/env node
/**
 * Idea Graveyard MCP server (stdio). The coding agent (Kiro, Claude Code, Claude Desktop) brings the
 * model and the user's subscription; this server only brings dated, cited market facts.
 * Author: Alonso Aguilar (https://github.com/aloaguilar20). MIT license.
 * Sources: saved cases; live tools read iTunes Search/lookup/reviews/charts (allowed, cached 7 days, paced).
 * dig also reads Show HN, GitHub, Wayback, DNS/HTTP, the product's site, and with keys YouTube,
 * Podcast Index and Google Ads Transparency.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { answer, fail } from './facts';
import { digStatus, startDig } from './jobs';
import { loadEnv, makeContext } from './runtime';
import { briefTool, compareTool, complaintsTool, getCaseTool, growthTool, listCasesTool, peersTool, traitQuotesTool } from './tools-case';
import { getAppTool, getChartTool, getReviewsTool, searchStoreTool } from './tools-live';

const server = new McpServer({ name: 'idea-graveyard', version: '0.2.0' });
const ctx = () => makeContext(loadEnv());
const store = z.string().regex(/^[a-z]{2}$/).default('us').describe('Two-letter App Store country, e.g. us, mx, es, br');
const caseSlug = z.string().regex(/^[a-z0-9-]{1,60}$/).describe('Case slug from list_cases, e.g. "biblicuentos"');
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
  { title: 'Read a market case', description: 'Headline, App Store niche, your product (from your site, deck or page: promise, audience, plans, platforms), the competitors you named and the apps they matched, suggested moves with their evidence, gaps and edges against the most-rated apps, traits the living products share (playbook, with the products behind each), and YouTube channels that cover the top apps.', inputSchema: { case: caseSlug }, annotations: readOnly },
  safe(({ case: c }) => answer(getCaseTool(c))),
);

server.registerTool(
  'get_peers',
  { title: 'Who tried this before, and what happened', description: 'The graveyard: each product with the same idea, its status (active, inactive, closed, unknown), the rule that decided it and the dated evidence behind it (Wayback captures, GitHub, Show HN, DNS/HTTP checks, App Store versions), the closure date range, the last live capture, and similar ideas launched later. Filter by status ("gone" = closed or inactive).', inputSchema: { case: caseSlug, status: z.enum(['active', 'inactive', 'closed', 'acquired', 'unknown', 'gone']).optional(), include_other_ideas: z.boolean().default(false).describe('Also list adjacent and unrelated products found by the search'), limit: z.number().int().min(1).max(100).default(25) }, annotations: readOnly },
  safe(({ case: c, status, include_other_ideas, limit }) => answer(peersTool(c, { status, all: include_other_ideas, limit }))),
);

server.registerTool(
  'get_growth',
  { title: 'How the top products grow', description: 'Pace per top product (written App Store reviews for apps, Hacker News stories linking to the site for web products; last 3 months against the 6 before), and the dated promotion signals seen near it: ad tags on their sites and since when, campaign pages, Google Ads, YouTube videos and creators, podcast episodes. Observed habits, not causes.', inputSchema: { case: caseSlug }, annotations: readOnly },
  safe(({ case: c }) => answer(growthTool(c))),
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
  { title: 'Run a new market analysis', description: 'Starts a full analysis and returns a job id; poll dig_status. 3 to 7 minutes; growth signals add 3 to 6 more. To compare your product, give its site (url) and/or a pitch deck (PDF, PPTX, DOCX path on this machine). Competitors you name (a site such as cursor.com, or a name) are always counted; with apps: false, give developer tools and web products their sites. The case is saved locally, never published.', inputSchema: { idea: z.string().min(3).max(200).describe('What it is, the way users search for it; no brand names'), case: caseSlug, url: z.string().url().max(300).optional().describe("Your product's site"), deck_path: z.string().max(500).optional(), competitors: z.array(z.string().min(2).max(60)).max(5).optional().describe('Competitor names you already know'), stores: z.array(z.string().regex(/^[a-z]{2}$/)).max(6).optional().describe('App Store countries; default us, mx, es, br'), apps: z.boolean().default(true), growth: z.boolean().default(true).describe('How the top products grow: review pace (apps) or Hacker News links per month (sites), plus dated ad tags; YouTube, podcasts and Google Ads need keys in .env'), terms: z.array(z.string().min(2).max(60)).max(6).optional() }, annotations: research },
  safe(({ idea, case: c, url, deck_path, competitors, stores, apps, growth, terms }) => {
    const job = startDig({ idea, slug: c, url, deckPath: deck_path, competitors, stores, apps, growth, terms });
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
