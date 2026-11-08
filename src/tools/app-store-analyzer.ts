/**
 * app-store-analyzer Tool
 * 
 * Analyzes app store presence and compares with successful peers
 * Uses iTunes Search API (free, legal) for evidence-based analysis
 */

export interface AppStoreFacts {
  platform: 'ios' | 'android';
  appId: string;
  url: string;
  
  facts: {
    name: string;
    developer: string;
    category: string;
    price: number;
    currency: string;
    pricingModel: 'free' | 'paid' | 'freemium' | 'subscription';
    rating: number | null;
    ratingCount: number | null;
    releaseDate: Date;
    lastUpdate: Date;
    version: string;
    fileSize: string;
    minimumOS: string;
    ageRating: string;
    languages: string[];
  };
  
  evidence: {
    source: 'iTunes Search API' | 'Google Play API';
    scrapedAt: Date;
    apiUrl: string;
  };
}

export interface AppStoreComparison {
  targetApp: AppStoreFacts;
  
  peerAnalysis: {
    category: string;
    topAppsAnalyzed: number;
    dataSource: string;
    
    benchmarks: {
      avgRating: number;
      avgReviewCount: number;
      freeAppsPercentage: number;
      medianRating: number;
    };
    
    topPerformers: Array<{
      name: string;
      developer: string;
      rating: number;
      reviewCount: number;
      price: number;
      url: string;
    }>;
  };
  
  gaps: Array<{
    metric: string;
    targetValue: string | number;
    benchmarkValue: string | number;
    difference: string | number;
    significance: 'major' | 'minor';
    evidence: string;
  }>;
  
  successPatterns: {
    observations: string[];
    evidenceStrength: '💎' | '💎💎' | '💎💎💎';
  };
}

export interface AppStoreAnalysisResult {
  query: string;
  platform: 'ios' | 'android';
  timestamp: Date;
  
  facts: AppStoreFacts | null;
  comparison: AppStoreComparison | null;
  
  cost: {
    apiCalls: number;
    estimatedCost: number;
  };
  
  coverage: {
    sourcesChecked: string[];
    dataObtained: string[];
    dataUnavailable: string[];
  };
}

/**
 * Extract app ID from App Store URL
 */
export function extractAppId(url: string): { appId: string; platform: 'ios' | 'android' } | null {
  // iOS: https://apps.apple.com/us/app/app-name/id1234567890
  const iosMatch = url.match(/apps\.apple\.com\/[a-z]{2}\/app\/[^\/]+\/id(\d+)/i);
  if (iosMatch) {
    return { appId: iosMatch[1], platform: 'ios' };
  }
  
  // Android: https://play.google.com/store/apps/details?id=com.example.app
  const androidMatch = url.match(/play\.google\.com\/store\/apps\/details\?id=([a-zA-Z0-9._]+)/i);
  if (androidMatch) {
    return { appId: androidMatch[1], platform: 'android' };
  }
  
  return null;
}

/**
 * Determine pricing model from price and app data
 */
function determinePricingModel(price: number, description?: string): 'free' | 'paid' | 'freemium' | 'subscription' {
  if (price === 0) {
    if (description && (
      description.toLowerCase().includes('in-app purchases') ||
      description.toLowerCase().includes('premium features') ||
      description.toLowerCase().includes('upgrade')
    )) {
      return 'freemium';
    }
    if (description && (
      description.toLowerCase().includes('subscription') ||
      description.toLowerCase().includes('monthly') ||
      description.toLowerCase().includes('yearly')
    )) {
      return 'subscription';
    }
    return 'free';
  }
  return 'paid';
}

/**
 * Format file size from bytes
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/**
 * Analyze iOS app using iTunes Search API
 * 
 * This uses the official, free iTunes Search API
 * Rate limit: ~20 requests/minute (unofficial)
 * No authentication required
 */
export async function analyzeIOSApp(appId: string): Promise<AppStoreAnalysisResult> {
  const timestamp = new Date();
  let apiCalls = 0;
  const sourcesChecked: string[] = [];
  const dataObtained: string[] = [];
  const dataUnavailable: string[] = [];
  
  try {
    // Lookup app details
    sourcesChecked.push('iTunes Search API');
    const lookupUrl = `https://itunes.apple.com/lookup?id=${appId}&entity=software`;
    const lookupResponse = await fetch(lookupUrl, {
      headers: { 'User-Agent': 'IdeaGraveyard/1.0 (Educational/Research)' }
    });
    apiCalls++;
    
    if (!lookupResponse.ok) {
      throw new Error(`iTunes API error: ${lookupResponse.status}`);
    }
    
    const lookupData = await lookupResponse.json();
    
    if (lookupData.resultCount === 0) {
      return {
        query: appId,
        platform: 'ios',
        timestamp,
        facts: null,
        comparison: null,
        cost: { apiCalls, estimatedCost: 0 },
        coverage: { sourcesChecked, dataObtained: [], dataUnavailable: ['App not found'] }
      };
    }
    
    const app = lookupData.results[0];
    dataObtained.push('App metadata', 'Ratings', 'Pricing', 'Release dates');
    
    // Extract facts
    const facts: AppStoreFacts = {
      platform: 'ios',
      appId: app.trackId.toString(),
      url: app.trackViewUrl,
      facts: {
        name: app.trackName,
        developer: app.artistName,
        category: app.primaryGenreName,
        price: app.price,
        currency: app.currency,
        pricingModel: determinePricingModel(app.price, app.description),
        rating: app.averageUserRating || null,
        ratingCount: app.userRatingCount || null,
        releaseDate: new Date(app.releaseDate),
        lastUpdate: new Date(app.currentVersionReleaseDate),
        version: app.version,
        fileSize: formatFileSize(app.fileSizeBytes),
        minimumOS: app.minimumOsVersion,
        ageRating: app.contentAdvisoryRating,
        languages: app.languageCodesISO2A || []
      },
      evidence: {
        source: 'iTunes Search API',
        scrapedAt: timestamp,
        apiUrl: lookupUrl
      }
    };
    
    // Get top apps in same category for comparison
    const genre = app.primaryGenreName.toLowerCase().replace(/\s+/g, '-');
    const genreMap: Record<string, number> = {
      'education': 6017,
      'productivity': 6007,
      'business': 6000,
      'lifestyle': 6012,
      'health-fitness': 6013,
      'health & fitness': 6013,
      'finance': 6015,
      'entertainment': 6016,
      'reference': 6018,
      'utilities': 6002,
      'travel': 6003,
      'social-networking': 6005,
      'photo-video': 6008,
      'music': 6011,
      'books': 6018
    };
    
    const genreId = genreMap[genre] || genreMap['education'];
    const searchUrl = `https://itunes.apple.com/search?genreId=${genreId}&entity=software&limit=50`;
    
    sourcesChecked.push('iTunes Genre Search');
    const searchResponse = await fetch(searchUrl, {
      headers: { 'User-Agent': 'IdeaGraveyard/1.0 (Educational/Research)' }
    });
    apiCalls++;
    
    const searchData = await searchResponse.json();
    
    // Sort by review count (popularity proxy) and take top 20
    const topApps = searchData.results
      .filter((a: any) => a.trackId !== app.trackId) // Exclude target app
      .sort((a: any, b: any) => (b.userRatingCount || 0) - (a.userRatingCount || 0))
      .slice(0, 20);
    
    dataObtained.push('Category benchmarks', 'Top performers data');
    
    // Calculate benchmarks
    const ratings = topApps.map((a: any) => a.averageUserRating).filter((r: any) => r != null);
    const reviewCounts = topApps.map((a: any) => a.userRatingCount).filter((r: any) => r != null);
    const prices = topApps.map((a: any) => a.price);
    
    const avgRating = ratings.length > 0 ? ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length : 0;
    const avgReviewCount = reviewCounts.length > 0 ? reviewCounts.reduce((a: number, b: number) => a + b, 0) / reviewCounts.length : 0;
    const medianRating = ratings.length > 0 ? ratings.sort((a: number, b: number) => a - b)[Math.floor(ratings.length / 2)] : 0;
    const freeAppsCount = prices.filter((p: number) => p === 0).length;
    
    // Identify gaps
    const gaps: AppStoreComparison['gaps'] = [];
    
    if (facts.facts.rating && avgRating && facts.facts.rating < avgRating) {
      const diff = avgRating - facts.facts.rating;
      gaps.push({
        metric: 'rating',
        targetValue: facts.facts.rating.toFixed(1),
        benchmarkValue: avgRating.toFixed(1),
        difference: diff.toFixed(1),
        significance: diff >= 0.5 ? 'major' : 'minor',
        evidence: `Based on ${ratings.length} top apps in ${facts.facts.category}`
      });
    }
    
    if (facts.facts.ratingCount && avgReviewCount && facts.facts.ratingCount < avgReviewCount * 0.5) {
      const multiplier = avgReviewCount / facts.facts.ratingCount;
      gaps.push({
        metric: 'reviewCount',
        targetValue: facts.facts.ratingCount,
        benchmarkValue: Math.round(avgReviewCount),
        difference: `${multiplier.toFixed(1)}x fewer reviews`,
        significance: multiplier > 10 ? 'major' : 'minor',
        evidence: `Based on ${reviewCounts.length} top apps in ${facts.facts.category}`
      });
    }
    
    if (facts.facts.price > 0 && freeAppsCount / topApps.length > 0.7) {
      gaps.push({
        metric: 'pricingModel',
        targetValue: facts.facts.pricingModel,
        benchmarkValue: 'free/freemium',
        difference: `${Math.round(freeAppsCount / topApps.length * 100)}% of top apps are free`,
        significance: 'major',
        evidence: `Based on ${topApps.length} top apps in ${facts.facts.category}`
      });
    }
    
    // Extract success patterns
    const observations: string[] = [];
    
    if (ratings.length >= 8) {
      observations.push(`${ratings.filter((r: number) => r >= 4.5).length} of ${ratings.length} top apps have 4.5+ stars`);
    }
    
    if (freeAppsCount / topApps.length > 0.8) {
      observations.push(`${Math.round(freeAppsCount / topApps.length * 100)}% of top apps use free/freemium model`);
    }
    
    const highlyRatedFree = topApps.filter((a: any) => a.price === 0 && a.averageUserRating >= 4.5).length;
    if (highlyRatedFree >= 5) {
      observations.push(`${highlyRatedFree} free apps maintain 4.5+ rating, suggesting quality freemium is viable`);
    }
    
    const recentUpdates = topApps.filter((a: any) => {
      const daysSinceUpdate = (Date.now() - new Date(a.currentVersionReleaseDate).getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceUpdate < 90;
    }).length;
    
    if (recentUpdates / topApps.length > 0.7) {
      observations.push(`${Math.round(recentUpdates / topApps.length * 100)}% of top apps updated within last 90 days`);
    }
    
    const comparison: AppStoreComparison = {
      targetApp: facts,
      peerAnalysis: {
        category: facts.facts.category,
        topAppsAnalyzed: topApps.length,
        dataSource: 'iTunes Search API',
        benchmarks: {
          avgRating,
          avgReviewCount,
          freeAppsPercentage: (freeAppsCount / topApps.length) * 100,
          medianRating
        },
        topPerformers: topApps.slice(0, 10).map((a: any) => ({
          name: a.trackName,
          developer: a.artistName,
          rating: a.averageUserRating || 0,
          reviewCount: a.userRatingCount || 0,
          price: a.price,
          url: a.trackViewUrl
        }))
      },
      gaps,
      successPatterns: {
        observations,
        evidenceStrength: topApps.length >= 20 ? '💎💎💎' : topApps.length >= 10 ? '💎💎' : '💎'
      }
    };
    
    return {
      query: appId,
      platform: 'ios',
      timestamp,
      facts,
      comparison,
      cost: {
        apiCalls,
        estimatedCost: 0 // iTunes Search API is free
      },
      coverage: {
        sourcesChecked,
        dataObtained,
        dataUnavailable: []
      }
    };
    
  } catch (error) {
    return {
      query: appId,
      platform: 'ios',
      timestamp,
      facts: null,
      comparison: null,
      cost: { apiCalls, estimatedCost: 0 },
      coverage: {
        sourcesChecked,
        dataObtained,
        dataUnavailable: [`Error: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }
    };
  }
}

/**
 * Main entry point - analyze app from URL or ID
 */
export async function analyzeAppStore(urlOrId: string): Promise<AppStoreAnalysisResult> {
  // Try to extract app ID from URL
  const extracted = extractAppId(urlOrId);
  
  if (extracted) {
    if (extracted.platform === 'ios') {
      return analyzeIOSApp(extracted.appId);
    } else {
      // Android not implemented yet
      return {
        query: urlOrId,
        platform: 'android',
        timestamp: new Date(),
        facts: null,
        comparison: null,
        cost: { apiCalls: 0, estimatedCost: 0 },
        coverage: {
          sourcesChecked: [],
          dataObtained: [],
          dataUnavailable: ['Android analysis not yet implemented']
        }
      };
    }
  }
  
  // If not a URL, treat as iOS app ID
  return analyzeIOSApp(urlOrId);
}
