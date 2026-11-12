import { describe, expect, it } from 'vitest';
import { campaignPaths, detectAdTags } from './adtrail';

describe('detectAdTags', () => {
  it('finds the tags in their published install snippets', () => {
    const html = `
      <script>!function(f,b,e,v,n,t,s){...}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '123456789012345'); fbq('track', 'PageView');</script>
      <script async src="https://www.googletagmanager.com/gtag/js?id=AW-987654321"></script>
      <script>gtag('config', 'AW-987654321');</script>
      <script>!function (w, d, t) { w.TiktokAnalyticsObject=t; ttq.load('C1234567890'); ttq.page(); }(window, document, 'ttq');</script>
      <a href="https://superbook.onelink.me/AbCd/xyz">Get the app</a>`;
    expect(detectAdTags(html).map((t) => t.tag).sort()).toEqual(['appsflyer', 'google_ads', 'meta_pixel', 'tiktok_pixel']);
  });

  it('does not take analytics or share links for ads', () => {
    const html = `<script src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script>
      <a href="https://www.facebook.com/sharer/sharer.php?u=x">Share</a><a href="https://www.tiktok.com/@kidsbible">TikTok</a>`;
    expect(detectAdTags(html)).toEqual([]);
  });
});

describe('campaignPaths', () => {
  it('keeps campaign paths and UTM sources with their first capture', () => {
    const rows: Array<[string, string]> = [
      ['https://example.org/about', '20240101000000'],
      ['https://example.org/churches/', '20250301000000'],
      ['https://example.org/churches/kit', '20240501000000'],
      ['https://example.org/?utm_source=facebook&utm_medium=paid', '20250610000000'],
      ['https://example.org/?utm_source=facebook&utm_medium=paid&fbclid=1', '20250101000000'],
    ];
    expect(campaignPaths(rows, 'example.org').map((c) => [c.label, c.firstSeen])).toEqual([
      ['example.org/churches/…', '2024-05-01'],
      ['example.org/churches', '2025-03-01'],
      ['utm_source facebook / paid', '2025-01-01'],
    ]);
  });
});
