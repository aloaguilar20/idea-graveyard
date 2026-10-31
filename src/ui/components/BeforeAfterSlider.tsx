import React, { useState } from 'react';

interface Snapshot {
  date: string;
  imageUrl: string;
  changes: {
    headline?: { before: string; after: string };
    pricing?: { before: string; after: string };
    cta?: { before: string; after: string };
  };
}

interface BeforeAfterSliderProps {
  productName: string;
  beforeSnapshot: Snapshot;
  afterSnapshot: Snapshot;
  impactMetrics?: {
    label: string;
    before: string;
    after: string;
  }[];
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  productName,
  beforeSnapshot,
  afterSnapshot,
  impactMetrics
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  
  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => setIsDragging(false);
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    setSliderPosition(Math.max(0, Math.min(100, percentage)));
  };
  
  return (
    <div className="before-after-slider bg-white dark:bg-gray-800 rounded-lg p-6">
      <h3 className="text-xl font-bold mb-4">
        How {productName} Pivoted
      </h3>
      
      {/* Timeline indicator */}
      <div className="flex items-center justify-between mb-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>Before ({beforeSnapshot.date})</span>
        </div>
        <div className="flex-1 mx-4 h-1 bg-gradient-to-r from-red-500 to-green-500 rounded"></div>
        <div className="flex items-center gap-2">
          <span>After ({afterSnapshot.date})</span>
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
        </div>
      </div>
      
      {/* Image comparison */}
      <div 
        className="relative w-full h-96 overflow-hidden rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-ew-resize"
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Before image */}
        <div className="absolute inset-0">
          <img 
            src={beforeSnapshot.imageUrl} 
            alt={`${productName} before`}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded font-semibold text-sm">
            BEFORE
          </div>
        </div>
        
        {/* After image with clip */}
        <div 
          className="absolute inset-0"
          style={{
            clipPath: `inset(0 ${100 - sliderPosition}% 0 0)`
          }}
        >
          <img 
            src={afterSnapshot.imageUrl} 
            alt={`${productName} after`}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded font-semibold text-sm">
            AFTER
          </div>
        </div>
        
        {/* Slider handle */}
        <div 
          className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
          </div>
        </div>
      </div>
      
      {/* Change details */}
      <div className="mt-6 space-y-4">
        {beforeSnapshot.changes.headline && (
          <div className="change-item">
            <h4 className="font-semibold mb-2">Headline changed:</h4>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded border-l-4 border-red-500">
                <div className="text-xs text-red-600 dark:text-red-400 mb-1">BEFORE</div>
                <div className="text-sm line-through">{beforeSnapshot.changes.headline.before}</div>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded border-l-4 border-green-500">
                <div className="text-xs text-green-600 dark:text-green-400 mb-1">AFTER</div>
                <div className="text-sm font-semibold">{beforeSnapshot.changes.headline.after}</div>
              </div>
            </div>
          </div>
        )}
        
        {impactMetrics && impactMetrics.length > 0 && (
          <div className="impact-metrics p-4 bg-blue-50 dark:bg-blue-900/20 rounded">
            <h4 className="font-semibold mb-3">📊 Observed Impact:</h4>
            <div className="space-y-2">
              {impactMetrics.map((metric, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-sm">{metric.label}:</span>
                  <span className="font-mono">
                    <span className="text-red-600">{metric.before}</span>
                    {' → '}
                    <span className="text-green-600 font-bold">{metric.after}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="evidence-links flex gap-3 text-sm">
          <a href="#" className="flex items-center gap-1 text-blue-600 hover:underline">
            🔗 Wayback: Before
          </a>
          <a href="#" className="flex items-center gap-1 text-blue-600 hover:underline">
            🔗 Wayback: After
          </a>
          <a href="#" className="flex items-center gap-1 text-blue-600 hover:underline">
            🔗 GitHub commits
          </a>
        </div>
      </div>
    </div>
  );
};
