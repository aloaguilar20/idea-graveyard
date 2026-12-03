import { describe, expect, it } from 'vitest';
import { acquisitionFromTitles, buyerNames, type StoryHit } from './announcements';
// Hacker News stories for "windsurf acqui", recorded on 2026-11-13. Windsurf.com redirects to devin.ai/desktop.
const hn = (id: string, date: string, title: string): StoryHit => ({ title, date, url: `https://news.ycombinator.com/item?id=${id}` });
const WINDSURF = [
  hn('43713250', '2025-04-17', 'OpenAI in talks to acquire Windsurf for ~$3B'),
  hn('43978227', '2025-05-13', 'OpenAI Is in Talks to Acquire Programming Tool Windsurf for $3B'),
  hn('44536744', '2025-07-11', "Exclusivity on OpenAI's $3B acquisition for Windsfurf has expired"),
  hn('44537434', '2025-07-11', "Windsurf's CEO goes to Google; OpenAI's acquisition falls apart"),
  hn('44546412', '2025-07-13', 'Windsurf Gambit: How a $28M pivot became a $2.4B Google acquisition'),
  hn('44563324', '2025-07-14', 'Cognition (Devin AI) to Acquire Windsurf'),
  hn('44564818', '2025-07-14', 'Cognition, maker of the AI coding agent Devin, acquires Windsurf'),
  hn('44800267', '2025-08-05', 'Three weeks after acquiring Windsurf, Cognition offers staff the exit door'),
  hn('44844064', '2025-08-09', 'Windsurf Employee #2 lost 99% of value in acquisition'),
];

describe('acquisitionFromTitles', () => {
  it('takes the headline that names the domain the site now redirects to, not the deal that fell through', () => {
    // With or without the buyer's page title, the first announcement is taken, not the later stories that repeat it.
    for (const buyers of [buyerNames('devin.ai'), buyerNames('devin.ai', 'Devin Desktop | Cognition')]) {
      const hit = acquisitionFromTitles('windsurf', buyers, WINDSURF);
      expect(hit?.title).toBe('Cognition (Devin AI) to Acquire Windsurf');
      expect(hit?.date).toBe('2025-07-14');
    }
  });
  it('a buyer the redirect does not point to is not taken (OpenAI, Google)', () => {
    expect(acquisitionFromTitles('windsurf', buyerNames('openai.com'), WINDSURF.filter((h) => /OpenAI/.test(h.title)))).toBeUndefined();
    expect(acquisitionFromTitles('windsurf', ['google'], WINDSURF)).toBeUndefined();
  });
  it('the product as buyer is not an acquisition of the product', () => {
    expect(acquisitionFromTitles('cognition', ['windsurf'], WINDSURF)).toBeUndefined();
  });
  it('tabnine.com → tricentis.com: the 2019 Codota headline does not name Tricentis', () => {
    const hits = [hn('21814819', '2019-12-17', 'Waterloo Startup Tabnine Is Acquired by Israeli Startup Codota')];
    expect(acquisitionFromTitles('tabnine', buyerNames('www.tricentis.com', 'Agentic Quality Engineering Platform - Tricentis'), hits)).toBeUndefined();
    expect(acquisitionFromTitles('tabnine', ['codota'], hits)?.date).toBe('2019-12-17');
  });
});
