import React, { useState } from 'react';
import { HomePageExecutive } from './pages/HomePageExecutive';
import { AnalysisPageExecutive } from './pages/AnalysisPageExecutive';
import { CoachingPage } from './pages/CoachingPage';
import { GraveyardPage } from './pages/GraveyardPage';
import './index-executive.css';

type Page = 'home' | 'analysis' | 'coaching' | 'graveyard';

function AppExecutive() {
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
    <div className="executive-body">
      {currentPage === 'home' && (
        <HomePageExecutive 
          onAnalyze={handleAnalyze}
          onViewGraveyard={handleViewGraveyard}
        />
      )}
      {currentPage === 'analysis' && (
        <AnalysisPageExecutive 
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

export default AppExecutive;