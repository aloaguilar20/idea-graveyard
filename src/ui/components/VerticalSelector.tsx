import React, { useState } from 'react';
import { softwareVertical } from '../../verticals/software/config';
import { gamingConsolesVertical } from '../../verticals/gaming-consoles/config';
import { VerticalPack } from '../../types/vertical';

const VERTICALS: VerticalPack[] = [
  softwareVertical,
  gamingConsolesVertical,
  // More verticals to be added...
];

export const VerticalSelector: React.FC = () => {
  const [selected, setSelected] = useState<string>(softwareVertical.id);
  
  const selectedVertical = VERTICALS.find(v => v.id === selected);
  
  return (
    <div className="vertical-selector">
      <h2 className="text-2xl font-bold mb-6">Choose Your Industry</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {VERTICALS.map((vertical) => (
          <button
            key={vertical.id}
            onClick={() => setSelected(vertical.id)}
            className={`
              vertical-card p-6 rounded-lg border-2 transition-all
              ${selected === vertical.id 
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                : 'border-gray-300 hover:border-gray-400 dark:border-gray-700'
              }
            `}
          >
            <div className="text-4xl mb-3">{vertical.ui.icon}</div>
            <h3 className="font-semibold text-lg mb-2">{vertical.name}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {vertical.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {vertical.attemptDefinition.successMetrics.slice(0, 3).map(metric => (
                <span 
                  key={metric}
                  className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700"
                >
                  {metric}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
      
      {selectedVertical && (
        <div className="selected-vertical-info p-6 border rounded-lg bg-white dark:bg-gray-800">
          <h3 className="text-xl font-semibold mb-4">
            {selectedVertical.ui.icon} {selectedVertical.name}
          </h3>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-2">What we analyze:</h4>
              <p className="text-gray-700 dark:text-gray-300">
                {selectedVertical.attemptDefinition.what}
              </p>
              
              <h4 className="font-semibold mt-4 mb-2">Typical lifespan:</h4>
              <p className="text-gray-700 dark:text-gray-300">
                {selectedVertical.attemptDefinition.lifespan.min} - {selectedVertical.attemptDefinition.lifespan.max} years
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Data sources:</h4>
              <ul className="space-y-1">
                {selectedVertical.dataSources
                  .filter(ds => ds.priority === 'high')
                  .map(ds => (
                    <li key={ds.id} className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      <span>{ds.name}</span>
                    </li>
                  ))
                }
              </ul>
            </div>
          </div>
          
          <button 
            className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Continue with {selectedVertical.name}
          </button>
        </div>
      )}
    </div>
  );
};
