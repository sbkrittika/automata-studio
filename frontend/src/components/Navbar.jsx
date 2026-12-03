import { Moon, Orbit, RotateCcw, Sun } from 'lucide-react';

export default function Navbar({ darkMode, onToggleTheme, onReset, hasResults }) {
  return (
    <header className="topbar">
      <div className="topbar-project">
        <span className="mobile-brand-mark"><span className="brand-mark"><Orbit size={18} /></span></span>
        <div>
          <strong>Automata Studio</strong>
          <span>NFA → DFA Visualizer <i>·</i> {hasResults ? 'Conversion complete' : 'Ready to convert'}</span>
        </div>
      </div>
      <div className="topbar-right">
        <span className="topbar-label"><span className="topbar-live-dot" /> C++17 · CROW API</span>
        <button aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'} className="icon-button" onClick={onToggleTheme} type="button">
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button className="topbar-reset" onClick={onReset} type="button">
          <RotateCcw size={14} /> Reset
        </button>
        <a aria-label="Open source repository" className="github-link" href="https://github.com/sbkrittika/automata-studio" rel="noreferrer" target="_blank">
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  );
}
