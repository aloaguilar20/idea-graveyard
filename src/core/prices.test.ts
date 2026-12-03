import { describe, expect, it } from 'vitest';
import { parseRobots, isAllowed } from '../sources/robots';
import { summarizePrices } from './prices';

// Price formats seen on real peer pages during validation (docs/demo-validation.md §2, §3b).
describe('summarizePrices on real-world formats', () => {
  const cases: Array<[string, string, number | undefined, string | undefined, string]> = [
    ['storybooks.app', 'Unlimited stories $4.99 / mo cancel anytime', 4.99, 'month', 'subscription'],
    ['fantasaur.com', 'Free $0 forever. Premium $4.95 / mo', 4.95, 'month', 'freemium'],
    ['faithfulkids.app', 'Monthly $ 12.99 /mo or Yearly $ 97 /year. Start your 7-day free trial', 12.99, 'month', 'free_trial'],
    ['bedtimebiblekids.com', 'Weekly $3.99 a week · Annual $39.99 a year', 3.99, 'week', 'subscription'],
    ['openstatus.dev', 'Hobby $0/mo Starter $30/mo per user / month', 30, 'month', 'freemium'],
    // A $0 plan beats trial words elsewhere on the page (regression: kiro.dev read as a free trial, Nov 14).
    ['kiro.dev', 'If you upgrade to Pro, you get the rest of the month free, plus 500 trial credits to use within 12 months. KIRO FREE $0 per month 50 credits Open-weight models. You can upgrade to paid tiers ranging from Pro ($20/month), Pro+ ($40/month)', 20, 'month', 'freemium'],
    // Spanish periods, and other apps' prices said on the page to compare ("$40 y $70 al año" was taken as ours, Nov 11).
    ['biblicuentos.com', 'Mensual $4.99 al mes Prueba gratis por 7 días Anual $19.99 al año De por vida $49 un solo pago. Otras apps de historias bíblicas cobran entre $40 y $70 al año.', 4.99, 'month', 'free_trial'],
    ['trydreamtime.com', 'A year of stories for £10', 10, undefined, 'paid'],
    ['EU format', 'Pro 9,99 € pro Monat', 9.99, undefined, 'paid'],
  ];
  it.each(cases)('%s', (_name, text, amount, period, model) => {
    const s = summarizePrices(text);
    expect(s.entry?.amount).toBe(amount);
    expect(s.entry?.period).toBe(period);
    expect(s.model).toBe(model);
    expect(text).toContain(s.entry!.quote.slice(0, 10));
  });

  // Regressions from the live run of 2026-11-08 (quotes as extracted from the pages).
  it.each([
    ['fantasaur.com: currency code before the period', 'Read a story 7 days free, then $4.95 USD/month. Payment method required', 4.95, 'month', 'free_trial'],
    ['trydreamtime.com: spaced decimals', 'Dreamtime Family £ 9 . 99 / month Billed through the App Store. Founding Member £ 7 / month', 7, 'month', 'subscription'],
    ['oscarstories.com: the per-month figure of a yearly plan is not a monthly plan', 'Oscar Premium $49 / year $4.08 / month — 2 months free vs monthly. Starter 10 coins $4.99 $0.50 / story', 49, 'year', 'subscription'],
    ['bedtimefable.ai (last capture): "only once" is a one-time price', 'Basic Package Create up to 15 stories $7 only once Get started', 7, 'one_time', 'paid'],
  ] as const)('%s', (_n, text, amount, period, model) => {
    const s = summarizePrices(text);
    expect([s.entry?.amount, s.entry?.period, s.model]).toEqual([amount, period, model]);
  });

  it('kidtalesai.com (last capture): a trial in front of a non-recurring price is still a free trial', () => {
    expect(summarizePrices('Pricing Yearly Monthly $89 3 day free trial 40 stories per month').model).toBe('free_trial');
  });

  it('tendollaradventure.com: money in a story is not a price', () => {
    const s = summarizePrices('He ended up with $16 - $10 at the end! Daphne\'s Cumulative Earnings $ 1,044 Super Entrepreneur');
    expect(s.entry).toBeUndefined();
  });

  it('a free app with no price in its description is in-app only when it says so', () => {
    expect(summarizePrices('Unlock all stories with a subscription.', { appDownloadPrice: 0 }).model).toBe('in_app_purchases');
    expect(summarizePrices('Read Bible stories with your kids.', { appDownloadPrice: 0 }).model).toBe('unknown');
  });

  it('ignores numbers without a currency (R22.1a)', () => {
    expect(summarizePrices('Join 10,000 parents. 4.9 stars. 30 day refund.').entry).toBeUndefined();
  });
});

describe('robots.txt', () => {
  // apps.apple.com/robots.txt as read on 2026-11-08, plus a common "block everything" file.
  const apple = 'User-agent: *\nDisallow: /WebObjects/*\nDisallow: /api/*\nDisallow: */search?*\n';
  it('applies Disallow with wildcards and longest-match Allow', () => {
    const r = parseRobots(apple);
    expect(isAllowed(r, '/us/app/x/id1')).toBe(true);
    expect(isAllowed(r, '/api/v1/apps')).toBe(false);
    expect(isAllowed(r, '/us/search?term=bible')).toBe(false);
    const blockAll = parseRobots('User-agent: *\nDisallow: /\nAllow: /pricing$\n');
    expect(isAllowed(blockAll, '/pricing')).toBe(true);
    expect(isAllowed(blockAll, '/pricing/team')).toBe(false);
  });
});
