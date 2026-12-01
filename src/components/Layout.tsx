import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouter } from '../lib/router';
import { useOnline, useTheme } from '../lib/hooks';
import { useStore } from '../lib/store';
import { BrandMark, Icon, type IconName } from './Icon';
import { CommandPalette } from './CommandPalette';

export const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: "Today's Edition", icon: 'home' },
  { to: '/library', label: 'Library', icon: 'library' },
  { to: '/dsa', label: 'DSA Practice', icon: 'code' },
  { to: '/design', label: 'System Design', icon: 'layers' },
  { to: '/gym', label: 'Brain Gym', icon: 'puzzle' },
  { to: '/radar', label: 'Tech Radar', icon: 'radar' },
  { to: '/progress', label: 'My Progress', icon: 'chart' },
  { to: '/saved', label: 'Bookmarks & Notes', icon: 'bookmark' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

const BOTTOM: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Edition', icon: 'home' },
  { to: '/dsa', label: 'Practice', icon: 'code' },
  { to: '/design', label: 'Lab', icon: 'layers' },
  { to: '/gym', label: 'Games', icon: 'puzzle' },
  { to: '/saved', label: 'Saved', icon: 'bookmark' },
];

function isActive(path: string, to: string) {
  const p = path.split(/[?#]/)[0]!;
  if (to === '/') return p === '/' || p.startsWith('/read') || p.startsWith('/commute');
  return p === to || p.startsWith(`${to}/`);
}

function ThemeButton() {
  const { pref, isDark: dark, setPref } = useTheme();
  return (
    <button type="button" className="btn btn-ghost btn-icon" onClick={() => setPref(dark ? 'light' : 'dark')} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={`Theme: ${pref}`}>
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}

export function Layout({ children, chromeless = false }: { children: ReactNode; chromeless?: boolean }) {
  const { path } = useRouter();
  const online = useOnline();
  const { storageError } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const banners = (
    <>
      {!online && (
        <div className="banner banner-info" role="status">
          <Icon name="offline" size={18} />
          <span>You're offline. Saved editions, visualizations and Brain Gym still work. Source links and new editions need a connection.</span>
        </div>
      )}
      {storageError && (
        <div className="banner banner-warn" role="alert">
          <span>{storageError}</span>
        </div>
      )}
    </>
  );

  if (chromeless) {
    return (
      <>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <main id="main" className="main" style={{ paddingBottom: 24 }}>
          {banners}
          {children}
        </main>
        {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
      </>
    );
  }

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="shell">
        <nav className="sidebar" aria-label="Main">
          <Link to="/" className="brand">
            <BrandMark className="brand-mark" />
            <span>
              <span className="brand-name">MINDRAIL</span>
              <span className="brand-tag">Learn · Build · Think</span>
            </span>
          </Link>
          <button type="button" className="btn btn-sm" onClick={() => setPaletteOpen(true)} style={{ justifyContent: 'space-between', color: 'var(--ink-3)', fontWeight: 500 }}>
            <span className="row" style={{ gap: 8 }}>
              <Icon name="search" size={16} /> Jump to…
            </span>
            <kbd style={{ fontSize: 12 }}>⌘K</kbd>
          </button>
          <ul className="nav-list">
            {NAV.slice(0, 6).map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="nav-link" aria-current={isActive(path, n.to) ? 'page' : undefined}>
                  <Icon name={n.icon} /> {n.label}
                </Link>
              </li>
            ))}
            <li className="nav-divider" role="separator" />
            {NAV.slice(6).map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="nav-link" aria-current={isActive(path, n.to) ? 'page' : undefined}>
                  <Icon name={n.icon} /> {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="row" style={{ padding: '0 4px' }}>
            <ThemeButton />
            {!online && (
              <span className="chip" title="Offline">
                <Icon name="offline" size={14} /> Offline
              </span>
            )}
          </div>
          <div className="sidebar-foot">
            Turn your commute into compounding skill.
            <span className="rule" />
          </div>
        </nav>

        <div style={{ minWidth: 0 }}>
          <header className="topbar">
            <Link to="/" className="brand" style={{ padding: 0 }}>
              <BrandMark className="brand-mark" />
              <span className="brand-name">MINDRAIL</span>
            </Link>
            <div className="row" style={{ gap: 2 }}>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setPaletteOpen(true)} aria-label="Search and jump">
                <Icon name="search" />
              </button>
              <ThemeButton />
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}>
                <Icon name="menu" />
              </button>
            </div>
          </header>
          <main id="main" className="main">
            {banners}
            {children}
          </main>
        </div>
      </div>

      <nav className="bottom-nav" aria-label="Primary">
        {BOTTOM.map((n) => (
          <Link key={n.to} to={n.to} aria-current={isActive(path, n.to) ? 'page' : undefined}>
            <Icon name={n.icon} size={22} />
            {n.label}
          </Link>
        ))}
      </nav>

      {menuOpen && (
        <>
          <div className="sheet-backdrop" onClick={() => setMenuOpen(false)} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="spread">
              <span className="brand-name">MINDRAIL</span>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(false)} aria-label="Close menu" autoFocus>
                <Icon name="x" />
              </button>
            </div>
            <ul className="nav-list">
              {NAV.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="nav-link" aria-current={isActive(path, n.to) ? 'page' : undefined}>
                    <Icon name={n.icon} /> {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </>
  );
}
