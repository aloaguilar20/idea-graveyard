import { lazy, Suspense, useState } from 'react';
import { HomePage } from './pages/HomePage';
import { AnalysisPage } from './pages/AnalysisPage';
import { CoachingPage } from './pages/CoachingPage';

// Three.js is heavy: keep it out of the initial bundle (steering/tech.md).
const GraveyardPage = lazy(() =>
  import('./pages/GraveyardPage').then((m) => ({ default: m.GraveyardPage })),
);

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
        <Suspense fallback={<p role="status">Loading 3D graveyard…</p>}>
          <GraveyardPage onBack={handleBackToHome} />
        </Suspense>
      )}
    </div>
  );
}

export default App;
