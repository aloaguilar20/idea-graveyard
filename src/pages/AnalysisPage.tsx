import React from 'react';
import { AnalysisReport } from '../ui/components/AnalysisReport';

interface AnalysisPageProps {
  url: string;
  onBack: () => void;
}

export const AnalysisPage: React.FC<AnalysisPageProps> = ({ url, onBack }) => {
  // Mock data
  const mockData = {
    productUrl: url,
    productName: url.includes('soferbible') ? 'Sofer Bible' : 'Your Product',
    baseRate: {
      total: 15,
      active: 8,
      inactive: 7,
      medianLifespan: 3.2
    },
    gaps: [
      {
        category: 'Messaging',
        description: '7 of 8 survivors use action-oriented headlines. Your headline is feature-focused.',
        evidence: [
          'BibleStudy.app: "Master Scripture in 5 Minutes Daily"',
          'VerseMemory: "Never Forget Another Bible Verse"',
          'ScriptureAI: "Understand Any Passage Instantly"'
        ],
        strength: 'strong' as const,
        sources: [
          { url: 'https://web.archive.org/...', date: '2023-03-01' },
          { url: 'https://web.archive.org/...', date: '2023-04-15' }
        ]
      },
      {
        category: 'Pricing',
        description: 'All 8 survivors offer freemium model. Your page shows paid-only.',
        evidence: [
          '8/8 survivors: Free tier available',
          'Average free tier: 50 verses/month',
          'Conversion to paid: After 30 days typical'
        ],
        strength: 'strong' as const,
        sources: [
          { url: 'https://...', date: '2024-01-10' }
        ]
      }
    ],
    recommendations: [
      {
        priority: 'high' as const,
        title: 'Switch to action-oriented headline',
        description: 'Replace "Study the Bible with AI" with an outcome-focused headline like "Understand Scripture in 5 Minutes Daily"',
        evidence: '7/8 survivors changed to action headlines within first 6 months',
        examples: [
          'BibleStudy.app changed from "AI Bible Tool" to "Master Scripture Daily"',
          'VerseMemory pivoted from "Bible Memorization App" to "Never Forget Another Verse"'
        ]
      },
      {
        priority: 'high' as const,
        title: 'Add freemium tier',
        description: 'All active survivors offer a free tier. This reduces friction for first-time users.',
        evidence: '8/8 survivors have free tier. 0/7 dead products had free tier at launch.',
        examples: [
          'Typical free tier: 50-100 verses/month',
          'Conversion happens after 30-60 days of use'
        ]
      },
      {
        priority: 'medium' as const,
        title: 'Launch in niche community first',
        description: 'Target r/Christianity or similar before Product Hunt.',
        evidence: '6/8 survivors launched in r/Christianity or church networks first',
        examples: [
          'BibleStudy.app: 100+ upvotes on r/Christianity launch',
          'VerseMemory: Private beta via 3 megachurches'
        ]
      }
    ],
    survivors: [
      {
        name: 'BibleStudy.app',
        snapshots: {
          before: {
            date: '2023-01-15',
            imageUrl: 'https://placehold.co/800x600/1f2937/ffffff?text=Before+Screenshot',
          },
          after: {
            date: '2023-08-20',
            imageUrl: 'https://placehold.co/800x600/10b981/ffffff?text=After+Screenshot',
          }
        },
        changes: {
          headline: {
            before: 'AI-Powered Bible Study Tool',
            after: 'Master Scripture in 5 Minutes Daily'
          },
          pricing: {
            before: '$9.99/mo',
            after: 'Free + $4.99/mo Premium'
          }
        },
        metrics: [
          { label: 'GitHub Stars', before: '12', after: '847' },
          { label: 'Monthly Users', before: '100', after: '12,500' }
        ]
      }
    ]
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-950">
      <div className="container max-w-7xl mx-auto px-4 py-6">
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white transition"
        >
          <span>←</span>
          <span>Back to Home</span>
        </button>
        
        <AnalysisReport {...mockData} />
      </div>
    </div>
  );
};
