#!/usr/bin/env node

/**
 * MCP Server for App Store Data
 * 
 * Wraps iTunes Search API to provide app store intelligence
 * Free, legal, and respects rate limits
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fetch from 'node-fetch';

const ITUNES_SEARCH_BASE = 'https://itunes.apple.com/search';
const ITUNES_LOOKUP_BASE = 'https://itunes.apple.com/lookup';
const USER_AGENT = 'IdeaGraveyard/1.0 (Educational/Research)';
const RATE_LIMIT_DELAY = 1000; // 1 second between requests

// Simple in-memory cache (7 day TTL per product rules)
const cache = new Map();
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

let lastRequestTime = 0;

async function rateLimit() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < RATE_LIMIT_DELAY) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY - timeSinceLastRequest));
  }
  lastRequestTime = Date.now();
}

function getCacheKey(url) {
  return url;
}

function getFromCache(key) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

async function fetchWithCache(url) {
  const cacheKey = getCacheKey(url);
  const cached = getFromCache(cacheKey);
  if (cached) {
    return cached;
  }

  await rateLimit();
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT
    }
  });

  if (!response.ok) {
    throw new Error(`iTunes API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  setCache(cacheKey, data);
  return data;
}

async function searchApps({ term, country = 'US', limit = 50 }) {
  const url = `${ITUNES_SEARCH_BASE}?term=${encodeURIComponent(term)}&country=${country}&entity=software&limit=${limit}`;
  const data = await fetchWithCache(url);
  
  return {
    resultCount: data.resultCount,
    apps: data.results.map(app => ({
      trackId: app.trackId,
      trackName: app.trackName,
      bundleId: app.bundleId,
      artistName: app.artistName,
      primaryGenreName: app.primaryGenreName,
      genres: app.genres,
      price: app.price,
      currency: app.currency,
      averageUserRating: app.averageUserRating,
      userRatingCount: app.userRatingCount,
      version: app.version,
      releaseDate: app.releaseDate,
      currentVersionReleaseDate: app.currentVersionReleaseDate,
      description: app.description,
      trackViewUrl: app.trackViewUrl,
      fileSizeBytes: app.fileSizeBytes,
      minimumOsVersion: app.minimumOsVersion,
      contentAdvisoryRating: app.contentAdvisoryRating,
      screenshotUrls: app.screenshotUrls || [],
      ipadScreenshotUrls: app.ipadScreenshotUrls || []
    }))
  };
}

async function lookupApp({ appId, country = 'US' }) {
  const url = `${ITUNES_LOOKUP_BASE}?id=${appId}&country=${country}&entity=software`;
  const data = await fetchWithCache(url);
  
  if (data.resultCount === 0) {
    throw new Error(`App not found: ${appId}`);
  }
  
  const app = data.results[0];
  return {
    trackId: app.trackId,
    trackName: app.trackName,
    bundleId: app.bundleId,
    artistName: app.artistName,
    artistId: app.artistId,
    primaryGenreName: app.primaryGenreName,
    genres: app.genres,
    price: app.price,
    currency: app.currency,
    formattedPrice: app.formattedPrice,
    averageUserRating: app.averageUserRating,
    averageUserRatingForCurrentVersion: app.averageUserRatingForCurrentVersion,
    userRatingCount: app.userRatingCount,
    userRatingCountForCurrentVersion: app.userRatingCountForCurrentVersion,
    version: app.version,
    releaseDate: app.releaseDate,
    currentVersionReleaseDate: app.currentVersionReleaseDate,
    releaseNotes: app.releaseNotes,
    description: app.description,
    trackViewUrl: app.trackViewUrl,
    fileSizeBytes: app.fileSizeBytes,
    minimumOsVersion: app.minimumOsVersion,
    contentAdvisoryRating: app.contentAdvisoryRating,
    languageCodesISO2A: app.languageCodesISO2A,
    screenshotUrls: app.screenshotUrls || [],
    ipadScreenshotUrls: app.ipadScreenshotUrls || [],
    features: app.features || [],
    supportedDevices: app.supportedDevices || []
  };
}

async function getTopFreeApps({ genre, country = 'US', limit = 50 }) {
  // iTunes doesn't have a direct top charts API, but we can search by genre
  // This is a limitation - for actual top charts, need paid service
  const genreMap = {
    'education': 6017,
    'productivity': 6007,
    'business': 6000,
    'lifestyle': 6012,
    'health-fitness': 6013,
    'finance': 6015,
    'entertainment': 6016,
    'reference': 6018
  };
  
  const genreId = genreMap[genre.toLowerCase()] || 6017;
  const url = `${ITUNES_SEARCH_BASE}?genreId=${genreId}&country=${country}&entity=software&limit=${limit}`;
  
  const data = await fetchWithCache(url);
  
  return {
    genre,
    resultCount: data.resultCount,
    apps: data.results
      .sort((a, b) => (b.userRatingCount || 0) - (a.userRatingCount || 0)) // Sort by popularity proxy
      .slice(0, limit)
      .map(app => ({
        trackId: app.trackId,
        trackName: app.trackName,
        artistName: app.artistName,
        primaryGenreName: app.primaryGenreName,
        price: app.price,
        averageUserRating: app.averageUserRating,
        userRatingCount: app.userRatingCount,
        trackViewUrl: app.trackViewUrl
      }))
  };
}

async function compareWithTopApps({ appId, country = 'US', topCount = 20 }) {
  // Get the target app
  const targetApp = await lookupApp({ appId, country });
  
  // Get top apps in the same genre
  const genre = targetApp.primaryGenreName.toLowerCase().replace(/\s+/g, '-');
  const topApps = await getTopFreeApps({ genre, country, limit: topCount });
  
  // Calculate statistics
  const ratings = topApps.apps.map(app => app.averageUserRating).filter(r => r != null);
  const reviewCounts = topApps.apps.map(app => app.userRatingCount).filter(r => r != null);
  const prices = topApps.apps.map(app => app.price);
  
  const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  const avgReviewCount = reviewCounts.length > 0 ? reviewCounts.reduce((a, b) => a + b, 0) / reviewCounts.length : null;
  const freeAppsCount = prices.filter(p => p === 0).length;
  
  return {
    targetApp: {
      name: targetApp.trackName,
      developer: targetApp.artistName,
      category: targetApp.primaryGenreName,
      rating: targetApp.averageUserRating,
      reviewCount: targetApp.userRatingCount,
      price: targetApp.price
    },
    categoryBenchmarks: {
      avgRating,
      avgReviewCount,
      freeAppsPercentage: (freeAppsCount / topApps.apps.length) * 100,
      topAppsAnalyzed: topApps.apps.length
    },
    gaps: [
      targetApp.averageUserRating && avgRating && targetApp.averageUserRating < avgRating ? {
        metric: 'rating',
        targetValue: targetApp.averageUserRating,
        benchmarkValue: avgRating.toFixed(1),
        difference: (avgRating - targetApp.averageUserRating).toFixed(1),
        significance: Math.abs(avgRating - targetApp.averageUserRating) >= 0.5 ? 'major' : 'minor'
      } : null,
      targetApp.userRatingCount && avgReviewCount && targetApp.userRatingCount < avgReviewCount ? {
        metric: 'reviewCount',
        targetValue: targetApp.userRatingCount,
        benchmarkValue: Math.round(avgReviewCount),
        difference: Math.round(avgReviewCount - targetApp.userRatingCount),
        significance: targetApp.userRatingCount < avgReviewCount * 0.1 ? 'major' : 'minor'
      } : null,
      targetApp.price > 0 && freeAppsCount / topApps.apps.length > 0.8 ? {
        metric: 'pricingModel',
        targetValue: 'paid',
        benchmarkValue: 'free/freemium',
        difference: `${freeAppsPercentage}% of top apps are free`,
        significance: 'major'
      } : null
    ].filter(Boolean),
    topApps: topApps.apps.slice(0, 10)
  };
}

// Create server instance
const server = new Server(
  {
    name: 'app-store',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'search_apps',
        description: 'Search for iOS apps in the App Store using iTunes Search API. Returns app metadata including ratings, reviews, pricing.',
        inputSchema: {
          type: 'object',
          properties: {
            term: {
              type: 'string',
              description: 'Search term (e.g., "bible study", "todo list")',
            },
            country: {
              type: 'string',
              description: 'Two-letter country code (default: US)',
              default: 'US'
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results (1-200, default: 50)',
              default: 50
            }
          },
          required: ['term'],
        },
      },
      {
        name: 'lookup_app',
        description: 'Get detailed information about a specific app by its App Store ID',
        inputSchema: {
          type: 'object',
          properties: {
            appId: {
              type: 'string',
              description: 'App Store ID (numeric, e.g., "1234567890")',
            },
            country: {
              type: 'string',
              description: 'Two-letter country code (default: US)',
              default: 'US'
            }
          },
          required: ['appId'],
        },
      },
      {
        name: 'get_top_apps_by_genre',
        description: 'Get popular apps in a specific genre (sorted by review count as popularity proxy)',
        inputSchema: {
          type: 'object',
          properties: {
            genre: {
              type: 'string',
              description: 'Genre name: education, productivity, business, lifestyle, health-fitness, finance, entertainment, reference',
            },
            country: {
              type: 'string',
              description: 'Two-letter country code (default: US)',
              default: 'US'
            },
            limit: {
              type: 'number',
              description: 'Maximum number of results (default: 50)',
              default: 50
            }
          },
          required: ['genre'],
        },
      },
      {
        name: 'compare_with_top_apps',
        description: 'Compare a specific app with top performers in its category. Returns gaps and benchmarks.',
        inputSchema: {
          type: 'object',
          properties: {
            appId: {
              type: 'string',
              description: 'App Store ID to analyze',
            },
            country: {
              type: 'string',
              description: 'Two-letter country code (default: US)',
              default: 'US'
            },
            topCount: {
              type: 'number',
              description: 'Number of top apps to compare against (default: 20)',
              default: 20
            }
          },
          required: ['appId'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    switch (name) {
      case 'search_apps':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await searchApps(args), null, 2),
            },
          ],
        };

      case 'lookup_app':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await lookupApp(args), null, 2),
            },
          ],
        };

      case 'get_top_apps_by_genre':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await getTopFreeApps(args), null, 2),
            },
          ],
        };

      case 'compare_with_top_apps':
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(await compareWithTopApps(args), null, 2),
            },
          ],
        };

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('App Store MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
