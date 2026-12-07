import { lazy, Suspense, useEffect } from 'react';
import { match, useRouter } from './lib/router';
import { useStore } from './lib/store';
import { useSync } from './lib/sync/SyncProvider';
import { Layout } from './components/Layout';
import { Onboarding } from './components/Onboarding';
import { Loading, NotFound } from './components/States';
import { TodayPage } from './features/today/TodayPage';

// Today renders immediately; every other page is its own chunk.
const CommutePage = lazy(() => import('./features/commute/CommutePage').then((m) => ({ default: m.CommutePage })));
const ReaderPage = lazy(() => import('./features/reader/ReaderPage').then((m) => ({ default: m.ReaderPage })));
const DsaPage = lazy(() => import('./features/dsa/DsaPage').then((m) => ({ default: m.DsaPage })));
const ChallengePage = lazy(() => import('./features/dsa/ChallengePage').then((m) => ({ default: m.ChallengePage })));
const DesignPage = lazy(() => import('./features/design/DesignPage').then((m) => ({ default: m.DesignPage })));
const DesignLabPage = lazy(() => import('./features/design/DesignLabPage').then((m) => ({ default: m.DesignLabPage })));
const GymPage = lazy(() => import('./features/gym/GymPage').then((m) => ({ default: m.GymPage })));
const GamePage = lazy(() => import('./features/gym/GamePage').then((m) => ({ default: m.GamePage })));
const RadarPage = lazy(() => import('./features/radar/RadarPage').then((m) => ({ default: m.RadarPage })));
const LibraryPage = lazy(() => import('./features/library/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const ProgressPage = lazy(() => import('./features/progress/ProgressPage').then((m) => ({ default: m.ProgressPage })));
const SavedPage = lazy(() => import('./features/saved/SavedPage').then((m) => ({ default: m.SavedPage })));
const PracticePage = lazy(() => import('./features/practice/PracticePage').then((m) => ({ default: m.PracticePage })));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function route(path: string) {
  let p: Record<string, string> | null;
  if (match('/', path)) return <TodayPage />;
  if ((p = match('/read/:date/:id', path))) return <ReaderPage key={path} date={p.date!} id={p.id!} />;
  if (match('/dsa', path)) return <DsaPage />;
  if ((p = match('/dsa/:date/:id', path))) return <ChallengePage key={path} date={p.date!} id={p.id!} />;
  if (match('/design', path)) return <DesignPage />;
  if ((p = match('/design/:date/:id', path))) return <DesignLabPage key={path} date={p.date!} id={p.id!} />;
  if (match('/gym', path)) return <GymPage />;
  if ((p = match('/gym/:gameId', path))) return <GamePage key={path} gameId={p.gameId!} />;
  if ((p = match('/practice/:date/:id', path))) return <PracticePage key={path} date={p.date!} id={p.id!} />;
  if (match('/radar', path)) return <RadarPage />;
  if (match('/library', path)) return <LibraryPage />;
  if (match('/progress', path)) return <ProgressPage />;
  if (match('/saved', path)) return <SavedPage />;
  if (match('/settings', path)) return <SettingsPage />;
  return <NotFound />;
}

export function App() {
  const { path } = useRouter();
  const { status, data } = useStore();
  const { pendingLink } = useSync();
  useHashScroll(path, status === 'ready');
  if (status === 'loading') return null;
  const commute = match('/commute', path) !== null;
  return (
    <>
      <Layout chromeless={commute}>
        <Suspense fallback={<Loading label="Loading…" />}>{commute ? <CommutePage /> : route(path)}</Suspense>
      </Layout>
      {/* A scanned sync link brings preferences from the other device, so skip the welcome. */}
      {!data.prefs.onboarded && !pendingLink && <Onboarding />}
    </>
  );
}

/** Deep links like /design/…#architecture: scroll once the lazy page has rendered. */
function useHashScroll(path: string, ready: boolean) {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!ready || !id) return;
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 40) {
        clearInterval(timer);
        el?.scrollIntoView();
      }
    }, 50);
    return () => clearInterval(timer);
  }, [path, ready]);
}
