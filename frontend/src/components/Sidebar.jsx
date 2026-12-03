import { BookOpen, CircleDot, GitBranch, Info, Layers3, Orbit } from 'lucide-react';

const links = [
  { href: '#top', label: 'Dashboard', icon: Orbit },
  { href: '#nfa-input', label: 'NFA Input', icon: CircleDot },
  { href: '#nfa-visualization', label: 'NFA Visualization', icon: GitBranch },
  { href: '#dfa-results', label: 'DFA Results', icon: Layers3 },
  { href: '#conversion-steps', label: 'Conversion Steps', icon: BookOpen },
  { href: '#about-project', label: 'About Project', icon: Info },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <a aria-label="Automata Studio dashboard" className="sidebar-brand" href="#top">
        <span className="brand-mark"><Orbit size={19} /></span>
        <span>automata<span className="brand-light">studio</span></span>
      </a>
      <span className="sidebar-section-label">WORKSPACE</span>
      <nav aria-label="Project sections" className="sidebar-nav">
        {links.map(({ href, label, icon: Icon }, index) => (
          <a className={`sidebar-link${index === 0 ? ' sidebar-link-active' : ''}`} href={href} key={href}>
            <Icon size={16} />
            <span>{label}</span>
            {index === 0 && <span className="sidebar-active-mark" />}
          </a>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <span className="sidebar-section-label">ABOUT</span>
        <div className="about-project">
          <span className="about-icon"><BookOpen size={15} /></span>
          <div><strong>Compiler Design</strong><span>Automata Theory Project</span></div>
        </div>
        <div className="sidebar-version"><span /> C++17 ALGORITHM ENGINE</div>
      </div>
    </aside>
  );
}
