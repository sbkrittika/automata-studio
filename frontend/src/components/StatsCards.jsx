import { CheckCircle2, CircleDot, GitBranch, Layers3 } from 'lucide-react';

export default function StatsCards({ nfa, dfa }) {
  const cards = [
    { label: 'NFA STATES', value: nfa.states.length, hint: 'input machine', icon: CircleDot, kind: 'mint' },
    { label: 'DFA STATES', value: dfa.states.length, hint: 'reachable subsets', icon: Layers3, kind: 'violet' },
    { label: 'ACCEPTING STATES', value: dfa.finalStates.length, hint: 'DFA final states', icon: CheckCircle2, kind: 'blue' },
    { label: 'TRANSITIONS', value: dfa.states.length * dfa.alphabet.length, hint: 'complete DFA table', icon: GitBranch, kind: 'amber' },
  ];

  return (
    <div className="stats-grid" aria-label="Conversion summary">
      {cards.map(({ label, value, hint, icon: Icon, kind }) => (
        <article className="stat-card" key={label}>
          <span className={`stat-icon stat-icon-${kind}`}><Icon size={16} /></span>
          <div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-hint">{hint}</span></div>
        </article>
      ))}
    </div>
  );
}
