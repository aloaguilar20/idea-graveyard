import { describe, expect, it } from 'vitest';
import { chooseAppSearch } from './appChoice';

// Profiles shaped like the live reads of Nov 13: biblicuentos.com (links its app) and a desktop tool page.
const q = (value: string, quote = value) => ({ value, quote });
describe('chooseAppSearch', () => {
  it('a page that links its App Store app includes apps', () => {
    expect(chooseAppSearch({ page: { appId: 6738123456, profile: { platforms: [] } } }).include).toBe(true);
  });
  it('a desktop tool page with no app link and no phone platform leaves apps out, and says why', () => {
    const c = chooseAppSearch({ page: { profile: { platforms: [q('macOS'), q('Windows'), q('Linux'), q('CLI', 'Install CLI')] } } });
    expect(c).toEqual({ include: false, reason: 'your page links to no app and mentions no phone platform' });
  });
  it('a page that mentions a phone platform includes apps and names it', () => {
    expect(chooseAppSearch({ page: { profile: { platforms: [q('Web'), q('Android app', 'Android app')] } } })).toEqual({ include: true, reason: 'your page mentions Android app' });
  });
  it('"application" or "mobile-first design" in a quote is not a phone platform', () => {
    expect(chooseAppSearch({ page: { profile: { platforms: [q('Web', 'a web application with a mobile-first design')] } } }).include).toBe(false);
  });
});
