/**
 * Tests for App Store Analyzer
 * 
 * Note: These tests use real API calls but should be cached
 * Run with: npm test -- app-store-analyzer.test.ts
 */

import { describe, it, expect } from 'vitest';
import { extractAppId, analyzeAppStore } from '../app-store-analyzer';

describe('App Store Analyzer', () => {
  describe('extractAppId', () => {
    it('extracts iOS app ID from Apple App Store URL', () => {
      const result = extractAppId('https://apps.apple.com/us/app/youversion-bible/id282935706');
      expect(result).toEqual({ appId: '282935706', platform: 'ios' });
    });

    it('extracts iOS app ID from different country', () => {
      const result = extractAppId('https://apps.apple.com/gb/app/spotify-music/id324684580');
      expect(result).toEqual({ appId: '324684580', platform: 'ios' });
    });

    it('extracts Android package ID from Google Play URL', () => {
      const result = extractAppId('https://play.google.com/store/apps/details?id=com.spotify.music');
      expect(result).toEqual({ appId: 'com.spotify.music', platform: 'android' });
    });

    it('returns null for invalid URL', () => {
      const result = extractAppId('https://example.com/not-an-app');
      expect(result).toBeNull();
    });

    it('returns null for empty string', () => {
      const result = extractAppId('');
      expect(result).toBeNull();
    });
  });

  describe('analyzeAppStore (integration tests)', () => {
    // Using YouVersion Bible as test case (very popular, stable)
    const YOUVERSION_APP_ID = '282935706';
    
    it('analyzes iOS app by ID', async () => {
      const result = await analyzeAppStore(YOUVERSION_APP_ID);
      
      expect(result.platform).toBe('ios');
      expect(result.facts).not.toBeNull();
      expect(result.facts?.facts.name).toContain('Bible');
      expect(result.facts?.facts.rating).toBeGreaterThan(4.0);
      expect(result.facts?.facts.ratingCount).toBeGreaterThan(1000);
    }, 10000); // 10 second timeout for API calls

    it('analyzes iOS app by URL', async () => {
      const result = await analyzeAppStore('https://apps.apple.com/us/app/youversion-bible/id282935706');
      
      expect(result.platform).toBe('ios');
      expect(result.facts).not.toBeNull();
      expect(result.comparison).not.toBeNull();
    }, 10000);

    it('provides category benchmarks', async () => {
      const result = await analyzeAppStore(YOUVERSION_APP_ID);
      
      expect(result.comparison?.peerAnalysis.topAppsAnalyzed).toBeGreaterThan(0);
      expect(result.comparison?.peerAnalysis.benchmarks.avgRating).toBeGreaterThan(0);
      expect(result.comparison?.peerAnalysis.benchmarks.avgReviewCount).toBeGreaterThan(0);
    }, 10000);

    it('identifies gaps when present', async () => {
      const result = await analyzeAppStore(YOUVERSION_APP_ID);
      
      // YouVersion is a top app, so gaps might be minimal or none
      expect(result.comparison?.gaps).toBeDefined();
      expect(Array.isArray(result.comparison?.gaps)).toBe(true);
    }, 10000);

    it('provides success patterns', async () => {
      const result = await analyzeAppStore(YOUVERSION_APP_ID);
      
      expect(result.comparison?.successPatterns.observations.length).toBeGreaterThan(0);
      expect(result.comparison?.successPatterns.evidenceStrength).toMatch(/💎+/);
    }, 10000);

    it('includes top performers list', async () => {
      const result = await analyzeAppStore(YOUVERSION_APP_ID);
      
      expect(result.comparison?.peerAnalysis.topPerformers.length).toBeGreaterThan(0);
      expect(result.comparison?.peerAnalysis.topPerformers.length).toBeLessThanOrEqual(10);
    }, 10000);

    it('tracks cost and coverage', async () => {
      const result = await analyzeAppStore(YOUVERSION_APP_ID);
      
      expect(result.cost.apiCalls).toBeGreaterThan(0);
      expect(result.cost.estimatedCost).toBe(0); // iTunes API is free
      expect(result.coverage.sourcesChecked.length).toBeGreaterThan(0);
      expect(result.coverage.dataObtained.length).toBeGreaterThan(0);
    }, 10000);

    it('handles non-existent app gracefully', async () => {
      const result = await analyzeAppStore('999999999999');
      
      expect(result.facts).toBeNull();
      expect(result.comparison).toBeNull();
      expect(result.coverage.dataUnavailable.length).toBeGreaterThan(0);
    }, 10000);

    it('returns proper error for Android (not implemented)', async () => {
      const result = await analyzeAppStore('https://play.google.com/store/apps/details?id=com.spotify.music');
      
      expect(result.platform).toBe('android');
      expect(result.facts).toBeNull();
      expect(result.coverage.dataUnavailable).toContain('Android analysis not yet implemented');
    });
  });

  describe('evidence compliance', () => {
    it('all gaps have evidence citations', async () => {
      const result = await analyzeAppStore('282935706');
      
      result.comparison?.gaps.forEach(gap => {
        expect(gap.evidence).toBeTruthy();
        expect(gap.evidence.length).toBeGreaterThan(10);
        expect(gap.evidence).toMatch(/Based on|from|in/i);
      });
    }, 10000);

    it('all metrics have source attribution', async () => {
      const result = await analyzeAppStore('282935706');
      
      expect(result.facts?.evidence.source).toBeTruthy();
      expect(result.facts?.evidence.apiUrl).toBeTruthy();
      expect(result.comparison?.peerAnalysis.dataSource).toBeTruthy();
    }, 10000);

    it('observations avoid predictive language', async () => {
      const result = await analyzeAppStore('282935706');
      
      const observations = result.comparison?.successPatterns.observations.join(' ') || '';
      
      // Should NOT contain predictive language
      expect(observations).not.toMatch(/will|you will|guaranteed|ensure success/i);
      
      // Should contain observational language
      expect(observations.length).toBeGreaterThan(0);
    }, 10000);

    it('uses estimate language appropriately', async () => {
      const result = await analyzeAppStore('282935706');
      
      // Gaps should describe what IS (facts), not what WILL BE
      result.comparison?.gaps.forEach(gap => {
        expect(gap.evidence).not.toMatch(/you will|guarantee|promise/i);
      });
    }, 10000);
  });
});
