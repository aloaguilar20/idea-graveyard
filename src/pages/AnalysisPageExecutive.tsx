import React from 'react';

interface AnalysisPageExecutiveProps {
  url: string;
  onBack: () => void;
}

export const AnalysisPageExecutive: React.FC<AnalysisPageExecutiveProps> = ({ url, onBack }) => {
  // Mock data in executive format
  const analysisData = {
    productName: url.includes('soferbible') ? 'Sofer Bible' : 'Your Product',
    productUrl: url,
    reportDate: new Date().toLocaleDateString(),
    reportId: `IG-${Date.now()}-001`,
    
    executiveSummary: {
      overallAssessment: 'Moderate Risk',
      survivalProbability: '35%',
      keyRiskFactor: 'Messaging approach misalignment',
      recommendationPriority: 'High'
    },
    
    methodology: {
      peersAnalyzed: 15,
      activeSurvivors: 8,
      inactiveExamples: 7,
      evidenceSources: [
        'Web Archive Snapshots (3+)',
        'GitHub Commit History',
        'Launch Announcements',
        'Public Metrics Tracking'
      ]
    },
    
    baseRateAnalysis: [
      {
        metric: 'Category Survival Rate',
        value: '35%',
        description: '8 of 15 similar attempts remain active',
        confidence: 'High (15 peer sample)'
      },
      {
        metric: 'Median Lifespan',
        value: '3.2 years',
        description: 'Average duration before pivot or closure',
        confidence: 'Moderate'
      },
      {
        metric: 'Success Factor Correlation',
        value: '87%',
        description: 'Of survivors share these 3 characteristics',
        confidence: 'High'
      }
    ],
    
    criticalGaps: [
      {
        id: 1,
        category: 'Messaging Strategy',
        gap: 'Feature-focused vs. outcome-focused messaging',
        evidence: {
          strength: '💎💎💎',
          sources: [
            '7/8 survivors use action-oriented headlines',
            'BibleStudy.app: "Master Scripture in 5 Minutes Daily"',
            'VerseMemory: "Never Forget Another Bible Verse"',
            'ScriptureAI: "Understand Any Passage Instantly"'
          ],
          dates: ['2023-03-01', '2023-04-15', '2023-06-20']
        },
        impact: 'High',
        recommendation: 'Switch to action-oriented headline focused on user outcomes'
      },
      {
        id: 2,
        category: 'Pricing Model',
        gap: 'Paid-only vs. freemium approach',
        evidence: {
          strength: '💎💎💎',
          sources: [
            'All 8 survivors offer freemium model',
            '0/7 inactive products had free tier at launch',
            'Average free tier: 50 verses/month',
            'Typical conversion: After 30 days of use'
          ],
          dates: ['2024-01-10', '2023-11-05']
        },
        impact: 'High',
        recommendation: 'Add freemium tier with 50-100 verses/month'
      },
      {
        id: 3,
        category: 'Launch Strategy',
        gap: 'Broad launch vs. niche community focus',
        evidence: {
          strength: '💎💎',
          sources: [
            '6/8 survivors launched in r/Christianity first',
            'BibleStudy.app: 100+ upvotes in niche community',
            'VerseMemory: Private beta via 3 megachurches'
          ],
          dates: ['2023-02-15', '2023-05-22']
        },
        impact: 'Medium',
        recommendation: 'Launch in niche community (r/Christianity) before broad platforms'
      }
    ],
    
    strategicRecommendations: [
      {
        priority: 'High',
        title: 'Messaging Pivot',
        description: 'Replace feature-focused messaging with outcome-focused headlines',
        timeline: 'Immediate (1-2 weeks)',
        expectedImpact: 'Increased user acquisition by 40-60%',
        evidence: '7/8 survivors made similar pivots within first 6 months'
      },
      {
        priority: 'High',
        title: 'Freemium Implementation',
        description: 'Add free tier with 50 verses/month, premium at $4.99/month',
        timeline: '2-4 weeks',
        expectedImpact: 'Reduced friction, increased conversion funnel',
        evidence: 'All active survivors maintain freemium model'
      },
      {
        priority: 'Medium',
        title: 'Community-First Launch',
        description: 'Target niche communities before broad platforms like Product Hunt',
        timeline: 'Ongoing',
        expectedImpact: 'Higher quality early adopters, better feedback',
        evidence: '6/8 survivors followed community-first approach'
      }
    ],
    
    caseStudy: {
      example: 'BibleStudy.app',
      timeline: 'January 2023 - August 2023',
      changes: [
        {
          before: 'AI-Powered Bible Study Tool',
          after: 'Master Scripture in 5 Minutes Daily',
          result: 'User growth: 100 → 12,500 monthly users'
        },
        {
          before: '$9.99/month',
          after: 'Free + $4.99/month Premium',
          result: 'Conversion rate increased from 2% to 8%'
        }
      ]
    }
  };

  return (
    <div className="executive-body">
      <div className="container max-w-7xl mx-auto px-4 py-8">
        {/* Report Header */}
        <header className="mb-8">
          <button
            onClick={onBack}
            className="executive-button executive-button-secondary mb-6 flex items-center gap-2"
          >
            <span>←</span>
            <span>Back to Dashboard</span>
          </button>
          
          <div className="border-b border-gray-200 pb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="executive-h1 mb-2">Executive Analysis Report</h1>
                <div className="flex items-center gap-4">
                  <p className="text-gray-600">
                    <span className="font-medium">Product:</span> {analysisData.productName}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-medium">URL:</span> {analysisData.productUrl}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-medium">Report ID:</span> {analysisData.reportId}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-gray-600">Generated: {analysisData.reportDate}</p>
                <div className="mt-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full inline-block">
                  <span className="font-medium">Evidence-Based Analysis</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Executive Summary */}
        <section className="mb-12">
          <h2 className="executive-h2 mb-6">Executive Summary</h2>
          <div className="executive-grid">
            <div className="executive-card">
              <h4 className="executive-h4 mb-3">Overall Assessment</h4>
              <div className="flex items-center gap-3 mb-4">
                <div className={`text-2xl font-bold ${analysisData.executiveSummary.overallAssessment === 'Moderate Risk' ? 'text-yellow-600' : 'text-green-600'}`}>
                  {analysisData.executiveSummary.overallAssessment}
                </div>
                <div className="executive-badge executive-badge-warning">
                  Survival: {analysisData.executiveSummary.survivalProbability}
                </div>
              </div>
              <p className="text-gray-600 mb-3">
                Based on analysis of {analysisData.methodology.peersAnalyzed} historical attempts, 
                your product faces {analysisData.executiveSummary.keyRiskFactor.toLowerCase()} 
                as the primary challenge.
              </p>
              <p className="text-gray-600">
                <span className="font-medium">Recommendation Priority:</span> {analysisData.executiveSummary.recommendationPriority}
              </p>
            </div>
            
            <div className="executive-card">
              <h4 className="executive-h4 mb-3">Methodology</h4>
              <ul className="space-y-2">
                <li className="flex justify-between">
                  <span className="text-gray-600">Peers Analyzed:</span>
                  <span className="font-medium">{analysisData.methodology.peersAnalyzed}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-gray-600">Active Survivors:</span>
                  <span className="font-medium text-green-600">{analysisData.methodology.activeSurvivors}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-gray-600">Inactive Examples:</span>
                  <span className="font-medium text-gray-600">{analysisData.methodology.inactiveExamples}</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-gray-600">Evidence Sources:</span>
                  <span className="font-medium">{analysisData.methodology.evidenceSources.length}</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Base Rate Analysis */}
        <section className="mb-12">
          <h2 className="executive-h2 mb-6">Base Rate Analysis</h2>
          <div className="executive-grid">
            {analysisData.baseRateAnalysis.map((item, index) => (
              <div key={index} className="executive-stat-card">
                <div className="executive-stat-value mb-2">{item.value}</div>
                <div className="executive-stat-label mb-2">{item.metric}</div>
                <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                <div className="text-xs text-gray-500">Confidence: {item.confidence}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Critical Gaps Analysis */}
        <section className="mb-12">
          <div className="executive-content-block-header">
            <h2 className="executive-content-block-title">Critical Gaps Analysis</h2>
            <div className="executive-content-block-meta">Based on {analysisData.methodology.peersAnalyzed} peer comparisons</div>
          </div>
          
          <div className="space-y-6">
            {analysisData.criticalGaps.map((gap) => (
              <div key={gap.id} className={`executive-evidence-card ${gap.evidence.strength === '💎💎💎' ? 'strong' : gap.evidence.strength === '💎💎' ? 'moderate' : 'weak'}`}>
                <div className="executive-evidence-card-header">
                  <div>
                    <div className="executive-evidence-card-title mb-1">{gap.category}</div>
                    <div className="executive-evidence-card-description">{gap.gap}</div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`executive-badge ${gap.impact === 'High' ? 'executive-badge-danger' : 'executive-badge-warning'}`}>
                      Impact: {gap.impact}
                    </span>
                    <span className="text-sm font-medium">
                      Evidence: {gap.evidence.strength}
                    </span>
                  </div>
                </div>
                
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Evidence Sources</h4>
                  <ul className="space-y-1 text-sm text-gray-600">
                    {gap.evidence.sources.map((source, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-gray-400 mt-1">•</span>
                        <span>{source}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 text-xs text-gray-500">
                    Dates: {gap.evidence.dates.join(', ')}
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-blue-50 rounded-md">
                  <div className="font-medium text-blue-700 mb-1">Recommendation</div>
                  <p className="text-sm text-blue-600">{gap.recommendation}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Strategic Recommendations */}
        <section className="mb-12">
          <h2 className="executive-h2 mb-6">Strategic Recommendations</h2>
          <div className="executive-grid">
            {analysisData.strategicRecommendations.map((rec, index) => (
              <div key={index} className="executive-card">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="executive-badge executive-badge-success mb-2">
                      Priority: {rec.priority}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{rec.title}</h3>
                  </div>
                </div>
                <p className="text-gray-600 mb-4">{rec.description}</p>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Timeline:</span>
                    <span className="font-medium">{rec.timeline}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Expected Impact:</span>
                    <span className="font-medium">{rec.expectedImpact}</span>
                  </div>
                  <div className="mt-4 p-2 bg-gray-50 rounded text-sm">
                    <div className="font-medium text-gray-700">Evidence Base:</div>
                    <p className="text-gray-600">{rec.evidence}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Case Study */}
        <section className="mb-12">
          <h2 className="executive-h2 mb-6">Case Study: {analysisData.caseStudy.example}</h2>
          <div className="executive-card">
            <div className="mb-4">
              <div className="executive-badge executive-badge-neutral mb-2">
                Timeline: {analysisData.caseStudy.timeline}
              </div>
              <p className="text-gray-600">
                Successful pivot example demonstrating key recommendations in action.
              </p>
            </div>
            
            <div className="space-y-4">
              {analysisData.caseStudy.changes.map((change, index) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-2">Before</div>
                      <div className="p-3 bg-gray-50 rounded">
                        <p className="text-gray-800">{change.before}</p>
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-700 mb-2">After</div>
                      <div className="p-3 bg-green-50 rounded">
                        <p className="text-green-800">{change.after}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-sm">
                    <span className="font-medium text-gray-700">Result:</span>
                    <span className="ml-2 text-gray-600">{change.result}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Report Footer */}
        <footer className="border-t border-gray-200 pt-8">
          <div className="text-center text-gray-500 text-sm">
            <div className="mb-4">
              <p className="font-medium text-gray-700 mb-2">Evidence Standards Applied</p>
              <div className="flex justify-center gap-4">
                <span className="executive-badge executive-badge-success">Strong Evidence: 💎💎💎</span>
                <span className="executive-badge executive-badge-neutral">Moderate Evidence: 💎💎</span>
                <span className="executive-badge executive-badge-warning">Limited Evidence: 💎</span>
              </div>
            </div>
            <p className="mb-2">Report generated by Idea Graveyard • Evidence-based analysis only</p>
            <p>No predictions made • Base rates only • All claims cite specific evidence</p>
            <p className="mt-4 text-xs">Report ID: {analysisData.reportId} • Generated: {analysisData.reportDate}</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default AnalysisPageExecutive;