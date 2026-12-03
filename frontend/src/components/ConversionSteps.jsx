import { Check, ChevronDown, GitBranch, Layers3, Sparkles } from 'lucide-react';
import { useState } from 'react';

function setLabel(states) {
  return states?.length ? `{${states.join(', ')}}` : '∅';
}

export default function ConversionSteps({ steps }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section className="result-card explanation-card" id="conversion-steps">
      <div className="result-heading">
        <div>
          <span className="section-kicker section-kicker-amber">04 / BACKEND ALGORITHM TRACE</span>
          <h2>How the DFA was built</h2>
        </div>
        <button aria-expanded={expanded} className="steps-toggle" onClick={() => setExpanded(!expanded)} type="button">
          {steps.length} steps <ChevronDown className={expanded ? 'chevron-open' : ''} size={15} />
        </button>
      </div>
      {expanded && (
        <ol className="explanation-list">
          {steps.map((step, index) => (
            <li key={`${step.type}-${index}`}>
              <span className={`explanation-number explanation-number-${step.type}`}>
                {step.type === 'initial-closure' ? <Sparkles size={13} /> : step.type === 'final-states' ? <Check size={14} /> : <GitBranch size={13} />}
              </span>
              <div className="step-body">
                <strong>{step.title}</strong>
                {step.type === 'initial-closure' && (
                  <div className="step-equation">
                    <span>Initial DFA state</span><code>{step.currentState}</code>
                    <span>ε-closure</span>                    <code>{`ε-closure({${step.nfaInitialState}}) = ${setLabel(step.epsilonClosure)}`}</code>
                  </div>
                )}
                {step.type === 'transition' && (
                  <div className="step-equation step-equation-flow">
                    <code>{step.currentState} {setLabel(step.currentSubset)}</code>
                    <span>on</span><code className="step-symbol">{step.symbol}</code>
                    <span>move</span><code>{setLabel(step.moveResult)}</code>
                    <span>ε-closure</span><code>{setLabel(step.epsilonClosure)}</code>
                    <span>→</span>
                    <code className="step-destination">{step.destinationState}</code>
                    {step.newlyGenerated && <span className="new-state-pill">NEW STATE</span>}
                  </div>
                )}
                {step.type === 'final-states' && (
                  <div className="step-final-states">
                    <Layers3 size={14} />
                    {step.states.length
                      ? step.states.map((state) => <code key={state}>{state}</code>)
                      : <span>No accepting DFA states.</span>}
                  </div>
                )}
                <p>{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
