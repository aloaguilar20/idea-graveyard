import React from 'react';
import ReactDOM from 'react-dom/client';

// Toggle between executive and original UI
// Change USE_EXECUTIVE to true/false to switch UI styles
const USE_EXECUTIVE = true;

// Dynamically load the appropriate app
const loadApp = async () => {
  if (USE_EXECUTIVE) {
    const { default: AppExecutive } = await import('./AppExecutive');
    import('./index-executive.css');
    return AppExecutive;
  } else {
    const { default: App } = await import('./App');
    import('./index.css');
    return App;
  }
};

// Bootstrap the app
loadApp().then((AppComponent) => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <AppComponent />
    </React.StrictMode>,
  );
});