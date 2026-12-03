export const examples = {
  simple: {
    name: 'Simple NFA',
    description: 'Accepts strings ending in 01',
    states: ['q0', 'q1', 'q2'],
    alphabet: ['0', '1'],
    initialState: 'q0',
    finalStates: ['q2'],
    transitions: [
      { from: 'q0', symbol: '0', to: 'q1' },
      { from: 'q1', symbol: '1', to: 'q2' },
    ],
  },
  epsilon: {
    name: 'Epsilon-NFA',
    description: 'Two branches joined through an epsilon transition',
    states: ['s', 'a', 'b', 'f'],
    alphabet: ['a', 'b'],
    initialState: 's',
    finalStates: ['f'],
    transitions: [
      { from: 's', symbol: null, to: 'a' },
      { from: 's', symbol: null, to: 'b' },
      { from: 'a', symbol: 'a', to: 'a' },
      { from: 'a', symbol: 'b', to: 'f' },
      { from: 'b', symbol: 'b', to: 'b' },
      { from: 'b', symbol: 'a', to: 'f' },
    ],
  },
  multipleFinals: {
    name: 'Multiple final states',
    description: 'Two different one-symbol accepting paths',
    states: ['start', 'left', 'right'],
    alphabet: ['x', 'y'],
    initialState: 'start',
    finalStates: ['left', 'right'],
    transitions: [
      { from: 'start', symbol: 'x', to: 'left' },
      { from: 'start', symbol: 'y', to: 'right' },
    ],
  },
  missing: {
    name: 'Missing transitions',
    description: 'Missing moves produce an empty-set sink state',
    states: ['start', 'accept'],
    alphabet: ['a', 'b'],
    initialState: 'start',
    finalStates: ['accept'],
    transitions: [
      { from: 'start', symbol: 'a', to: 'accept' },
      { from: 'accept', symbol: 'a', to: 'accept' },
    ],
  },
  cycles: {
    name: 'NFA with cycles',
    description: 'Epsilon cycle with repeated input transitions',
    states: ['p', 'q', 'r'],
    alphabet: ['0', '1'],
    initialState: 'p',
    finalStates: ['r'],
    transitions: [
      { from: 'p', symbol: null, to: 'q' },
      { from: 'q', symbol: null, to: 'p' },
      { from: 'q', symbol: '0', to: 'q' },
      { from: 'q', symbol: '1', to: 'r' },
      { from: 'r', symbol: '0', to: 'r' },
      { from: 'r', symbol: '1', to: 'q' },
    ],
  },
};

export const emptyAutomaton = {
  states: [],
  alphabet: [],
  initialState: '',
  finalStates: [],
  transitions: [],
};
