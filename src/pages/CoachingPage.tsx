import React from 'react';
import { CoachingInterface } from '../ui/components/CoachingInterface';

interface CoachingPageProps {
  url: string;
  onBack: () => void;
}

export const CoachingPage: React.FC<CoachingPageProps> = ({ url, onBack }) => {
  return (
    <div className="h-screen flex flex-col">
      <div className="bg-gray-900 border-b border-gray-700 px-4 py-2">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition text-sm"
        >
          <span>←</span>
          <span>Back to Home</span>
        </button>
      </div>
      
      <CoachingInterface 
        productUrl={url}
        onComplete={(summary) => {
          console.log('Coaching complete:', summary);
          onBack();
        }}
      />
    </div>
  );
};
