import { useMemo, useState } from 'react';
import { ArrowDown, Plus, RotateCcw, Sparkles, WandSparkles, X } from 'lucide-react';
import { emptyAutomaton, examples } from '../examples.js';

const EPSILON_OPTION = '__AUTOMATA_STUDIO_EPSILON__';

function parseList(value) {
  return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))];
}

export default function NfaForm({ onConvert, loading, onReset }) {
  const [form, setForm] = useState(examples.simple);
  const [error, setError] = useState('');
  const [statesText, setStatesText] = useState(form.states.join(', '));
  const [alphabetText, setAlphabetText] = useState(form.alphabet.join(', '));
  const states = useMemo(() => parseList(statesText), [statesText]);
  const alphabet = useMemo(() => parseList(alphabetText), [alphabetText]);

  function loadExample(example) {
    setForm(example);
    setStatesText(example.states.join(', '));
    setAlphabetText(example.alphabet.join(', '));
    setError('');
  }

  function reset() {
    setForm(emptyAutomaton);
    setStatesText('');
    setAlphabetText('');
    setError('');
    onReset?.();
  }

  function updateTransition(index, key, value) {
    setForm((current) => ({
      ...current,
      transitions: current.transitions.map((transition, row) =>
        row === index
          ? { ...transition, [key]: key === 'symbol' && value === EPSILON_OPTION ? null : value }
          : transition,
      ),
    }));
  }

  function removeTransition(index) {
    setForm((current) => ({
      ...current,
      transitions: current.transitions.filter((_, row) => row !== index),
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    const activeTransitions = form.transitions.filter(
      (transition) => transition.from || transition.to || transition.symbol || transition.symbol === null,
    );
    if (activeTransitions.some((transition) => !transition.from || !transition.to || (!transition.symbol && transition.symbol !== null))) {
      setError('Complete each transition row or remove it before converting.');
      return;
    }
    if (!states.length) {
      setError('Enter at least one state.');
      return;
    }
    if (states.length > 10) {
      setError('The backend supports at most 10 NFA states per conversion.');
      return;
    }
    if (!states.includes(form.initialState)) {
      setError('Choose an initial state from the state list.');
      return;
    }

    try {
      await onConvert(
        {
          states,
          alphabet,
          initialState: form.initialState,
          finalStates: form.finalStates.filter((state) => states.includes(state)),
          transitions: activeTransitions,
        },
        setError,
      );
    } catch (convertError) {
      setError(convertError.message || 'Conversion failed.');
    }
  }

  function toggleFinal(state) {
    setForm((current) => ({
      ...current,
      finalStates: current.finalStates.includes(state)
        ? current.finalStates.filter((item) => item !== state)
        : [...current.finalStates, state],
    }));
  }

  return (
    <form className="input-card" id="nfa-input" onSubmit={submit}>
      <div className="card-heading">
        <div>
          <span className="section-kicker">01 / DEFINE YOUR MACHINE</span>
          <h2>Build an NFA</h2>
        </div>
        <span className="step-icon"><WandSparkles size={18} /></span>
      </div>

      <div className="example-row">
        <span className="field-label">QUICK START</span>
        {Object.entries(examples).map(([key, example]) => (
          <button
            className="example-chip"
            key={key}
            onClick={() => loadExample(example)}
            type="button"
          >
            <Sparkles size={13} /> {example.name}
          </button>
        ))}
      </div>

      <div className="form-grid">
        <label className="field field-wide">
          <span className="field-label">STATES · {states.length} / 10 MAX</span>
          <input
            autoComplete="off"
            onChange={(event) => setStatesText(event.target.value)}
            placeholder="q0, q1, q2"
            value={statesText}
          />
          <span className="field-hint">Separate names with commas.</span>
        </label>

        <label className="field field-wide">
          <span className="field-label">ALPHABET</span>
          <input
            autoComplete="off"
            onChange={(event) => setAlphabetText(event.target.value)}
            placeholder="0, 1"
            value={alphabetText}
          />
          <span className="field-hint">Comma-separated; use an empty alphabet for ε-only automata.</span>
        </label>

        <label className="field">
          <span className="field-label">INITIAL STATE</span>
          <select
            disabled={!states.length}
            onChange={(event) =>
              setForm((current) => ({ ...current, initialState: event.target.value }))
            }
            value={form.initialState}
          >
            {!states.includes(form.initialState) && <option value="">Select a state</option>}
            {states.map((state) => <option key={state} value={state}>{state}</option>)}
          </select>
        </label>

        <div className="field">
          <span className="field-label">FINAL STATES</span>
          <div className="final-picker">
            {states.length ? states.map((state) => (
              <label className="final-option" key={state}>
                <input
                  checked={form.finalStates.includes(state)}
                  onChange={() => toggleFinal(state)}
                  type="checkbox"
                />
                <span>{state}</span>
              </label>
            )) : <span className="empty-selection">Add states to choose finals.</span>}
          </div>
        </div>
      </div>

      <div className="transition-heading">
        <div>
          <span className="field-label">TRANSITIONS</span>
          <span className="field-hint">Multiple rows for the same state and symbol are allowed.</span>
        </div>
        <button
          className="button button-muted button-small"
          onClick={() =>
            setForm((current) => ({
              ...current,
              transitions: [...current.transitions, { from: '', symbol: '', to: '' }],
            }))
          }
          type="button"
        >
          <Plus size={15} /> Add row
        </button>
      </div>

      <div className="transition-list">
        {form.transitions.length === 0 && (
          <div className="transition-empty">No transitions yet. Add a row or choose an example.</div>
        )}
        {form.transitions.map((transition, index) => (
          <div className="transition-row" key={`transition-${index}`}>
            <select
              aria-label={`Transition ${index + 1} source state`}
              onChange={(event) => updateTransition(index, 'from', event.target.value)}
              value={transition.from}
            >
              <option value="">From</option>
              {states.map((state) => <option key={state} value={state}>{state}</option>)}
            </select>
            <ArrowDown className="transition-arrow" size={16} />
            <select
              aria-label={`Transition ${index + 1} symbol`}
              onChange={(event) => updateTransition(index, 'symbol', event.target.value)}
              value={transition.symbol === null ? EPSILON_OPTION : transition.symbol}
            >
              <option value="">Symbol</option>
              <option value={EPSILON_OPTION}>ε (epsilon)</option>
              {alphabet.map((symbol) => <option key={symbol} value={symbol}>{symbol}</option>)}
            </select>
            <ArrowDown className="transition-arrow" size={16} />
            <select
              aria-label={`Transition ${index + 1} destination state`}
              onChange={(event) => updateTransition(index, 'to', event.target.value)}
              value={transition.to}
            >
              <option value="">To</option>
              {states.map((state) => <option key={state} value={state}>{state}</option>)}
            </select>
            <button
              aria-label={`Remove transition ${index + 1}`}
              className="remove-row"
              onClick={() => removeTransition(index)}
              type="button"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="form-actions">
        <button className="button button-reset" onClick={reset} type="button">
          <RotateCcw size={16} /> Reset
        </button>
        <button className="button button-primary" disabled={loading} type="submit">
          {loading ? <span className="spinner" /> : <Sparkles size={16} />}
          {loading ? 'Converting…' : 'Convert to DFA'}
        </button>
      </div>
    </form>
  );
}
