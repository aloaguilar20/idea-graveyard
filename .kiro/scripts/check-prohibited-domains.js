#!/usr/bin/env node
/**
 * PreToolUse hook: block requests to prohibited data sources.
 *
 * Kiro sends the tool call as JSON on stdin. We don't depend on its exact
 * shape: we look for every http(s) URL inside the tool input and compare the
 * hostname against the list below (exact domain or subdomain).
 *
 * Exit codes: 0 = allow, 2 = block (stderr is shown to the agent).
 * Any internal error allows the call, so a bug here never locks the agent out.
 *
 * Why each domain is blocked: docs/REQUIREMENTS.md section 8.
 */

const PROHIBITED = [
  { domain: 'devpost.com', reason: 'Devpost terms forbid data extraction, and Devpost administers the hackathon' },
  { domain: 'producthunt.com', reason: 'Product Hunt website scraping is not allowed; only the official API with permission', allowHosts: ['api.producthunt.com'] },
  { domain: 'reddit.com', reason: 'Reddit API terms are restrictive' },
  { domain: 'redd.it', reason: 'Reddit API terms are restrictive' },
  { domain: 'twitter.com', reason: 'X/Twitter API is expensive and restricted' },
  { domain: 'x.com', reason: 'X/Twitter API is expensive and restricted' },
  { domain: 'apps.apple.com', reason: 'Apple website terms forbid page-scraping; use the iTunes Search API (itunes.apple.com) instead' },
  { domain: 'play.google.com', reason: 'Google Play pages excluded until their terms are reviewed' },
];

const URL_PATTERN = /https?:\/\/[^\s'"`<>()\\]+/gi;

function findViolation(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  for (const rule of PROHIBITED) {
    if (rule.allowHosts?.includes(host)) continue;
    if (host === rule.domain || host.endsWith(`.${rule.domain}`)) return rule;
  }
  return null;
}

/** The part of the payload that describes the tool input, or the whole payload. */
function toolInputText(raw) {
  try {
    const ctx = JSON.parse(raw);
    const input = ctx.tool_input ?? ctx.toolInput ?? ctx.tool?.arguments ?? ctx.tool?.input ?? ctx.arguments ?? ctx;
    return JSON.stringify(input);
  } catch {
    return raw;
  }
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

async function main() {
  try {
    // Split nested URLs (e.g. web.archive.org/web/2024/https://devpost.com/...) so each one is checked.
    const text = toolInputText(await readStdin()).replace(/https?:\/\//gi, ' $&');
    for (const match of text.matchAll(URL_PATTERN)) {
      let hostname;
      try {
        hostname = new URL(match[0]).hostname;
      } catch {
        continue;
      }
      const rule = findViolation(hostname);
      if (rule) {
        console.error(
          `Blocked: ${hostname} is a prohibited data source. ${rule.reason}. ` +
            'See docs/REQUIREMENTS.md section 8. Do not retry this call.',
        );
        process.exit(2);
      }
    }
    process.exit(0);
  } catch (error) {
    console.error(`Prohibited-domain hook error (allowing): ${error.message}`);
    process.exit(0);
  }
}

main();
