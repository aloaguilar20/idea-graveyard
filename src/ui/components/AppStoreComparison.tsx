/**
 * AppStoreComparison Component
 * 
 * Displays app store popularity analysis with evidence-based comparisons
 */

import React from 'react';
import type { AppStoreAnalysisResult } from '../../tools/app-store-analyzer';

interface AppStoreComparisonProps {
  analysis: AppStoreAnalysisResult;
}

export const AppStoreComparison: React.FC<AppStoreComparisonProps> = ({ analysis }) => {
  if (!analysis.facts || !analysis.comparison) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-red-800 mb-2">
          ❌ App Store Data Unavailable
        </h3>
        <p className="text-red-700 mb-4">
          {analysis.coverage.dataUnavailable.join(', ')}
        </p>
        <div className="text-sm text-red-600">
          <strong>Sources checked:</strong> {analysis.coverage.sourcesChecked.join(', ')}
        </div>
      </div>
    );
  }

  const { facts, comparison } = analysis;
  const { targetApp, peerAnalysis, gaps, successPatterns } = comparison;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              📱 App Store Analysis
            </h2>
            <p className="text-gray-600">
              Comparing with top performers in <strong>{facts.facts.category}</strong>
            </p>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center px-3 py-1 bg-white border border-blue-200 rounded-full text-sm font-medium text-blue-700">
              {facts.platform === 'ios' ? '🍎 iOS' : '🤖 Android'}
            </div>
          </div>
        </div>
      </div>

      {/* Target App Facts */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Your App</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-gray-500">Name</div>
            <div className="font-medium text-gray-900">{facts.facts.name}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Developer</div>
            <div className="font-medium text-gray-900">{facts.facts.developer}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Rating</div>
            <div className="font-medium text-gray-900">
              {facts.facts.rating ? `${facts.facts.rating.toFixed(1)} ⭐` : 'No rating'}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Reviews</div>
            <div className="font-medium text-gray-900">
              {facts.facts.ratingCount?.toLocaleString() || 0}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Price</div>
            <div className="font-medium text-gray-900">
              {facts.facts.price === 0 ? 'Free' : `${facts.facts.currency} ${facts.facts.price}`}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Model</div>
            <div className="font-medium text-gray-900 capitalize">{facts.facts.pricingModel}</div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Last Update</div>
            <div className="font-medium text-gray-900">
              {new Date(facts.facts.lastUpdate).toLocaleDateString()}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-500">Size</div>
            <div className="font-medium text-gray-900">{facts.facts.fileSize}</div>
          </div>
        </div>
      </div>

      {/* Category Benchmarks */}
      <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          📊 Category Benchmarks
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div className="bg-white rounded-lg p-4 border border-purple-100">
            <div className="text-sm text-gray-500">Avg Rating</div>
            <div className="text-2xl font-bold text-purple-700">
              {peerAnalysis.benchmarks.avgRating.toFixed(1)} ⭐
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-purple-100">
            <div className="text-sm text-gray-500">Avg Reviews</div>
            <div className="text-2xl font-bold text-purple-700">
              {peerAnalysis.benchmarks.avgReviewCount.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-purple-100">
            <div className="text-sm text-gray-500">Free Apps</div>
            <div className="text-2xl font-bold text-purple-700">
              {peerAnalysis.benchmarks.freeAppsPercentage.toFixed(0)}%
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-purple-100">
            <div className="text-sm text-gray-500">Apps Analyzed</div>
            <div className="text-2xl font-bold text-purple-700">
              {peerAnalysis.topAppsAnalyzed}
            </div>
          </div>
        </div>
        <div className="text-xs text-gray-600 bg-white/50 rounded p-2">
          💎 <strong>Evidence:</strong> Based on {peerAnalysis.topAppsAnalyzed} top apps in {peerAnalysis.category} category via {peerAnalysis.dataSource}
        </div>
      </div>

      {/* Gaps Analysis */}
      {gaps.length > 0 && (
        <div className="bg-white border border-orange-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            🔍 Gaps vs Top Performers
          </h3>
          <div className="space-y-3">
            {gaps.map((gap, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-lg border ${
                  gap.significance === 'major'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-yellow-50 border-yellow-200'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                      gap.significance === 'major' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {gap.significance === 'major' ? '🔴 Major' : '🟡 Minor'}
                    </span>
                    <span className="ml-2 font-semibold text-gray-900 capitalize">
                      {gap.metric.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm mb-2">
                  <div>
                    <div className="text-gray-500">Your App</div>
                    <div className="font-medium text-gray-900">{gap.targetValue}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Category Avg</div>
                    <div className="font-medium text-gray-900">{gap.benchmarkValue}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Difference</div>
                    <div className="font-medium text-gray-900">{gap.difference}</div>
                  </div>
                </div>
                <div className="text-xs text-gray-600 bg-white/70 rounded p-2">
                  💎 {gap.evidence}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Success Patterns */}
      {successPatterns.observations.length > 0 && (
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            ✨ Success Patterns {successPatterns.evidenceStrength}
          </h3>
          <div className="space-y-2">
            {successPatterns.observations.map((observation, idx) => (
              <div key={idx} className="flex items-start space-x-2 text-gray-700">
                <span className="text-green-500 mt-0.5">•</span>
                <span>{observation}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 text-xs text-gray-600 bg-white/50 rounded p-2">
            <strong>Note:</strong> These are observations from successful apps in the category, not predictions. 
            No claim is made about causation or future success.
          </div>
        </div>
      )}

      {/* Top Performers */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          🏆 Top 10 Performers in {peerAnalysis.category}
        </h3>
        <div className="space-y-2">
          {peerAnalysis.topPerformers.map((app, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <div className="font-medium text-gray-900">{app.name}</div>
                <div className="text-sm text-gray-600">{app.developer}</div>
              </div>
              <div className="flex items-center space-x-4 text-sm">
                <div className="text-right">
                  <div className="font-medium text-gray-900">{app.rating.toFixed(1)} ⭐</div>
                  <div className="text-gray-500">{app.reviewCount.toLocaleString()} reviews</div>
                </div>
                <div className="text-right min-w-[60px]">
                  <div className="font-medium text-gray-900">
                    {app.price === 0 ? 'Free' : `$${app.price}`}
                  </div>
                </div>
                <a
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800"
                >
                  →
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Coverage Report */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
        <h4 className="font-semibold text-gray-900 mb-2">Coverage Report</h4>
        <div className="grid grid-cols-3 gap-4 text-xs">
          <div>
            <div className="text-gray-500 mb-1">Sources Checked</div>
            <div className="text-gray-700">{analysis.coverage.sourcesChecked.join(', ')}</div>
          </div>
          <div>
            <div className="text-gray-500 mb-1">Data Obtained</div>
            <div className="text-gray-700">{analysis.coverage.dataObtained.join(', ')}</div>
          </div>
          <div>
            <div className="text-gray-500 mb-1">Cost</div>
            <div className="text-gray-700">
              ${analysis.cost.estimatedCost.toFixed(2)} ({analysis.cost.apiCalls} API calls)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppStoreComparison;
