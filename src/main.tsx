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
  // A new deploy activates its worker straight away (skipWaiting + claim); reload once so the
  // page runs the matching code. Skipped on first install, when there was no worker before.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Home-screen apps resume from the background for days without a fresh load: check on resume.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(() => {
        /* offline support is progressive; the app works without it */
      });
  });
}
