# ADR 0002: Keep model evaluation independent of the UI
- Status: accepted
- Decision: Place formulas and constraints in pure TypeScript domain functions. Separate draft inputs from explicitly applied inputs.
- Context: Future simulations will be versioned, reproducible and potentially executed in workers or on a server. UI animation and state should not change their meaning.
- Alternatives: Inline arithmetic in React (fast but couples tests and formula evolution); deploy a simulation API now (premature service and persistence costs).
- Consequences: Deterministic tests run without a browser; the first model is clearly limited to capacity and utilization. Expensive or durable models can move to workers or APIs as appropriate.
