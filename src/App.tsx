import React, { useState } from 'react';
import { HomePage } from './pages/HomePage';
import { AnalysisPage } from './pages/AnalysisPage';
import { CoachingPage } from './pages/CoachingPage';
import { GraveyardPage } from './pages/GraveyardPage';

type Page = 'home' | 'analysis' | 'coaching' | 'graveyard';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [analysisUrl, setAnalysisUrl] = useState<string>('');

  const handleAnalyze = (url: string, mode: 'report' | 'coaching') => {
    setAnalysisUrl(url);
    if (mode === 'report') {
      setCurrentPage('analysis');
    } else {
      setCurrentPage('coaching');
    }
  };

  const handleViewGraveyard = () => {
    setCurrentPage('graveyard');
  };

  const handleBackToHome = () => {
    setCurrentPage('home');
  };

  return (
    <div className="app">
      {currentPage === 'home' && (
        <HomePage 
          onAnalyze={handleAnalyze}
          onViewGraveyard={handleViewGraveyard}
        />
      )}
      {currentPage === 'analysis' && (
        <AnalysisPage 
          url={analysisUrl}
          onBack={handleBackToHome}
        />
      )}
      {currentPage === 'coaching' && (
        <CoachingPage 
          url={analysisUrl}
          onBack={handleBackToHome}
        />
      )}
      {currentPage === 'graveyard' && (
        <GraveyardPage onBack={handleBackToHome} />
      )}
    </div>
  );
}

export default App;
