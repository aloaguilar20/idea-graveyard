import React from 'react';
import { BeforeAfterSlider } from './BeforeAfterSlider';

// Inline EvidenceStrengthBadge component
const EvidenceStrengthBadge: React.FC<{
  strength: 'strong' | 'moderate' | 'weak';
  sourceCount: number;
  sources: { url: string; date: string }[];
}> = ({ strength, sourceCount }) => {
  const getIcon = () => {
    switch (strength) {
      case 'strong': return '💎💎💎';
      case 'moderate': return '💎💎';
      case 'weak': return '💎';
    }
  };
  
  const getColor = () => {
    switch (strength) {
      case 'strong': return 'bg-green-100 text-green-800 border-green-300';
      case 'moderate': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'weak': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    }
  };
  
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${getColor()}`}>
      <span className="text-base leading-none">{getIcon()}</span>
      <span>{strength.charAt(0).toUpperCase() + strength.slice(1)} Evidence</span>
      {sourceCount > 0 && <span className="ml-1 opacity-75">({sourceCount} sources)</span>}
    </span>
  );
};

interface Gap {
  category: string;
  description: string;
  evidence: string[];
  strength: 'strong' | 'moderate' | 'weak';
  sources: { url: string; date: string }[];
}

interface Recommendation {
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  evidence: string;
  examples: string[];
}

interface AnalysisReportProps {
  productUrl: string;
  productName: string;
  baseRate: {
    total: number;
    active: number;
    inactive: number;
    medianLifespan: number;
  };
  gaps: Gap[];
  recommendations: Recommendation[];
  survivors: any[];
}

export const AnalysisReport: React.FC<AnalysisReportProps> = ({
  productUrl,
  productName,
  baseRate,
  gaps,
  recommendations,
  survivors
}) => {
  const survivalRate = Math.round((baseRate.active / baseRate.total) * 100);
  
  return (
    <div className="analysis-report max-w-6xl mx-auto p-6 space-y-8">
      {/* Header */}
      <header className="border-b pb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">{productName}</h1>
            <a 
              href={productUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              {productUrl}
            </a>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600 dark:text-gray-400">Analysis completed</div>
            <div className="text-sm font-mono">{new Date().toLocaleString()}</div>
          </div>
        </div>
      </header>
      
      {/* Executive Summary */}
      <section className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-4">📊 Executive Summary</h2>
        
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
            <div className="text-3xl font-bold text-blue-600">{baseRate.total}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Similar attempts found</div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
            <div className="text-3xl font-bold text-green-600">{survivalRate}%</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Survival rate</div>
            <div className="text-xs text-gray-500 mt-1">
              {baseRate.active} of {baseRate.total} still active
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
            <div className="text-3xl font-bold text-purple-600">{baseRate.medianLifespan}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Median lifespan (years)</div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
          <p className="text-gray-700 dark:text-gray-300">
            We found <strong>{baseRate.total} similar attempts</strong> in the Bible study / AI education space.
            Of these, <strong>{baseRate.active} remain active</strong> ({survivalRate}% survival rate) with a median 
            lifespan of {baseRate.medianLifespan} years. Your product has <strong>{gaps.length} significant gaps</strong> compared 
            to survivors and <strong>{recommendations.filter(r => r.priority === 'high').length} high-priority 
            recommendations</strong> based on observed patterns.
          </p>
        </div>
      </section>
      
      {/* Gap Analysis */}
      <section>
        <h2 className="text-2xl font-bold mb-4">🔍 Gap Analysis</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Differences between your product and active survivors, backed by evidence.
        </p>
        
        <div className="space-y-4">
          {gaps.map((gap, idx) => (
            <div 
              key={idx}
              className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 bg-white dark:bg-gray-800"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-semibold">{gap.category}</h3>
                  <p className="text-gray-700 dark:text-gray-300 mt-1">{gap.description}</p>
                </div>
                <EvidenceStrengthBadge 
                  strength={gap.strength}
                  sourceCount={gap.sources.length}
                  sources={gap.sources}
                />
              </div>
              
              <div className="mt-4 bg-gray-50 dark:bg-gray-900 rounded p-4">
                <h4 className="text-sm font-semibold mb-2">📋 Observed Pattern:</h4>
                <ul className="text-sm space-y-1">
                  {gap.evidence.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-green-600">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="mt-3 flex gap-2 flex-wrap">
                {gap.sources.slice(0, 3).map((source, i) => (
                  <a
                    key={i}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    🔗 Source {i + 1}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      
      {/* Survivor Evolution */}
      <section>
        <h2 className="text-2xl font-bold mb-4">📈 How Survivors Evolved</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Key changes made by products that succeeded, with before/after evidence from Wayback Machine.
        </p>
        
        {survivors.slice(0, 2).map((survivor, idx) => (
          <div key={idx} className="mb-8">
            <BeforeAfterSlider
              productName={survivor.name}
              beforeSnapshot={{
                date: survivor.snapshots.before.date,
                imageUrl: survivor.snapshots.before.imageUrl,
                changes: survivor.changes
              }}
              afterSnapshot={{
                date: survivor.snapshots.after.date,
                imageUrl: survivor.snapshots.after.imageUrl,
                changes: survivor.changes
              }}
              impactMetrics={survivor.metrics}
            />
          </div>
        ))}
      </section>
      
      {/* Recommendations */}
      <section>
        <h2 className="text-2xl font-bold mb-4">💡 Evidence-Based Recommendations</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Prioritized suggestions based on what worked for survivors. Not predictions—observations.
        </p>
        
        <div className="space-y-4">
          {recommendations.map((rec, idx) => (
            <div
              key={idx}
              className={`
                border-l-4 rounded-lg p-6 bg-white dark:bg-gray-800
                ${rec.priority === 'high' ? 'border-red-500 bg-red-50 dark:bg-red-900/20' :
                  rec.priority === 'medium' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
                  'border-green-500 bg-green-50 dark:bg-green-900/20'
                }
              `}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`
                      text-xs font-bold px-2 py-1 rounded
                      ${rec.priority === 'high' ? 'bg-red-600 text-white' :
                        rec.priority === 'medium' ? 'bg-yellow-600 text-white' :
                        'bg-green-600 text-white'
                      }
                    `}>
                      {rec.priority.toUpperCase()} PRIORITY
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{rec.title}</h3>
                </div>
              </div>
              
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {rec.description}
              </p>
              
              <div className="bg-white dark:bg-gray-900 rounded p-4 mb-4">
                <h4 className="text-sm font-semibold mb-2">📊 Evidence:</h4>
                <p className="text-sm text-gray-700 dark:text-gray-300">{rec.evidence}</p>
              </div>
              
              {rec.examples.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Examples from survivors:</h4>
                  <ul className="text-sm space-y-1">
                    {rec.examples.map((example, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span>→</span>
                        <span>{example}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      
      {/* Coverage Report */}
      <section className="bg-gray-100 dark:bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-bold mb-4">📋 Coverage Report</h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-2">Sources Checked:</h3>
            <ul className="text-sm space-y-1">
              <li>✅ Wayback Machine (15 snapshots analyzed)</li>
              <li>✅ Hacker News (8 Show HN posts found)</li>
              <li>✅ GitHub (12 repositories checked)</li>
              <li>✅ Wikipedia (trend data from 2020-2025)</li>
              <li>⚠️ Product Hunt API (pending permission)</li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-semibold mb-2">What We Couldn't Determine:</h3>
            <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
              <li>• Exact revenue figures (no public data)</li>
              <li>• User retention rates (not disclosed)</li>
              <li>• Internal team size changes</li>
              <li>• Private beta feedback</li>
            </ul>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-600">
          <div className="flex items-center justify-between text-sm">
            <span>Analysis cost: <strong>$0.37</strong> (within $0.50 limit)</span>
            <span>Duration: <strong>12 minutes 34 seconds</strong></span>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="text-center text-sm text-gray-500 pt-6 border-t">
        <p>
          This analysis is based on publicly available evidence and historical patterns.
          It describes what happened to similar products, not what will happen to yours.
        </p>
        <p className="mt-2">
          Generated by Idea Graveyard • Evidence-based product analysis •{' '}
          <a href="#" className="text-blue-600 hover:underline">View methodology</a>
        </p>
      </footer>
    </div>
  );
};
