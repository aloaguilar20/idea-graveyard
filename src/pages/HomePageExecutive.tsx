import React, { useState } from 'react';

interface HomePageExecutiveProps {
  onAnalyze: (url: string, mode: 'report' | 'coaching') => void;
  onViewGraveyard: () => void;
}

export const HomePageExecutive: React.FC<HomePageExecutiveProps> = ({ onAnalyze, onViewGraveyard }) => {
  const [input, setInput] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);

  const handleAnalyze = (mode: 'report' | 'coaching') => {
    if (input.trim()) {
      onAnalyze(input, mode);
    }
  };

  return (
    <div className="executive-body">
      {/* Executive Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="container max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gray-900 rounded-md flex items-center justify-center">
                <span className="text-white font-bold">IG</span>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Idea Graveyard</h1>
                <p className="text-sm text-gray-500">Evidence-Based Product Analysis</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <button className="executive-button executive-button-secondary text-sm">
                Settings
              </button>
              <button className="executive-button executive-button-primary text-sm">
                Sign In
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="container max-w-7xl mx-auto px-4 py-8">
        {/* Hero Section - Executive Article Format */}
        <section className="mb-12">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="executive-h1 mb-6">
              Evidence-Based Product Analysis
            </h1>
            <p className="executive-text-lead mb-8">
              Analyze your product against historical attempts. See what worked, what didn't, 
              and why — all backed by dated evidence. No predictions, only patterns.
            </p>
            
            {/* Executive Input */}
            <div className="mb-8">
              <div className={`executive-card mb-4 transition-all ${isInputFocused ? 'ring-2 ring-blue-500/20' : ''}`}>
                <label htmlFor="analysis-input" className="block text-sm font-medium text-gray-700 mb-2">
                  Enter Product URL or Describe Your Idea
                </label>
                <input
                  id="analysis-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                  placeholder="e.g., soferbible.app or describe your product concept..."
                  className="executive-input"
                  onKeyPress={(e) => e.key === 'Enter' && handleAnalyze('report')}
                />
              </div>
              
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => handleAnalyze('report')}
                  disabled={!input.trim()}
                  className={`executive-button executive-button-primary ${!input.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className="mr-2">📊</span>
                  Generate Executive Report
                </button>
                <button
                  onClick={() => handleAnalyze('coaching')}
                  disabled={!input.trim()}
                  className={`executive-button executive-button-secondary ${!input.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className="mr-2">💬</span>
                  Strategic Coaching Session
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Executive Stats */}
        <section className="mb-12">
          <h2 className="executive-h2 mb-6">Database Overview</h2>
          <div className="executive-grid mb-8">
            <div className="executive-stat-card">
              <div className="executive-stat-value">15</div>
              <div className="executive-stat-label">Total Historical Attempts</div>
              <div className="text-xs text-gray-500 mt-1">Across all verticals</div>
            </div>
            <div className="executive-stat-card">
              <div className="executive-stat-value text-green-600">8</div>
              <div className="executive-stat-label">Currently Active</div>
              <div className="text-xs text-gray-500 mt-1">53% survival rate</div>
            </div>
            <div className="executive-stat-card">
              <div className="executive-stat-value text-gray-600">7</div>
              <div className="executive-stat-label">Inactive/Closed</div>
              <div className="text-xs text-gray-500 mt-1">47% inactive rate</div>
            </div>
            <div className="executive-stat-card">
              <div className="executive-stat-value">3.2</div>
              <div className="executive-stat-label">Median Lifespan</div>
              <div className="text-xs text-gray-500 mt-1">Years before pivot/closure</div>
            </div>
          </div>
        </section>

        {/* Recent Analyses - Executive Format */}
        <section className="mb-12">
          <div className="executive-content-block-header">
            <h2 className="executive-content-block-title">Recent Analyses</h2>
            <div className="executive-content-block-meta">Last updated: 2 hours ago</div>
          </div>
          
          <div className="space-y-4">
            <AnalysisCardExecutive
              title="Sofer Bible Analysis"
              url="soferbible.app"
              status="Completed"
              baseRate="35% survival in category"
              gaps="4 critical gaps identified"
              evidenceStrength="strong"
              timeline="2 hours ago"
              onView={() => onAnalyze('soferbible.app', 'report')}
            />
            <AnalysisCardExecutive
              title="AI Recipe Generator"
              url="AI Recipe Generator"
              status="Completed"
              baseRate="18% survival in category"
              gaps="2 strong matches with survivors"
              evidenceStrength="moderate"
              timeline="1 day ago"
              onView={() => {}}
            />
            <AnalysisCardExecutive
              title="Gaming Console Analysis"
              url="🎮 Steam Deck"
              status="Completed"
              baseRate="17% survival (23 consoles)"
              gaps="Launch lineup gap detected"
              evidenceStrength="strong"
              timeline="3 days ago"
              onView={() => {}}
            />
          </div>
        </section>

        {/* CTA Section */}
        <section className="text-center mb-12">
          <div className="executive-card max-w-2xl mx-auto">
            <h3 className="executive-h3 mb-4">Explore Historical Analysis</h3>
            <p className="text-gray-600 mb-6">
              Visualize historical data in our interactive graveyard interface. 
              See patterns, timelines, and evidence across multiple verticals.
            </p>
            <button
              onClick={onViewGraveyard}
              className="executive-button executive-button-primary"
            >
              <span className="mr-2">📈</span>
              Access 3D Analysis Interface
            </button>
          </div>
        </section>

        {/* Methodological Information */}
        <section className="mb-12">
          <h2 className="executive-h2 mb-6">Methodology & Standards</h2>
          <div className="executive-grid">
            <div className="executive-card">
              <h4 className="executive-h4 mb-3">Evidence-Based Approach</h4>
              <p className="text-gray-600 mb-3">
                Every analysis cites specific evidence sources with dates. 
                No claims without verifiable sources.
              </p>
              <div className="flex gap-2 mt-4">
                <span className="executive-badge executive-badge-success">3+ Sources: 💎💎💎</span>
                <span className="executive-badge executive-badge-neutral">1 Source: 💎</span>
              </div>
            </div>
            <div className="executive-card">
              <h4 className="executive-h4 mb-3">Statistical Standards</h4>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Base rates only, no predictions</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Minimum 8 peers for statistical claims</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span>Correlation ≠ causation language</span>
                </li>
              </ul>
            </div>
            <div className="executive-card">
              <h4 className="executive-h4 mb-3">Cost Controls</h4>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Quick Analysis</span>
                    <span className="text-sm font-medium">~$0.10</span>
                  </div>
                  <div className="h-1 bg-gray-200 rounded-full">
                    <div className="h-full w-1/4 bg-blue-500 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Standard Report</span>
                    <span className="text-sm font-medium">~$0.25</span>
                  </div>
                  <div className="h-1 bg-gray-200 rounded-full">
                    <div className="h-full w-2/4 bg-blue-500 rounded-full"></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Deep Analysis</span>
                    <span className="text-sm font-medium">~$0.75</span>
                  </div>
                  <div className="h-1 bg-gray-200 rounded-full">
                    <div className="h-full w-full bg-blue-500 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-gray-200 pt-8">
          <div className="text-center text-gray-500 text-sm">
            <p className="mb-2">Built with Kiro • Evidence-first approach • No predictions, only patterns</p>
            <p>Kiroween Hackathon 2026 • Version 1.0</p>
          </div>
        </footer>
      </main>
    </div>
  );
};

interface AnalysisCardExecutiveProps {
  title: string;
  url: string;
  status: string;
  baseRate: string;
  gaps: string;
  evidenceStrength: 'strong' | 'moderate' | 'weak';
  timeline: string;
  onView: () => void;
}

const AnalysisCardExecutive: React.FC<AnalysisCardExecutiveProps> = ({
  title,
  url,
  status,
  baseRate,
  gaps,
  evidenceStrength,
  timeline,
  onView
}) => {
  const getStrengthBadge = () => {
    switch (evidenceStrength) {
      case 'strong':
        return <span className="executive-badge executive-badge-success">Strong Evidence 💎💎💎</span>;
      case 'moderate':
        return <span className="executive-badge executive-badge-neutral">Moderate Evidence 💎💎</span>;
      case 'weak':
        return <span className="executive-badge executive-badge-warning">Limited Evidence 💎</span>;
    }
  };

  return (
    <div 
      onClick={onView}
      className="executive-card cursor-pointer hover:shadow-elevated transition-shadow"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>
          <p className="text-sm text-gray-600">{url}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium px-2 py-1 bg-blue-50 text-blue-700 rounded-full">
            {status}
          </span>
          {getStrengthBadge()}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm text-gray-700 mb-1">
            <span className="font-medium">Base Rate:</span> {baseRate}
          </p>
          <p className="text-sm text-gray-700">
            <span className="font-medium">Key Gaps:</span> {gaps}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">{timeline}</p>
        </div>
      </div>
      
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <button className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            View Full Report →
          </button>
        </div>
      </div>
    </div>
  );
};

export default HomePageExecutive;