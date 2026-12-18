# Flagship experiment: a fictional Caspian rail link

This walkthrough demonstrates product behavior, not a real rail project, forecast, investment recommendation or navigable route. All new project inputs are synthetic; existing evidence remains dated and schematic.

![Loaded flagship workspace](screenshots/flagship.webp)

## Five-minute walkthrough

1. Start ATLAS locally (see [Quick start](../README.md#quick-start)). Select **Load demo** and confirm. This replaces the current in-memory workspace; saved database records are not overwritten.
2. **Explore the route:** select the fictional Aktau–Tashkent link, inspect its source and approximate length. Try both the globe and regional map.
3. **Change the timeline:** move earlier than 2027 to hide the corridor; inspect fictional planning (2027), construction (2030) and operation (2035). Return to 2035.
4. **Test network resilience:** omit the illustrative link in the network experiment. Compare the changed schematic path and cycle count; restore the omission.
5. **Run the economics** and **Compare scenarios:** inspect assumptions, run after edits, compare the baseline with two presets, inspect sensitivity and export the versioned JSON.

![Graph experiment](screenshots/flagship-network.webp)

![Scenario comparison](screenshots/flagship-comparison.webp)

## Reproduce the output

Run `npm run demo:metrics` from the repository root. The script calls the same deterministic domain functions as the application, not a separate calculation.

| Graph output | Baseline | Link omitted |
| --- | ---: | ---: |
| Selected schematic path (km) | 1,501.81 | 2,163.65 |
| Independent cycles | 1 | 0 |

The baseline uses 12 Mt/year capacity, 75% utilization, 1.5 million USD/km capital cost, 45 USD/t service fee, 12 USD/t variable operating cost, 25 million USD/year fixed operating cost, 8% discount rate and a 20-year horizon.

| Synthetic economic run | Throughput (Mt/year) | NPV (USD million) | Simple payback (years) |
| --- | ---: | ---: | ---: |
| Baseline | 9.0 | 417.82 | 8.28 |
| Optimistic (20%) | 10.8 | 2,709.46 | 3.92 |
| Pessimistic (20%) | 7.2 | -1,470.88 | None within horizon |

These are rounded deterministic outputs for the fixture, not empirical measurements. The comparison presets perturb supported assumptions; see [scenario comparison](scenario-comparison.md) and [model specification](simulation-engine.md) for details. Graph distance does not imply travel time, capacity, feasibility, or real route length.

In local persistence mode, loading the demo detaches the previously active saved record. Save a new named workspace to retain changes; explicitly reload a saved record to restore it. In public mode everything is session-only. [Mobile guide](screenshots/mobile.webp) · [Mobile globe](screenshots/flagship-mobile-map.webp).
