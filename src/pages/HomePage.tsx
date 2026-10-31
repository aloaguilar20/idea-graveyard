import React, { useState, useRef, useEffect } from 'react';

interface HomePageProps {
  onAnalyze: (url: string, mode: 'report' | 'coaching') => void;
  onViewGraveyard: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onAnalyze, onViewGraveyard }) => {
  const [input, setInput] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  const handleAnalyze = (mode: 'report' | 'coaching') => {
    if (input.trim()) {
      onAnalyze(input, mode);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="container max-w-6xl mx-auto px-4 py-6">
        {/* Header with glassmorphism */}
        <header className="glass-card flex justify-between items-center py-6 mb-12 sticky top-4 z-10">
          <div className="flex items-center gap-3">
            <span className="text-4xl animate-float">🪦</span>
            <span className="font-display gradient-text">Idea Graveyard</span>
          </div>
          <nav className="flex gap-4">
            <button className="btn-ghost group">
              <span className="group-hover:rotate-90 transition-transform inline-block">⚙️</span>
              <span className="ml-2">Settings</span>
            </button>
            <button className="btn-primary">
              Sign In
            </button>
          </nav>
        </header>

        {/* Hero with scroll-driven animation */}
        <section ref={heroRef} className="text-center my-16 scroll-reveal">
          <h1 className="font-display gradient-text mb-6 leading-tight">
            Evidence-Based Product Analysis
          </h1>
          <p className="text-step-0 text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            Analyze your product against historical attempts. See what worked, what didn't, 
            and why — all backed by dated evidence.
          </p>
        </section>

        {/* Input Section with enhanced glassmorphism */}
        <section className={`glass-card-strong mb-12 transition-all duration-500 ${isInputFocused ? 'ring-2 ring-blue-500/50 scale-[1.02]' : ''}`}>
          <div className="mb-6">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              placeholder="Enter product URL (e.g., soferbible.app) or describe your idea..."
              className="w-full px-6 py-4 bg-gray-900/50 border-2 border-gray-700/50 rounded-xl text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:bg-gray-900/70 transition-all text-step-0 backdrop-blur-sm"
              onKeyPress={(e) => e.key === 'Enter' && handleAnalyze('report')}
            />
          </div>
          <div className="flex gap-4 justify-center flex-wrap">
            <button
              onClick={() => handleAnalyze('report')}
              disabled={!input.trim()}
              className="btn-primary group"
            >
              <span className="group-hover:scale-110 transition-transform inline-block">📊</span>
              <span className="ml-2">Analyze Report</span>
            </button>
            <button
              onClick={() => handleAnalyze('coaching')}
              disabled={!input.trim()}
              className="btn-secondary group"
            >
              <span className="group-hover:scale-110 transition-transform inline-block">💬</span>
              <span className="ml-2">Coach Me</span>
            </button>
          </div>
        </section>

        {/* Stats with bento grid layout */}
        <section className="bento-grid mb-12">
          <StatsCard
            icon="🪦"
            value="15"
            label="Total Attempts"
            color="blue"
            trend="+3 this month"
          />
          <StatsCard
            icon="✅"
            value="8"
            label="Still Active"
            color="green"
            trend="53% survival"
          />
          <StatsCard
            icon="⚰️"
            value="7"
            label="Inactive"
            color="gray"
            trend="47% shutdown"
          />
        </section>

        {/* Recent Analyses with enhanced cards */}
        <section className="mb-12">
          <h2 className="font-display text-step-2 mb-6 flex items-center gap-3">
            <span className="animate-float">📁</span>
            Recent Analyses
          </h2>
          <div className="space-y-4">
            <AnalysisCard
              url="soferbible.app"
              baseRate="35% survival"
              gaps="4 critical gaps identified"
              evidenceStrength="strong"
              timeAgo="2 hours ago"
              onClick={() => onAnalyze('soferbible.app', 'report')}
            />
            <AnalysisCard
              url="AI Recipe Generator"
              baseRate="18% survival"
              gaps="2 strong matches with survivors"
              evidenceStrength="moderate"
              timeAgo="1 day ago"
              onClick={() => {}}
            />
            <AnalysisCard
              url="🎮 Steam Deck (Gaming Console)"
              baseRate="17% survival (23 consoles)"
              gaps="Launch lineup gap detected"
              evidenceStrength="strong"
              timeAgo="3 days ago"
              onClick={() => {}}
            />
          </div>
        </section>

        {/* CTA for 3D Graveyard with enhanced gradient */}
        <section className="text-center mb-12">
          <button
            onClick={onViewGraveyard}
            className="btn-gradient group relative overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-2">
              <span className="group-hover:scale-125 transition-transform inline-block">🏛️</span>
              <span>Explore 3D Graveyard</span>
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-blue-600 to-purple-600 bg-size-200 animate-shimmer opacity-50"></div>
          </button>
        </section>

        {/* Footer with refined spacing */}
        <footer className="text-center py-8 border-t border-gray-800/50 text-gray-500 text-step--1">
          <p>Built with Kiro • Evidence-first approach • No predictions, only patterns</p>
          <p className="mt-2">Kiroween Hackathon 2026</p>
        </footer>
      </div>
    </div>
  );
};

interface StatsCardProps {
  icon: string;
  value: string;
  label: string;
  color: 'blue' | 'green' | 'gray';
  trend: string;
}

const StatsCard: React.FC<StatsCardProps> = ({ icon, value, label, color, trend }) => {
  const colorClasses = {
    blue: 'hover:border-blue-500 text-blue-500',
    green: 'hover:border-green-500 text-green-500',
    gray: 'hover:border-gray-500 text-gray-500'
  };

  return (
    <div className={`glass-card text-center group cursor-pointer transition-all hover:scale-105 ${colorClasses[color]}`}>
      <div className="text-5xl mb-3 animate-float group-hover:scale-110 transition-transform inline-block">{icon}</div>
      <div className={`text-step-3 font-bold mb-2 ${colorClasses[color].split(' ')[1]}`}>{value}</div>
      <div className="text-gray-400 text-step--1 mb-1">{label}</div>
      <div className="text-gray-500 text-step--2">{trend}</div>
    </div>
  );
};

interface AnalysisCardProps {
  url: string;
  baseRate: string;
  gaps: string;
  evidenceStrength: 'strong' | 'moderate' | 'weak';
  timeAgo: string;
  onClick: () => void;
}

const AnalysisCard: React.FC<AnalysisCardProps> = ({
  url,
  baseRate,
  gaps,
  evidenceStrength,
  timeAgo,
  onClick
}) => {
  const getBadgeColor = () => {
    switch (evidenceStrength) {
      case 'strong': return 'bg-green-900/30 text-green-400 border-green-700/50';
      case 'moderate': return 'bg-blue-900/30 text-blue-400 border-blue-700/50';
      case 'weak': return 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50';
    }
  };

  const getEvidenceIcon = () => {
    switch (evidenceStrength) {
      case 'strong': return '💎💎💎';
      case 'moderate': return '💎💎';
      case 'weak': return '💎';
    }
  };

  return (
    <div
      onClick={onClick}
      className="glass-card group cursor-pointer hover:scale-[1.01] transition-all"
    >
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          <h3 className="text-step-1 font-semibold mb-3 group-hover:text-blue-400 transition-colors">
            {url}
          </h3>
          <div className="flex flex-wrap gap-4 text-step--1 text-gray-400">
            <div className="flex items-center gap-2">
              <span className="group-hover:scale-125 transition-transform inline-block">📊</span>
              <span>Base Rate: {baseRate}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="group-hover:scale-125 transition-transform inline-block">⚠️</span>
              <span>{gaps}</span>
            </div>
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-sm ${getBadgeColor()}`}>
              <span>{getEvidenceIcon()}</span>
              <span className="text-xs font-semibold">
                {evidenceStrength.charAt(0).toUpperCase() + evidenceStrength.slice(1)} Evidence
              </span>
            </div>
          </div>
        </div>
        <div className="text-gray-500 text-step--1 shrink-0">
          {timeAgo}
        </div>
      </div>
    </div>
  );
};
