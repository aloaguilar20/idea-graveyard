import React from 'react';
import { GraveyardView3D } from '../ui/components/GraveyardView3D';

interface GraveyardPageProps {
  onBack: () => void;
}

export const GraveyardPage: React.FC<GraveyardPageProps> = ({ onBack }) => {
  const mockPeers = [
    { id: '1', name: 'BibleStudy.app', status: 'active' as const, yearsAlive: 4, url: 'https://biblestudy.app' },
    { id: '2', name: 'ScriptureAI', status: 'active' as const, yearsAlive: 3, url: '' },
    { id: '3', name: 'VerseMemory', status: 'active' as const, yearsAlive: 5, url: '' },
    { id: '4', name: 'BibleBot', status: 'inactive' as const, yearsAlive: 1.5, url: '' },
    { id: '5', name: 'HolyText', status: 'inactive' as const, yearsAlive: 0.8, url: '' },
    { id: '6', name: 'FaithAI', status: 'acquired' as const, yearsAlive: 2.3, url: '' },
    { id: '7', name: 'ScripturePro', status: 'inactive' as const, yearsAlive: 1.2, url: '' },
    { id: '8', name: 'BibleChat', status: 'active' as const, yearsAlive: 2, url: '' },
    { id: '9', name: 'VerseVault', status: 'inactive' as const, yearsAlive: 0.5, url: '' },
    { id: '10', name: 'HolyHelper', status: 'inactive' as const, yearsAlive: 1.8, url: '' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black">
      <div className="container max-w-7xl mx-auto px-4 py-6">
        <div className="mb-6 flex justify-between items-center">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <span>←</span>
            <span>Back to Home</span>
          </button>
          
          <h1 className="text-3xl font-serif">🪦 The Graveyard</h1>
          
          <button className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg hover:bg-gray-700 transition">
            2D View
          </button>
        </div>

        <div className="mb-6 text-center">
          <p className="text-gray-400">
            Navigate with mouse • Click tombstone for details • Taller = longer lived
          </p>
        </div>

        <GraveyardView3D 
          peers={mockPeers}
          onPeerClick={(peer) => {
            alert(`${peer.name}\nStatus: ${peer.status}\nLifespan: ${peer.yearsAlive} years`);
          }}
        />

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>✅ Green buildings = Active • 💀 Gray tombstones = Inactive • 💰 Amber = Acquired</p>
        </div>
      </div>
    </div>
  );
};
