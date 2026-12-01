import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './styles/app.css';
import { App } from './App';
import { RouterProvider } from './lib/router';
import { StoreProvider } from './lib/store';
import { EditionsProvider } from './lib/editionContext';
import { SyncProvider } from './lib/sync/SyncProvider';
import { applyTheme, readThemePref } from './lib/hooks';

applyTheme(readThemePref());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider>
      <StoreProvider>
        <SyncProvider>
          <EditionsProvider>
            <App />
          </EditionsProvider>
        </SyncProvider>
      </StoreProvider>
    </RouterProvider>
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline support is progressive; the app works without it */
    });
  });
}
