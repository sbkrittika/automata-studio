import { useState } from 'react';
import { ArrowDown, ArrowRight, BookOpen, Check, Clipboard, Download, GitBranch, Layers3 } from 'lucide-react';
import { convertAutomaton } from './api.js';
import AutomataDiagram from './components/AutomataDiagram.jsx';
import ConversionSteps from './components/ConversionSteps.jsx';
import Navbar from './components/Navbar.jsx';
import NfaForm from './components/NfaForm.jsx';
import Sidebar from './components/Sidebar.jsx';
import StatsCards from './components/StatsCards.jsx';
import { DfaTransitionTable, NfaTransitionTable } from './components/TransitionTable.jsx';

function App() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [formVersion, setFormVersion] = useState(0);

  function reset() {
    setResult(null);
    setFormVersion((current) => current + 1);
  }

  async function convert(input, setError) {
    setLoading(true);
    setResult(null);
    try {
      setResult(await convertAutomaton(input));
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`app-shell${darkMode ? ' theme-dark' : ''}`}>
      <Sidebar />
      <div className="app-main">
        <Navbar
          darkMode={darkMode}
          hasResults={Boolean(result)}
          onReset={reset}
          onToggleTheme={() => setDarkMode((current) => !current)}
        />
        <main id="top" className="main-content">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> FINITE AUTOMATA WORKBENCH</span>
            <h1>From <span className="heading-nfa">NFA</span> to <span className="heading-dfa">DFA</span>,<br />made visible.</h1>
            <p>Build a nondeterministic automaton, run subset construction, and explore every state and transition along the way.</p>
            <div className="hero-pills">
              <span><GitBranch size={14} /> Subset construction</span>
              <span><Layers3 size={14} /> Epsilon closures</span>
              <span><BookOpen size={14} /> Step-by-step trace</span>
            </div>
          </div>
          <div aria-hidden="true" className="hero-illustration">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-automaton-node hero-node-a">N<span>0</span></div>
            <div className="hero-automaton-node hero-node-b">N<span>1</span></div>
            <div className="hero-automaton-node hero-node-c final-node">D<span>0</span></div>
            <span className="hero-edge-label label-a">a, b</span>
            <span className="hero-edge-label label-b">subset</span>
            <span className="hero-glow" />
          </div>
        </section>

        {result && <StatsCards dfa={result.dfa} nfa={result.nfa} />}

        <div className="workspace-grid">
          <section aria-label="NFA input" className="input-column">
            <NfaForm key={formVersion} onConvert={convert} onReset={() => setResult(null)} loading={loading} />
            <div className="algorithm-note">
              <span className="note-icon"><BookOpen size={17} /></span>
              <div>
                <strong>What happens under the hood?</strong>
                <p>Each DFA state is a set of NFA states. For every symbol, we take a move, follow epsilon edges, and keep going until no new sets appear.</p>
              </div>
            </div>
          </section>

          <section aria-live="polite" className="results-column">
            {!result ? (
              <div className="empty-results">
                <div className="empty-art">
                  <div className="empty-circle empty-circle-one">NFA</div>
                  <ArrowRight className="empty-arrow" size={27} />
                  <div className="empty-circle empty-circle-two">DFA</div>
                </div>
                <h2>Your automata, side by side.</h2>
                <p>Choose an example or enter your own NFA, then convert to see the transition tables, state diagrams, and algorithm trace.</p>
                <div className="empty-check"><Check size={14} /> Nothing is converted until you press the button.</div>
              </div>
            ) : (
              <Results result={result} />
            )}
          </section>
        </div>
      </main>

      <footer className="footer">
        <span id="about-project">Automata Studio <span className="footer-divider">/</span> An interactive finite automata workbench</span>
        <span>Built for learning, one state at a time <span className="footer-spark">✳</span></span>
      </footer>
      </div>
    </div>
  );
}

function Results({ result }) {
  const [copyStatus, setCopyStatus] = useState('');

  async function copyResults() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopyStatus('Copied');
      window.setTimeout(() => setCopyStatus(''), 1800);
    } catch {
      setCopyStatus('Clipboard unavailable');
      window.setTimeout(() => setCopyStatus(''), 2500);
    }
  }

  function downloadCsv() {
    const header = ['DFA state', 'NFA subset', ...result.dfa.alphabet];
    const rows = result.dfa.states.map((state) => [
      state.state,
      state.nfaStates.length ? `{${state.nfaStates.join(', ')}}` : '∅',
      ...result.dfa.alphabet.map((symbol) => state.transitions[symbol]),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'automata-studio-dfa-transition-table.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadNfaCsv() {
    const rows = [
      ['State', 'Symbol', 'Destinations'],
      ...result.nfa.transitionTable.map((row) => [
        row.state,
        row.symbol,
        row.destinations.length ? `{${row.destinations.join(', ')}}` : '∅',
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'automata-studio-nfa-transition-table.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="results-stack">
      <section className="result-card" id="nfa-visualization">
        <div className="result-heading">
          <div>
            <span className="section-kicker">02 / YOUR INPUT</span>
            <h2>NFA transition table</h2>
          </div>
          <span className="result-count">{result.nfa.states.length} states</span>
        </div>
        <div className="result-actions">
          <button className="button button-muted button-small" onClick={downloadNfaCsv} type="button"><Download size={14} /> Export NFA CSV</button>
        </div>
        <NfaTransitionTable nfa={result.nfa} />
        <div className="diagram-heading">
          <h3>State diagram</h3>
          <span><span className="legend-dot initial-dot" /> Initial <span className="legend-dot final-dot" /> Accepting</span>
        </div>
        <AutomataDiagram graph={result.nfa.graph} label="NFA" />
      </section>

      <div className="conversion-connector"><ArrowDown size={18} /><span>SUBSET CONSTRUCTION</span><ArrowDown size={18} /></div>

      <section className="result-card dfa-card" id="dfa-results">
        <div className="result-heading">
          <div>
            <span className="section-kicker section-kicker-violet">03 / CONVERTED MACHINE</span>
            <h2>Equivalent DFA</h2>
          </div>
          <span className="result-count result-count-violet">{result.dfa.states.length} states</span>
        </div>
        <div className="result-actions">
          <button className="button button-muted button-small" onClick={downloadCsv} type="button"><Download size={14} /> Export DFA CSV</button>
          <button className="button button-muted button-small" onClick={copyResults} type="button"><Clipboard size={14} /> {copyStatus || 'Copy results'}</button>
        </div>
        <div className="dfa-meta">
          <span><strong>Start</strong> {result.dfa.initialState}</span>
          <span><strong>Accepting</strong> {result.dfa.finalStates.length ? result.dfa.finalStates.join(', ') : 'None'}</span>
          <span><strong>Alphabet</strong> {result.dfa.alphabet.length ? `{${result.dfa.alphabet.join(', ')}}` : '∅'}</span>
          {result.dfa.states.some((state) => state.nfaStates.length === 0) && (
            <span className="dead-indicator">Empty-set sink included</span>
          )}
        </div>
        <DfaTransitionTable dfa={result.dfa} />
        <div className="diagram-heading">
          <h3>State diagram</h3>
          <span><span className="legend-dot initial-dot" /> Initial <span className="legend-dot final-dot" /> Accepting</span>
        </div>
        <AutomataDiagram graph={result.dfa.graph} label="DFA" />
      </section>

      <ConversionSteps steps={result.explanation} />
    </div>
  );
}

export default App;
