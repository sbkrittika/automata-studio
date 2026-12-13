# Automata Studio – NFA to DFA Visualizer

Automata Studio is an interactive workbench for building NFAs and
epsilon-NFAs, converting them to equivalent DFAs with the C++17 subset
construction algorithm, and exploring the transition tables, diagrams, and
conversion trace.        https://automata-studio-us8z.onrender.com

## Features

- Add states, alphabet symbols, initial and final states, and transitions.
- Represent epsilon transitions with `ε` (or JSON `null`).
- Preserve nondeterministic transitions with several destinations for one
  state/symbol pair.
- Generate complete DFA transitions, including an empty-set sink state if a
  missing transition is encountered.
- See both automata as interactive React Flow diagrams and inspect their
  transition tables.
- Follow an explanation of the initial epsilon closure and every DFA
  state/symbol transition.
- Try the included substring and epsilon-NFA examples.

The conversion algorithm is implemented in C++ and is independent of the HTTP
and UI layers. It does not rely on an automata conversion library.

## Requirements

- CMake 3.16 or later
- C++17 compiler
- Git (CMake fetches the pinned Crow, standalone Asio, and nlohmann/json
  dependencies on the first configure)
- Node.js 18 or later and npm

## Run the application

Start the backend from a terminal:

```powershell
cd backend
cmake -S . -B build
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure
.\build\Release\automata_api.exe
```

For single-configuration generators, the executable is at
`build/automata_api.exe`. The API listens on port `18080` by default; set
`PORT` to use a different port.

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).
The Vite development server proxies `/api` requests to the backend at
`http://localhost:18080`. For a separately hosted API, set `VITE_API_URL` to
its base URL when building the frontend, for example:

```powershell
$env:VITE_API_URL = "https://your-api.example"
npm run build
```

## Deploy a public demo

1. Sign in to [Render](https://render.com/) with GitHub and authorize the
   `sbkrittika/automata-studio` repository.
2. In the Render dashboard, choose **New → Blueprint** and select this
   repository's `main` branch.
3. Review the two free services and choose **Apply**. Render builds the C++
   API and React site, then publishes the site URL when deployment finishes.

The public API may sleep when idle on Render's free plan, so the first
conversion after inactivity can take a little longer. The `render.yaml`
Blueprint keeps the frontend pointed at the API automatically.

## REST API

`GET /api/health` returns `{"status":"ok"}`.

`POST /api/convert` accepts:

```json
{
  "states": ["q0", "q1"],
  "alphabet": ["a", "b"],
  "initialState": "q0",
  "finalStates": ["q1"],
  "transitions": [
    { "from": "q0", "symbol": "a", "to": "q0" },
    { "from": "q0", "symbol": "a", "to": "q1" },
    { "from": "q0", "symbol": null, "to": "q1" }
  ]
}
```

Each transition row has one destination. Repeated rows represent
nondeterministic choices. A symbol of `null`, `"ε"`, or `"epsilon"` denotes an
epsilon transition. Invalid JSON and invalid automata receive a JSON
`{"error":"..."}` response with HTTP 400. To keep public API requests bounded,
the HTTP layer accepts at most 10 NFA states, 16 alphabet symbols, and 2048
transition rows. The state cap bounds the exponential subset-construction
output and trace size.

A successful response contains:

- `nfa`: the validated automaton, a complete per-state NFA transition table,
  and `{nodes, edges}` diagram data.
- `dfa`: reachable subset states (with their NFA subsets and final flags), a
  complete transition table, initial/final states, and diagram data.
- `explanation`: an initial epsilon-closure step, one move/closure step for
  every DFA state and alphabet symbol, and the final-state rule.

## Algorithm notes

`epsilonClosure` uses a queue and a visited set: each reachable state is
expanded once, so cycles terminate. With ordered STL sets and maps it takes
`O((V + E_epsilon) log V)` time in the worst case and `O(V)` additional space.

`move` unions all destinations for a symbol across the source subset. For `k`
source states, `T` transition keys, and `r` matching destinations, its
worst-case time with the ordered containers is `O(k log T + r log r)`.

`subsetConstruction` starts from the initial state's epsilon closure, queues
unseen state subsets, and computes `epsilonClosure(move(subset, symbol))` for
each input symbol. An NFA with `n` states may have up to `2^n` DFA subsets, so
the algorithm has exponential worst-case time and space. A DFA subset is final
when it contains at least one NFA final state.

## Tests

The C++ test executable checks nondeterministic transitions, multiple epsilon
edges and cycles, multiple final states, missing transitions, the empty-set
sink, validation errors, transition completeness, and DFA subset/final-state
invariants. It compares NFA and DFA acceptance for all words up to length four
for each example automaton.
