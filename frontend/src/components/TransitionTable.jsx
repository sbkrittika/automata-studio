import { Check, CircleDot } from 'lucide-react';

function StateBadge({ children, initial, isFinal, dead }) {
  return (
    <span className={`state-badge${isFinal ? ' badge-final' : ''}${dead ? ' badge-dead' : ''}`}>
      {initial && <CircleDot size={13} />}
      {children}
      {isFinal && <Check size={12} />}
    </span>
  );
}

export function NfaTransitionTable({ nfa }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr><th>State</th>{nfa.alphabet.map((symbol) => <th key={symbol}>{symbol}</th>)}<th>ε</th></tr>
        </thead>
        <tbody>
          {nfa.states.map((state) => {
            const rows = new Map(nfa.transitionTable
              .filter((row) => row.state === state)
              .map((row) => [row.symbol, row.destinations]));
            return (
              <tr key={state}>
                <th scope="row">
                  <StateBadge initial={state === nfa.initialState} isFinal={nfa.finalStates.includes(state)}>
                    {state}
                  </StateBadge>
                </th>
                {nfa.alphabet.map((symbol) => (
                  <td key={symbol}>
                    <DestinationSet values={rows.get(symbol) || []} />
                  </td>
                ))}
                <td><DestinationSet values={rows.get('ε') || []} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function DfaTransitionTable({ dfa }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>State</th>
            <th>NFA subset</th>
            {dfa.alphabet.map((symbol) => <th key={symbol}>{symbol}</th>)}
          </tr>
        </thead>
        <tbody>
          {dfa.states.map((state) => (
            <tr key={state.state}>
              <th scope="row">
                <StateBadge
                  dead={state.nfaStates.length === 0}
                  initial={state.state === dfa.initialState}
                  isFinal={state.isFinal}
                >
                  {state.state}
                </StateBadge>
              </th>
              <td>
                {state.nfaStates.length
                  ? <span className="subset-value">{`{${state.nfaStates.join(', ')}}`}</span>
                  : <span className="empty-set">&empty; dead state</span>}
              </td>
              {dfa.alphabet.map((symbol) => (
                <td key={symbol}>
                  <span className="destination-value">{state.transitions[symbol]}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!dfa.alphabet.length && (
        <p className="table-note">This DFA has no input symbols, so there are no transition columns.</p>
      )}
    </div>
  );
}

function DestinationSet({ values }) {
  if (!values.length) return <span aria-label="empty set" className="no-transition">&empty;</span>;
  return <span className="destination-value">{`{${values.join(', ')}}`}</span>;
}
