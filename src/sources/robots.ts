import { hostOf } from '../core/hosts';
import type { SourceContext } from './context';

/**
 * Minimal robots.txt support (REQUIREMENTS R2.1, R22.1b): groups for `*` and for
 * "IdeaGraveyard", Disallow/Allow with longest-match precedence and `*`/`$` wildcards.
 */
export interface RobotsRules {
  allow: string[];
  disallow: string[];
}

export function parseRobots(txt: string, agent = 'ideagraveyard'): RobotsRules {
  const groups: Array<{ agents: string[]; rules: RobotsRules }> = [];
  let current: { agents: string[]; rules: RobotsRules } | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: { allow: [], disallow: [] } };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (key === 'disallow' && value) current.rules.disallow.push(value);
    if (key === 'allow' && value) current.rules.allow.push(value);
  }
  const specific = groups.find((g) => g.agents.some((a) => a !== '*' && agent.includes(a)));
  const star = groups.find((g) => g.agents.includes('*'));
  return (specific ?? star)?.rules ?? { allow: [], disallow: [] };
}

function toRegex(pattern: string): RegExp {
  const anchored = pattern.endsWith('$');
  const body = (anchored ? pattern.slice(0, -1) : pattern).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

export function isAllowed(rules: RobotsRules, path: string): boolean {
  const longest = (list: string[]) => Math.max(-1, ...list.filter((p) => toRegex(p).test(path)).map((p) => p.length));
  const a = longest(rules.allow);
  const d = longest(rules.disallow);
  return d < 0 || a >= d;
}

/** One robots.txt fetch per host per analysis. A missing or unreadable robots.txt allows everything. */
export function createRobotsCache(ctx: SourceContext) {
  const cache = new Map<string, Promise<RobotsRules>>();
  async function load(origin: string): Promise<RobotsRules> {
    try {
      const res = await ctx.fetch(`${origin}/robots.txt`, { headers: { 'User-Agent': ctx.userAgent } });
      if (!res.ok) return { allow: [], disallow: [] };
      return parseRobots((await res.text()).slice(0, 100_000));
    } catch {
      return { allow: [], disallow: [] };
    }
  }
  return async function allowed(url: string): Promise<boolean> {
    const host = hostOf(url);
    if (!host) return false;
    const u = new URL(url);
    if (!cache.has(u.origin)) cache.set(u.origin, load(u.origin));
    return isAllowed(await cache.get(u.origin)!, u.pathname + u.search);
  };
}
